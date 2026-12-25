# 07 · Auth & Attendance-Link Reference Code

Reference implementation for the two security-sensitive parts: **staff login** (Better Auth email + 6-digit code, admins/leaders/asistentes only, added by email, no public sign-up) and the **public attendance link** (participants, no login, signed token open for the window chosen per meeting, names only, nothing stored). Checked against **better-auth 1.7.x** and SvelteKit 3 (uses `getRequestEvent` from `$app/server`; `src/lib` is imported as `#lib`, since Kit 3 removed `$lib`). This is a starting point for the developer, not final code: type details may need adjusting when it's built.

```bash
npm i better-auth drizzle-orm pg resend
npm i -D drizzle-kit @types/pg
npx @better-auth/cli generate --output src/lib/server/db/auth-schema.ts   # user, session, account, verification, rateLimit tables (Drizzle)
```

Better Auth ids are **text**, so foreign keys to `user.id` in our tables (`church_membership.user_id`, `created_by`, …) are `text`, not `uuid`.

---

## 1. Shared helpers

```ts
// src/lib/server/db/index.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { env } from '$env/dynamic/private';
import * as schema from './schema';

export const pool = new Pool({ connectionString: env.DATABASE_URL });
export const db = drizzle(pool, { schema });
```

---

## 2. Better Auth: staff only, email + code

Only **staff** (church admins, leaders, asistentes) have accounts. They log in with their **email + a 6-digit code**. Public sign-up is **off**: an account exists only because an admin or leader added that email (§4).

```ts
// src/lib/server/auth.ts
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { emailOTP } from 'better-auth/plugins';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { Resend } from 'resend';
import { db } from './db';
import * as authSchema from './db/auth-schema';

const resend = new Resend(env.RESEND_API_KEY);

export const auth = betterAuth({
  baseURL: env.ORIGIN,                       // e.g. https://grupos.app
  secret: env.BETTER_AUTH_SECRET,            // openssl rand -base64 32
  database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),

  emailAndPassword: { enabled: false },      // no passwords

  session: {
    expiresIn: 60 * 60 * 24 * 180,           // 180 days…
    updateAge: 60 * 60 * 24,                 // …renewed once a day while the app is used
  },

  rateLimit: {
    enabled: true,
    storage: 'database',
    customRules: {
      '/email-otp/send-verification-otp': { window: 60, max: 1 },   // "Reenviar" at most once a minute
      '/sign-in/email-otp': { window: 15 * 60, max: 10 },
    },
  },

  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 10 * 60,                    // 10 minutes
      allowedAttempts: 5,
      disableSignUp: true,                   // only emails that staff added can log in
      storeOTP: 'hashed',
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== 'sign-in') return;      // we only use sign-in codes
        // Better Auth does NOT send email itself: we do. Not awaited, as the Better Auth docs
        // recommend, so response time doesn't reveal whether the email exists.
        void resend.emails.send({
          from: 'Grupos de Conexión <codigos@grupos.app>',
          to: email,
          subject: `Tu código para entrar: ${otp}`,
          text: `Tu código es ${otp}. Vence en 10 minutos. Si no lo pediste, ignora este correo.`,
        }).catch((err) => console.error('otp email failed', err));   // reported to Sentry
      },
    }),
    sveltekitCookies(getRequestEvent),       // keep LAST: lets server-side auth.api calls set cookies
  ],
});

export type Session = typeof auth.$Infer.Session;
```

```ts
// src/app.d.ts
import type { Session } from '#lib/server/auth';
declare global {
  namespace App {
    interface Locals {
      user: Session['user'] | null;
      session: Session['session'] | null;
      church: { id: string; slug: string; name: string; timezone: string } | null;
      membership: { isAdmin: boolean } | null;
    }
  }
}
export {};
```

### Hooks: auth + church (tenant) resolution

