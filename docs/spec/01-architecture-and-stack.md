# 01 · Architecture & Tech Stack

**Status: DECIDED** (13–15 dic 2026). Every layer below is settled unless it is marked [DECIDE].

## 1. Requirements that drive the choice

1. **One app, two layouts.** The canvas draws the same features at 390 px (phone) and 1440 px (desktop). That calls for one responsive codebase, not a separate mobile app.
2. **PWA for staff phones.** Admins, leaders and asistentes install it. Participants do **not**: they open the attendance link from WhatsApp, once a week, often on low-end Android phones with weak data. So the attendance page must be very light and fast.
3. **No Vercel.** The app must self-host cleanly (a Docker image that runs anywhere).
4. **Several churches, fully isolated** (doc 03). **A staff member belongs to one church only**, and **v1 starts with one church created by a seed**. Each church has tens of groups and hundreds of people. Traffic comes in bursts at meeting times. Boring, cheap and simple beats scalable.
5. **Only staff log in.** Church admins, leaders and asistentes, the people who handle data. **Participants never have an account.**
6. **Some real-time.** The leader's "Ya marcaron · En vivo" list updates as people mark themselves.
7. **Scheduled work.** Meetings are created automatically every week.
8. **Minimal email.** The app sends **only staff login codes**. No passwords, no invitation emails, no newsletters.

## 2. Decisions at a glance

| Area | Decision |
|---|---|
| Framework | **SvelteKit 3 / Svelte 5 + TypeScript**, `@sveltejs/adapter-node` 6, on **Node 24 LTS** |
| Database | **PostgreSQL 18** (16+ works) + **Drizzle ORM** |
| Hosting | **Hetzner Cloud VPS + Coolify** |
| Staff login | **Better Auth** + **emailOTP** plugin: email + 6-digit code, no passwords, **180-day sessions** renewed with use |
| Adding staff | An admin (or a leader, for asistentes) **adds the person's email**, which creates the account. Public sign-up is off. No registration links. |
| Email | **Resend**, for login codes only |
| Participants | **No login.** One **attendance link** per meeting, shared with the whole group: a **signed token** that stays valid for the **window the leader chose when scheduling the meeting** ("Hasta las 11 PM", "3 horas" or "Todo el día"), nothing stored. The page shows **names only**. The device remembers the person's choice with a **signed cookie** (nothing stored). |
| PWA | `@vite-pwa/sveltekit` |
| Real-time | Server-Sent Events |
| Scheduler | `croner`, in-process |
| Monitoring | **Sentry** + **Uptime Kuma** |

## 3. Stack by layer