```ts
// src/hooks.server.ts
import { sequence } from '@sveltejs/kit/hooks';
import { error, redirect, type Handle } from '@sveltejs/kit';
import { building } from '$app/environment';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { auth } from '#lib/server/auth';
import { findMembership } from '#lib/server/tenant';

const authHandle: Handle = async ({ event, resolve }) => {
  const s = await auth.api.getSession({ headers: event.request.headers });
  event.locals.user = s?.user ?? null;
  event.locals.session = s?.session ?? null;
  event.locals.church = null;
  event.locals.membership = null;
  return svelteKitHandler({ event, resolve, auth, building }); // serves /api/auth/*
};

const tenantHandle: Handle = async ({ event, resolve }) => {
  const slug = event.params.church;                 // routes under /c/[church]/...
  if (!slug) return resolve(event);
  if (!event.locals.user) redirect(303, `/?next=${encodeURIComponent(event.url.pathname)}`);

  const found = await findMembership(event.locals.user.id, slug);
  if (!found) error(404, 'No encontrado');          // 404, not 403: don't reveal that the church exists

  event.locals.church = found.church;
  event.locals.membership = { isAdmin: found.isAdmin };
  return resolve(event);
};

export const handle = sequence(authHandle, tenantHandle);
```

```ts
// src/lib/server/tenant.ts
import { and, eq, sql } from 'drizzle-orm';
import { db } from './db';
import { church, churchMembership } from './db/schema';

export async function findMembership(userId: string, slug: string) {
  const [row] = await db
    .select({ church, isAdmin: churchMembership.isAdmin })
    .from(churchMembership)
    .innerJoin(church, eq(church.id, churchMembership.churchId))
    .where(and(eq(churchMembership.userId, userId), eq(church.slug, slug),
               eq(churchMembership.status, 'active'), eq(church.status, 'active')))
    .limit(1);
  return row ? { church: row.church, isAdmin: row.isAdmin } : null;
}
// Runs before app.church_id is set: back it with the SECURITY DEFINER function membership_for_user() (doc 03 §7).

/** Every tenant query runs inside this: Postgres RLS then only sees this church's rows. */
export function withTenant<T>(churchId: string, fn: (tx: typeof db) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.church_id', ${churchId}, true)`); // true = local to this transaction
    return fn(tx as unknown as typeof db);
  });
}
```

RLS policy, one per tenant table (in a migration):

```sql
alter table "group" enable row level security;
alter table "group" force row level security;
create policy tenant_isolation on "group"
  using (church_id = current_setting('app.church_id', true)::uuid)
  with check (church_id = current_setting('app.church_id', true)::uuid);
-- repeat for person, meeting, attendance, church_membership, audit_log, group_leader, church
-- the app connects as role `app_user_rw` (not the table owner), so policies always apply
```

### Login pages (form actions)

```ts
// src/routes/(public)/+page.server.ts — "Correo" → Continuar
import { redirect } from '@sveltejs/kit';
import { auth } from '#lib/server/auth';

export const actions = {
  default: async ({ request }) => {
    const email = String((await request.formData()).get('email') ?? '').trim().toLowerCase();
    try {
      await auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' }, headers: request.headers });
    } catch { /* unknown email or rate limit: same neutral answer, don't reveal who has an account */ }
    redirect(303, `/entrar/codigo?email=${encodeURIComponent(email)}`);
  },
};
```

```ts
// src/routes/(public)/entrar/codigo/+page.server.ts — the 6-digit code
import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { auth } from '#lib/server/auth';
import { homeFor } from '#lib/server/home';

export const actions = {
  default: async ({ request }) => {
    const f = await request.formData();
    const email = String(f.get('email') ?? '').trim().toLowerCase();
    const otp = String(f.get('otp') ?? '').replace(/\D/g, '');
    try {
      await auth.api.signInEmailOTP({ body: { email, otp }, headers: request.headers }); // cookie via sveltekitCookies
    } catch (e) {
      if (e instanceof APIError) return fail(400, { email, error: 'Código incorrecto o vencido.' });
      throw e;
    }
    const s = await auth.api.getSession({ headers: request.headers });
    redirect(303, await homeFor(s!.user.id)); // their one church: admin → admin/grupos, leader/asistente → grupo; no role → /sin-acceso
  },
};
```

---

## 3. Permission helper (group level)

```ts
// src/lib/server/can.ts
import { error } from '@sveltejs/kit';
import { and, eq, isNull } from 'drizzle-orm';
import { groupLeader, person } from './db/schema';
import type { db as DB } from './db';

export type Action =
  | 'group.manage' | 'leaders.assign' | 'reports.view'                      // admin only
  | 'person.register' | 'attendance.take' | 'link.send'                      // admin, leader, asistente
  | 'role.grantAsistente' | 'meeting.schedule' | 'missing.view';            // admin, leader (doc 02 §2)

export async function can(tx: typeof DB, locals: App.Locals, action: Action, groupId?: string) {
  if (!locals.user || !locals.membership) return false;
  if (locals.membership.isAdmin) return true;                // church admin: everything inside this church
  if (!groupId) return false;

  const isLeader = (await tx.select().from(groupLeader)
    .where(and(eq(groupLeader.groupId, groupId), eq(groupLeader.userId, locals.user.id))).limit(1)).length > 0;
  if (isLeader) return !['group.manage', 'leaders.assign', 'reports.view'].includes(action);

  const isAsistente = (await tx.select().from(person)
    .where(and(eq(person.groupId, groupId), eq(person.userId, locals.user.id),
               eq(person.role, 'asistente'), isNull(person.removedAt))).limit(1)).length > 0;
  if (isAsistente) return ['person.register', 'attendance.take', 'link.send'].includes(action);

  return false;
}

export async function assertCan(...args: Parameters<typeof can>) {
  if (!(await can(...args))) error(404, 'No encontrado');
}
```

---

## 4. Adding staff by email (no registration links)

An admin adds admins and leaders; a leader adds asistentes for their group. Adding the email **creates the account** (if it doesn't exist) and the role. The person then logs in with email + code.

```ts
// src/lib/server/staff.ts
import { and, eq, ne } from 'drizzle-orm';
import { auth } from './auth';
import { db } from './db';
import { churchMembership, groupLeader, person, auditLog } from './db/schema';
import { withTenant } from './tenant';

type Role =
  | { role: 'admin' }
  | { role: 'leader'; groupId: string }
  | { role: 'asistente'; personId: string };

/** Call after assertCan(): admins for 'admin' and 'leader'; leaders (or admins) for 'asistente'. */
export async function addStaff(churchId: string, actorUserId: string, input: { name: string; email: string } & Role) {
  const ctx = await auth.$context;
  const email = input.email.trim().toLowerCase();

  // 1) account: a staff member belongs to ONE church only (doc 02 §0)
  const existing = await ctx.internalAdapter.findUserByEmail(email);
  if (existing) {
    const other = await db.select({ id: churchMembership.id }).from(churchMembership)
      .where(and(eq(churchMembership.userId, existing.user.id), ne(churchMembership.churchId, churchId),
                 eq(churchMembership.status, 'active'))).limit(1);   // read via a SECURITY DEFINER fn if RLS blocks it
    if (other.length) throw new Error('Este correo ya pertenece a otra iglesia.');
  }
  const user = existing?.user ?? await ctx.internalAdapter.createUser({ email, name: input.name.trim(), emailVerified: false });

  // 2) membership + role, inside this church only
  await withTenant(churchId, async (tx) => {
    await tx.insert(churchMembership)
      .values({ churchId, userId: user.id, isAdmin: input.role === 'admin', status: 'active', addedBy: actorUserId })
      .onConflictDoUpdate({ target: [churchMembership.userId],
        set: { status: 'active', ...(input.role === 'admin' ? { isAdmin: true } : {}) } });

    if (input.role === 'leader')   // unique (user_id) on group_leader: a leader leads ONE group
      await tx.insert(groupLeader).values({ churchId, groupId: input.groupId, userId: user.id });
    if (input.role === 'asistente')
      await tx.update(person).set({ userId: user.id, role: 'asistente' }).where(eq(person.id, input.personId));

    await tx.insert(auditLog).values({ churchId, actorUserId, action: `staff.add.${input.role}`, entity: 'user', entityId: user.id });
  });
  return user;
}