| Layer | Choice | Why |
|---|---|---|
| Framework | **SvelteKit 3 (Svelte 5) + TypeScript**, `@sveltejs/adapter-node` 6. SvelteKit config lives in `vite.config.ts` (no `svelte.config.js`); `src/lib` is imported as `#lib` (package.json subpath imports), not `$lib`. | Full-stack in one project (pages + API + form actions). Smallest JS bundles of the mainstream options, which matters for the attendance page. `adapter-node` gives a plain Node server, so no Vercel lock-in. |
| Runtime | **Node 24 LTS** in Docker | |
| Styling | **Tailwind CSS v4** with the design tokens in `@theme` (doc 05) | Fast to match the canvas; tokens live in one place. |
| Database | **PostgreSQL 18** | Relational data (churches → groups → people → meetings → attendance). Constraints enforce "no one counted twice". Row-level security keeps churches isolated. |
| ORM / migrations | **Drizzle ORM** + `drizzle-kit` | Type-safe, SQL-shaped, light, generates migrations. |
| Staff auth | **Better Auth 1.7** + **emailOTP** plugin: 6-digit code, valid 10 min, 5 attempts, `disableSignUp: true`. Email & password **disabled**. | Sessions, cookies, rate limiting and session revocation come built in. The design's "Correo → Continuar" flow maps directly to it. Code in doc 07. |
| Email | **Resend** | Better Auth does **not** send email itself: our `sendVerificationOTP` function calls Resend. The free tier (3,000/month) covers login codes. Self-hosted mail was ruled out: Hetzner blocks port 25 on new servers, and codes risk landing in spam. |
| "Recordarme" | **HMAC-signed httpOnly cookie** per group (180 days, renewed on use) | Nothing stored, same approach as the attendance link. Removing a person from the group invalidates it. Code in doc 07. |
| Attendance link | **HMAC-signed token** (Node `crypto`). It stays valid until the meeting's **`link_closes_at`**, which comes from the "Link abierto" option picked in Programar junta (Hasta las 11 PM / 3 horas / Todo el día). | No link table and nothing to create or edit. The token is ready as soon as the leader opens Tomar asistencia or Mostrar QR. "Cerrar link" sets one column on the meeting. Code in doc 07. |
| PWA | **`@vite-pwa/sveltekit`** (Workbox) | Manifest, install prompt, precached app shell, runtime caching. For staff only; the attendance page is not precached. |
| Offline attendance | IndexedDB queue (`idb-keyval`) of **individual taps** (person + present/absent + time), replayed in order on reconnect or focus | The design saves **every tap** ("Cada toque se guarda solo", no Guardar button). Living-room Wi-Fi is unreliable, so no tap may be lost. |
| Real-time | **Server-Sent Events**, one stream per meeting | Pushes every change to everyone watching that meeting: marks from the link, and taps by the other leader or asistente. This drives the "6 de 14 ya marcaron · se actualiza solo" counter on Mostrar QR. Writes go through normal requests, so one-way streams are enough. No extra infrastructure, and it works through every proxy. |
| Scheduler | In-process **`croner`** (§4) | Two daily jobs. No separate worker needed at this scale. |
| QR | `qrcode` (client-side SVG) | "Mostrar QR" for the attendance link needs no server. |
| File storage (group photos) | **Local disk on the server**: a Coolify persistent volume mounted at `/data/uploads`, served by the app. Resized to WebP on upload with **`sharp`**. | No object storage needed for a few photos per church. The volume is included in the server backups. |
| Validation | **Zod**, shared by forms and API | |
| Testing | **Vitest** (business rules) + **Playwright** (E2E on phone and desktop viewports) + a **two-church isolation suite** | |
| Errors / monitoring | **Sentry** (free tier, `@sentry/sveltekit`) + **Uptime Kuma** (self-hosted in Coolify) | Error alerts for server and browser; uptime checks on `/healthz` and the attendance page. |
| i18n | Spanish (Chile, `es-CL`) strings in one `messages/es.ts` file; dates and numbers formatted with `Intl` in `es-CL` and the church timezone (default `America/Santiago`) | Paraglide JS only if a second language is ever needed. |

### Why not a native app?

Nothing in the design needs native APIs. Participants must never install anything, and a PWA covers home-screen install, offline use and (on iOS 16.4+, once installed) push notifications.

## 4. Scheduled jobs (croner, in-process)

| Job | When | Why it needs a schedule |
|---|---|---|
| **Create weekly meetings** | Daily 03:00, each church's timezone | For each group with **"Repetir cada semana"** on, create the coming weeks' meetings from its day, time and place, **skipping dates the leader cancelled** (doc 04 §2). Meetings are also created when a leader opens the app, so the job is a safety net. **Special meetings** ("Junta especial") are created directly by the leader and need no job. |
| **Mark unrecorded meetings** (`programada` → `sin_registro`) | Daily 03:00 | Meetings nobody recorded must not count as absences in "Te extrañamos" (doc 04 §2). |
| **Clean up expired data** | Daily 04:00 | Delete expired sessions, used OTP rows and old rate-limit rows. Housekeeping only. |

"Cumpleaños de la semana" on the leader home is a plain query on `person.birthday`, so it needs no job.

**Not** in the scheduler:
- **Closing the attendance link.** Every request checks the meeting's `link_closes_at` (from the "Link abierto" option) and `link_closed_at` ("Cerrar link"). Nothing needs to run at closing time.
- **Database backups.** Coolify's scheduled Postgres backups to Cloudflare R2 or Backblaze B2.