/** Removing a member's last role: close all their sessions. */
export async function closeAllSessions(userId: string) {
  const ctx = await auth.$context;
  await ctx.internalAdapter.deleteUserSessions(userId);
}
```

---

## 5. Public attendance link (participants, no login)

Rules (doc 04 §4):
- **One link per meeting for the whole group**, the only shareable link in the app.
- It is **just a signed token**: `base64url(payload).base64url(HMAC-SHA256)`, payload `{m, c, iat, exp}`. It works until the meeting's **`link_closes_at`**, set by the "Link abierto" option in Programar junta (Hasta las 11 PM / 3 horas / Todo el día). Nothing is stored, so there are no link records to create, edit or delete. "Cerrar link" only sets `meeting.link_closed_at`. The link is ready as soon as the leader opens Tomar asistencia or Mostrar QR.
- **No login, ever, for participants.** The page shows **only the names** of the group's participants: tap your name, then "Marcar mi asistencia". No phones, roles or history are sent to the browser.
- The **device remembers the choice** with a **signed httpOnly cookie** per group (180 days, renewed on use), nothing stored on the server. Next time: "Hola de nuevo, Sofía" with one tap.

URL: `/a/{slug}/{token}`, e.g. `/a/pinos-11dic/eyJtIjoi…`. The slug is cosmetic.

```ts
// src/lib/server/attendance-token.ts — stateless signed token
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';

type Payload = { m: string; c: string; iat: number; exp: number };   // meetingId, churchId, issued, expires (unix s)

const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url');
const sign = (data: string) => createHmac('sha256', env.ATTENDANCE_LINK_SECRET).update(data).digest();

/** `ceiling` = end of the meeting day: a hard limit even if the meeting row changes later.
 *  The real closing time is meeting.link_closes_at, checked on every request (attendance-link.ts). */
export function issueAttendanceToken(meetingId: string, churchId: string, ceiling: Date) {
  const iat = Math.floor(Date.now() / 1000);
  const exp = Math.floor(ceiling.getTime() / 1000);
  const payload = b64(JSON.stringify({ m: meetingId, c: churchId, iat, exp } satisfies Payload));
  return `${payload}.${b64(sign(payload))}`;
}

/** Returns the payload if the signature is valid and not expired; null otherwise. */
export function verifyAttendanceToken(token: string): Payload | null {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const p = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Payload;
  return p.exp > Date.now() / 1000 ? p : null;
}
```

```ts
// src/lib/server/device-cookie.ts — "Recordarme" as a signed cookie (nothing stored)
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';

const TTL_SEC = 180 * 24 * 60 * 60;   // 180 days, renewed on every use
type Device = { p: string; g: string; exp: number };   // personId, groupId, expires (unix s)

const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url');
const sign = (data: string) => createHmac('sha256', env.DEVICE_COOKIE_SECRET).update(data).digest();

export function signDevice(groupId: string, personId: string) {
  const payload = b64(JSON.stringify({ p: personId, g: groupId, exp: Math.floor(Date.now() / 1000) + TTL_SEC } satisfies Device));
  return `${payload}.${b64(sign(payload))}`;
}

export function verifyDevice(cookie: string): Device | null {
  const [payload, sig] = cookie.split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const d = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Device;
  return d.exp > Date.now() / 1000 ? d : null;
}
```

```ts
// src/lib/server/attendance-link.ts
import { and, eq, isNull, asc } from 'drizzle-orm';
import { meeting, group, person, attendance } from './db/schema';
import { withTenant } from './tenant';
import { issueAttendanceToken, verifyAttendanceToken } from './attendance-token';
import { signDevice, verifyDevice } from './device-cookie';
import { publish } from './live';           // SSE fan-out to the leader's "Ya marcaron · En vivo"
import { endOfLocalDay, atLocalTime } from './time'; // small helpers over Intl or date-fns-tz

/** Leader opens Tomar asistencia / Mostrar QR (after assertCan 'link.send'). Nothing is written to the database. */
export async function attendanceUrl(origin: string, slug: string, church: { id: string; timezone: string }, meetingId: string) {
  const churchId = church.id;
  const [m] = await withTenant(churchId, (tx) => tx.select().from(meeting).where(eq(meeting.id, meetingId)).limit(1));
  const ceiling = endOfLocalDay(m.localDate, church.timezone);       // 23:59:59 of the meeting day, church timezone
  const token = issueAttendanceToken(meetingId, churchId, ceiling);
  return { url: `${origin}/a/${slug}/${token}`, closesAt: m.linkClosesAt };  // "Abierto hasta las 11:00 PM"
}

/** "Link abierto" option → closing time (church timezone). Recompute when the window or start time changes. */
export function linkClosesAt(startsAt: Date, localDate: string, tz: string, window: 'hasta_23' | 'tres_horas' | 'todo_el_dia') {
  if (window === 'tres_horas') return new Date(startsAt.getTime() + 3 * 3600_000);
  if (window === 'hasta_23') return atLocalTime(localDate, '23:00', tz);
  return endOfLocalDay(localDate, tz);
}

/** Leader taps "Cerrar link": every token issued before now stops working. */
export async function closeLink(churchId: string, meetingId: string) {
  await withTenant(churchId, (tx) => tx.update(meeting).set({ linkClosedAt: new Date() }).where(eq(meeting.id, meetingId)));
}

/** Public: verify the token, then load the meeting inside its church. */
export async function resolveLink(token: string) {
  const p = verifyAttendanceToken(token);
  if (!p) return { state: 'closed' as const };            // bad signature or expired: same message
  const [row] = await withTenant(p.c, (tx) => tx.select({ meeting, group })
    .from(meeting).innerJoin(group, eq(group.id, meeting.groupId))
    .where(eq(meeting.id, p.m)).limit(1));
  if (!row) return { state: 'closed' as const };
  if (row.meeting.status === 'cancelada') return { state: 'cancelled' as const, ...row };
  if (Date.now() >= row.meeting.linkClosesAt.getTime()) return { state: 'closed' as const, ...row };   // window from Programar junta
  if (row.meeting.linkClosedAt && row.meeting.linkClosedAt.getTime() / 1000 >= p.iat) return { state: 'closed' as const, ...row }; // "Cerrar link"
  return { state: 'open' as const, ...row };
}

/** Names only: never phones, roles or history. */
export async function listParticipants(churchId: string, groupId: string) {
  return withTenant(churchId, (tx) => tx.select({ id: person.id, name: person.fullName })
    .from(person)
    .where(and(eq(person.groupId, groupId), isNull(person.removedAt)))
    .orderBy(asc(person.fullName)));
}

/** Link mark. No row → insert. Unchecked by staff → present again (the latest change stands). Present → no-op. */
export async function markPresent(churchId: string, meetingId: string, personId: string, source: 'link' | 'link_recordado' | 'primera_vez') {
  return withTenant(churchId, async (tx) => {
    const now = new Date();
    const [row] = await tx.insert(attendance)
      .values({ churchId, meetingId, personId, present: true, source, markedAt: now, changedAt: now })
      .onConflictDoUpdate({
        target: [attendance.meetingId, attendance.personId],
        set: { present: true, changedAt: now, changedBy: null },
        where: eq(attendance.present, false),
      })
      .returning();
    if (row) publish(meetingId, { personId, present: true, source: row.source, at: now });
    return { alreadyMarked: !row };
  });
}