Every job is idempotent, so a missed run (e.g. during a deploy) is fixed by the next one. The app runs as a single instance, so each job runs exactly once. With more instances, guard them with a Postgres advisory lock.

## 5. Hosting: Hetzner Cloud + Coolify

- **Server:** Hetzner Cloud **CX22** (2 vCPU, 4 GB RAM), about €5–8/month, in **Hillsboro or Ashburn (US)**, Hetzner's closest locations to Chile.
- **Coolify** on the same server gives deploy-on-push from GitHub, automatic HTTPS (Let's Encrypt), logs and environment variables. It also runs:
  - **PostgreSQL**, with scheduled backups to **Cloudflare R2** or **Backblaze B2** (nightly, 30-day retention, restore tested before launch)
  - the **uploads volume** (`/data/uploads`, group photos), copied to the same backup bucket nightly
  - **Uptime Kuma**
- **One app instance** (the scheduler and SSE assume this).
- **OS upkeep:** enable unattended security upgrades and an SSH-key-only login.
- **Portability:** everything is one Docker image plus Postgres. Moving to Railway, Fly.io or Render later is a redeploy plus a database restore.

**Environment variables**

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection, as the non-owner app role so RLS applies |
| `ORIGIN` | Public URL, e.g. `https://grupos.app`. SvelteKit and Better Auth need it. |
| `BETTER_AUTH_SECRET` | Session signing (`openssl rand -base64 32`) |
| `ATTENDANCE_LINK_SECRET` | Signs attendance tokens (32+ random bytes). Rotating it closes every open link. |
| `DEVICE_COOKIE_SECRET` | Signs "Recordarme" cookies (32+ random bytes). Rotating it forgets every remembered phone. |
| `RESEND_API_KEY` | Sending login codes |
| `SENTRY_DSN` | Error reporting |
| `TZ` | `UTC` (church timezones live in the data) |
| `UPLOADS_DIR` | `/data/uploads` (persistent volume for group photos) |

**Before launch:**
- Register a **short domain** [DECIDE]. Attendance links are shared on WhatsApp.
- Verify the sending domain in Resend (SPF/DKIM DNS records).
- HTTPS is required anyway: service workers and PWA install only work over HTTPS.

## 6. Architecture

```
 Staff phone (PWA) ─┐                              ┌─ PostgreSQL (RLS per church)
 Staff desktop     ─┼─ HTTPS ─ Coolify proxy ─ SvelteKit (Node) ─┤
 Attendance page   ─┘          (TLS)          │  ├ pages + form actions
 (participants,                               │  ├ /api/auth/*  (Better Auth)
  no account)                                 │  ├ /c/{church}/api/*  (JSON, SSE stream)
                                              │  └ croner jobs (meetings, cleanup)
                                              └─ Resend (login codes) · Sentry
```

### Routes (SvelteKit)

```
src/routes/
  (public)/
    +page.svelte                     → Splash: "Correo" → Continuar (staff login)
    entrar/codigo/                   → enter the 6-digit code
    a/[slug]/[token]/                → attendance page (participants, no login, minimal JS)
  sin-acceso/                        → logged in but the account has no active role
  c/[church]/                        → tenant scope: hooks check membership (404 if none), set app.church_id
    admin/grupos/                    → Admin · Todos los grupos
    admin/grupos/nuevo/              → Admin · Nuevo grupo
    admin/grupos/[id]/               → Admin · Detalle del grupo
    admin/lideres/ reportes/ ajustes/       [INFERRED, not designed]
    grupo/                           → Líder · Mi grupo
    grupo/asistencia/[meetingId]     → Tomar asistencia
    grupo/link/[meetingId]           → Compartir link (issues the signed token)
    grupo/seguimiento/               → Te extrañamos
    grupo/personas/nueva/            → Nueva persona
    grupo/historial/                 → [INFERRED, not designed]
    api/…                            → JSON endpoints + SSE (doc 04 §7)
```

`src/hooks.server.ts` serves Better Auth and resolves the session. For `/c/[church]/*`, it loads the church by slug, checks for an active `church_membership`, and puts `{church, membership}` in `event.locals`. Every database call goes through `withTenant(churchId, tx => …)`, which sets `app.church_id` so Postgres row-level security applies (doc 03).

The attendance page gets its own lean layout: no app shell, not precached by the service worker, target JS **< 30 KB gzipped**.

### Repo layout

```
/ (single repo)
  src/lib/server/db/schema.ts        Drizzle schema (doc 03); auth-schema.ts generated by Better Auth CLI
  src/lib/server/auth.ts             Better Auth config (emailOTP + Resend)
  src/lib/server/tenant.ts           membership lookup, withTenant()
  src/lib/server/can.ts              permission checks
  src/lib/server/staff.ts            add staff by email
  src/lib/server/attendance-token.ts signed attendance token
  src/lib/server/device-cookie.ts    signed "Recordarme" cookie
  src/lib/server/rules/              pure functions for doc 04 rules (unit-tested)
  src/lib/server/jobs.ts             croner jobs
  src/lib/ui/                        components (doc 05)
  src/lib/messages/es.ts             UI strings
  drizzle/                           migrations (incl. RLS policies)
  tests/unit, tests/e2e, tests/isolation
  Dockerfile, docker-compose.yml     app + Postgres for local dev
  .github/workflows/ci.yml           lint, typecheck, tests, build image → GHCR
```

### CI/CD

GitHub Actions:
- **Every pull request:** lint, typecheck, Vitest, the isolation suite and Playwright, against Postgres in a service container.
- **`main`:** build the Docker image, push it to GitHub Container Registry (GHCR), then trigger the Coolify deploy webhook.

Migrations run at container start (`drizzle-kit migrate`) before the server boots. On first deploy, **`npm run seed`** creates the first church and its first admin from environment variables (`SEED_CHURCH_NAME`, `SEED_CHURCH_SLUG`, `SEED_CHURCH_TIMEZONE`, `SEED_CHURCH_COUNTRY_CODE`, `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`). The seed is idempotent: it does nothing if the church already exists.

## 7. Decision log

| Date | Decision | Alternatives considered |
|---|---|---|
| 13 dic | SvelteKit + `adapter-node` | Next.js (standalone), non-JS backends (Django, Rails, Laravel, Phoenix, Go) |
| 13 dic | Regular server, not serverless | Cloudflare Workers / Netlify + Neon |
| 14 dic | Hetzner + Coolify | Railway, Fly.io + Neon, Render, Kamal, plain Docker Compose |
| 14 dic | Several isolated churches | Single church |
| 14 dic | Better Auth | Own auth following the Lucia guide; hosted auth (Clerk) |
| 14 dic | Staff login with email + code; staff added by email | Email + password; shared access links |
| 14 dic | Resend | Self-hosted mail (port 25 blocked, spam risk), Brevo, SES, Postmark |
| 14 dic | Attendance link: signed token, names only, no stored link records | Stored link table; 2-letter search before showing names |
| 14 dic | Sentry + Uptime Kuma | GlitchTip; logs only |
| 15 dic | Link open time chosen per meeting when scheduling (Hasta las 11 PM / 3 horas / Todo el día), as in the updated prototype | Fixed 8 hours |
| 15 dic | Attendance saved on every tap (no Guardar button); offline queue of taps; SSE to all watchers | Single "Guardar asistencia" batch |
| 15 dic | Meetings: weekly repeat rule with cancellable dates, plus one-off special meetings | Weekly meetings only |
| 15 dic | A staff member belongs to **one** church (no switcher); a leader leads **one** group; v1 church created by a **seed** | Multi-church users; operator console |
| 15 dic | Group photos on the server's local disk (Coolify volume) | Object storage (R2/S3) |
| 15 dic | "Recordarme" as a signed cookie, nothing stored | Stored device table |
| 15 dic | No leader reminders in v1 (so no reminder job, no push) | Web push / email reminders |
| 15 dic | Built for Chile: `America/Santiago`, `+56`, `es-CL` | — |
| 25 dic | **SvelteKit 3** instead of 2: every 2.x release has open security advisories (incl. a high-severity open redirect in enhanced forms) fixed only in 3.1+; Better Auth supports Kit 3 | SvelteKit 2.70 (as first specced) |