/** "Recordarme": nothing is stored. The phone keeps a signed cookie naming the person. */
export const rememberDevice = (groupId: string, personId: string) => signDevice(groupId, personId);

/** Valid signature + same group + person still active in the group → "Hola de nuevo, Sofía". */
export async function recallDevice(churchId: string, groupId: string, cookie: string | undefined) {
  const d = cookie ? verifyDevice(cookie) : null;
  if (!d || d.g !== groupId) return null;
  const [p] = await withTenant(churchId, (tx) => tx.select({ personId: person.id, name: person.fullName })
    .from(person)
    .where(and(eq(person.id, d.p), eq(person.groupId, groupId), isNull(person.removedAt))).limit(1));
  return p ?? null;                       // removed from the group → the cookie simply stops working
}
```

```ts
// src/routes/(public)/a/[slug]/[token]/+page.server.ts
import { fail } from '@sveltejs/kit';
import { resolveLink, listParticipants, markPresent,
         rememberDevice, recallDevice } from '#lib/server/attendance-link';
import { rateLimit } from '#lib/server/rate-limit';

const cookieName = (groupId: string) => `gc_dev_${groupId}`;
const cookieOpts = { path: '/a', httpOnly: true, secure: true, sameSite: 'lax' as const, maxAge: 60 * 60 * 24 * 180 };

export const load = async ({ params, cookies, setHeaders }) => {
  setHeaders({ 'x-robots-tag': 'noindex', 'referrer-policy': 'same-origin', 'cache-control': 'no-store' });
  const r = await resolveLink(params.token);
  if (r.state !== 'open') return { state: r.state };       // 'closed' | 'cancelled'
  const meetingInfo = { groupName: r.group.name, startsAt: r.meeting.startsAt, place: r.meeting.place ?? r.group.address };

  const remembered = await recallDevice(r.group.churchId, r.group.id, cookies.get(cookieName(r.group.id)));
  if (remembered) {
    cookies.set(cookieName(r.group.id), rememberDevice(r.group.id, remembered.personId), cookieOpts); // renew 180 days
    return { state: 'remembered' as const, meetingInfo, firstName: remembered.name.split(' ')[0] };
  }

  return { state: 'pick' as const, meetingInfo, people: await listParticipants(r.group.churchId, r.group.id) };
};

export const actions = {
  // Picked a name from the list
  mark: async ({ params, request, cookies, getClientAddress }) => {
    const token = params.token;
    if (!rateLimit(`mark:${getClientAddress()}:${token}`, 10, 60)) return fail(429, { error: 'Intenta de nuevo en un momento.' });
    const r = await resolveLink(token);
    if (r.state !== 'open') return fail(410, { error: 'Este link ya cerró.' });

    const f = await request.formData();
    const personId = String(f.get('personId') ?? '');
    const people = await listParticipants(r.group.churchId, r.group.id);
    if (!people.some((p) => p.id === personId)) return fail(400, { error: 'Elige tu nombre de la lista.' }); // must belong to THIS group

    const res = await markPresent(r.group.churchId, r.meeting.id, personId, 'link');
    if (f.get('remember') === 'on') {
      cookies.set(cookieName(r.group.id), rememberDevice(r.group.id, personId), cookieOpts);
    }
    return { marked: true, ...res };
  },

  // One tap, remembered device
  markRemembered: async ({ params, cookies }) => {
    const r = await resolveLink(params.token);
    if (r.state !== 'open') return fail(410, { error: 'Este link ya cerró.' });
    const d = await recallDevice(r.group.churchId, r.group.id, cookies.get(cookieName(r.group.id)));
    if (!d) return fail(400, { error: 'Elige tu nombre de la lista.' });
    return { marked: true, ...(await markPresent(r.group.churchId, r.meeting.id, d.personId, 'link_recordado')) };
  },

  // "¿No eres Sofía? Cambiar persona" — nothing on the server: just drop the cookie
  forget: async ({ params, cookies }) => {
    const r = await resolveLink(params.token);
    if (r.state === 'open') cookies.delete(cookieName(r.group.id), { path: '/a' });
    return { forgotten: true };
  },
};
```

```ts
// src/lib/server/rate-limit.ts — in-memory fixed window (fine for a single instance)
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, max: number, windowSec: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowSec * 1000 }); return true; }
  return ++h.n <= max;
}
```

```ts
// src/lib/server/live.ts — SSE fan-out for "Ya marcaron · En vivo"
type Listener = (data: unknown) => void;
const channels = new Map<string, Set<Listener>>();
export function subscribe(meetingId: string, fn: Listener) {
  const set = channels.get(meetingId) ?? new Set();
  set.add(fn); channels.set(meetingId, set);
  return () => set.delete(fn);
}
export function publish(meetingId: string, data: unknown) {
  channels.get(meetingId)?.forEach((fn) => fn(data));
}
```

```ts
// src/routes/c/[church]/api/meetings/[id]/stream/+server.ts
import { subscribe } from '#lib/server/live';
import { assertCan } from '#lib/server/can';
import { withTenant } from '#lib/server/tenant';

export const GET = async ({ params, locals }) => {
  const groupId = await withTenant(locals.church!.id, async (tx) => { /* select meeting.groupId by params.id */ return '…'; });
  await withTenant(locals.church!.id, (tx) => assertCan(tx, locals, 'attendance.take', groupId));

  let unsubscribe = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (d: unknown) => controller.enqueue(`event: attendance.changed\ndata: ${JSON.stringify(d)}\n\n`);
      unsubscribe = subscribe(params.id, send);
      controller.enqueue(': connected\n\n');
    },
    cancel() { unsubscribe(); },
  });
  return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' } });
};
```

### Participant page (Svelte, sketch)

```svelte
<!-- src/routes/(public)/a/[slug]/[token]/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  let { data, form } = $props();
  let filter = $state('');
  let picked = $state<string | null>(null);
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const visible = $derived(data.state === 'pick'
    ? data.people.filter((p) => norm(p.name).includes(norm(filter))) : []);
</script>

{#if form?.marked}
  <h1>¡Ya estás aquí!</h1>
{:else if data.state === 'closed'}
  <p>Este link ya cerró. Pídele a tu líder el de hoy.</p>
{:else if data.state === 'cancelled'}
  <p>Esta junta se canceló.</p>
{:else if data.state === 'remembered'}
  <p>Hola de nuevo,</p><h1>{data.firstName}</h1>
  <form method="POST" action="?/markRemembered" use:enhance><button>Marcar mi asistencia</button></form>
  <form method="POST" action="?/forget" use:enhance><button>¿No eres {data.firstName}? Cambiar persona</button></form>
{:else}
  <form method="POST" action="?/mark" use:enhance>
    <label for="buscar">¿Quién eres?</label>
    <input id="buscar" type="search" bind:value={filter} placeholder="Filtrar por nombre" />
    <div role="radiogroup" aria-label="Personas del grupo">
      {#each visible as p (p.id)}
        <label class="person"><input type="radio" name="personId" value={p.id} bind:group={picked} /> {p.name}</label>
      {/each}
    </div>
    <label><input type="checkbox" name="remember" checked /> Recordarme en este dispositivo</label>
    <button disabled={!picked}>Marcar mi asistencia</button>
  </form>
{/if}
```

The page works without JavaScript too (plain form posts). `use:enhance` only makes it smoother.
