# 04 · Business Rules & API

**Status: REVIEWED, round 1 applied** (15 dic 2026). Follows docs 01–03.

The rules below live in `src/lib/server/rules/` as **pure functions with unit tests**. Where a rule comes from the canvas's "Cómo funciona" board, it is quoted.

### What changed in this version

| Change | Why |
|---|---|
| Meetings: **weekly repeat rule** + **special meetings**, cancel/edit one date, generated 4 weeks ahead | Prototype: Programar junta, Juntas, Editar junta |
| Attendance **saved per tap** (no "Guardar"); offline taps replayed by time; **the latest change stands** | Prototype, review 15 dic |
| Link window per meeting; link active when Tomar asistencia / Mostrar QR opens | Prototype, decision 15 dic |
| First-time visitor: **name only required**, added as **Visita** with no confirmation step | Review 15 dic |
| **Te extrañamos: admins and leaders only** (not asistentes) | Prototype permissions |
| Birthdays of the week; **week runs Sunday–Saturday** | Prototype, review 15 dic |
| One church per staff member, one group per leader; no switcher endpoints | Decisions 15 dic |
| "Baja" threshold from `church.low_attendance_ratio` | Decision 15 dic |
| Built for **Chile** (`America/Santiago`, `+56`, `es-CL`) | Review 15 dic |
| API updated: scheduling, per-tap attendance, people, photos, settings | All of the above |

---

## 0. Who logs in, and how

- **Only staff have accounts**: church admins, leaders and asistentes. **Participants never log in.** Their only access is the attendance link (§4).
- **Login = email + 6-digit code** (Better Auth emailOTP). The code expires after 10 minutes and allows 5 attempts. "Reenviar" is limited to 1 per 60 s per email. No passwords.
- **No public sign-up.** An account exists only because an admin (or a leader, for asistentes) **added that email**. An unregistered email gets the same neutral message and no code.
- **A staff member belongs to one church**; adding an email that is staff in another church is refused.
- **Sessions:** 180 days, renewed with use. Listed under "Sesiones activas". The user, or a church admin, can close them. Removing a person's last staff role closes their sessions.
- **The only email sent** is the login code ("Tu código para entrar: 123456"), via Resend.

## 1. Time

- Every "today", "end of day" and "this week" uses the **church timezone** (`church.timezone`). Timestamps are stored in UTC and converted only at the edges.
- **A week runs Sunday–Saturday**, following JavaScript's standard (`Date.getDay()`: 0 = domingo). Used for "Asistencia semana" and "Cumpleaños de la semana". (Review 15 dic.)
- **Built for Chile:** default timezone `America/Santiago` (with daylight-saving changes, so always convert with the IANA zone), country code `+56`, locale **`es-CL`**.
- Display: `Jue 11 dic · 8:00 PM` (12-hour clock with AM/PM, as designed), using `Intl.DateTimeFormat('es-CL', { hour12: true, … })`.

## 2. Meetings — *"La app crea la junta sola cada semana"*

### 2.1 Weekly meetings (repeat rule)
- The **repeat rule** lives on the group: `weekday`, `start_time`, `address`, `repeats_weekly` (doc 03 §4.4). The admin sets day, time and address in Nuevo/Editar grupo. Admins and leaders change them, and turn repeating on or off, in **Programar junta**.
- **Generation:** a daily job (03:00 church time) makes sure every non-archived group with `repeats_weekly` and ≥ 1 leader has its weekly meetings for the **next 4 weeks** (`kind = semanal`, `link_window = hasta_23`).
  - It is idempotent (unique `(group_id, local_date)` for weekly).
  - It skips dates that already exist, including **cancelled** ones, so a cancelled date is never recreated.
  - Opening Mi grupo or Juntas runs the same generation for that group, so the job is only a safety net.
- **Changing the rule** (day, time, address) updates or recreates **future** weekly meetings that are `programada`, have **no attendance** and were **not edited by hand** (`edited = false`). Turning repeat off deletes those same future meetings.

### 2.2 Special meetings
- Created in Programar junta › **Junta especial**: name (required), date, time, place, "Link abierto". Saved directly (`kind = especial`). Any day, even the same day as a weekly meeting.

### 2.3 Editing and cancelling one date
- **Editar junta** changes one meeting's time, place or link window and sets `edited = true`.
- **Cancelar esta junta** (optional reason, e.g. "Navidad") → `status = cancelada`, shown as "No hay junta · Navidad". Other weeks are unaffected.
- **"No hubo junta"** in Tomar asistencia does the same for today's meeting.
- A cancelled meeting can be **reactivated** ("Reactivar junta") while it's in the future or today.
- Only **admins and leaders** can schedule, edit or cancel, "No hubo junta" included (doc 02 §2).

### 2.4 Link window
- `link_window` → `link_closes_at`, in the church timezone:
  - **Hasta las 11 PM** = 23:00 that day
  - **3 horas** = `starts_at` + 3 h
  - **Todo el día** = 23:59:59 that day
- Recomputed whenever the time or window changes.

### 2.5 Status
| From | To | When |
|---|---|---|
| `programada` | `realizada` | the first time **anyone is marked present** (link or staff) |
| `programada` | `cancelada` | Cancelar esta junta / No hubo junta |
| `cancelada` | `programada` | Reactivar junta |
| `programada` | `sin_registro` | the nightly job, the day after a meeting with nobody marked |
| `sin_registro` | `realizada` | staff mark attendance later (from Juntas › past meetings) |

**`cancelada` and `sin_registro` meetings don't count as absences.** "Si no hubo junta, no cuenta como falta."

### 2.6 Which meeting the home shows
- **Junta de hoy**: meetings whose `local_date` is today and not cancelled. If there are two (weekly + special), show both.
- **Próximas juntas**: the next 3 meetings after today, cancelled ones included (tagged "Cancelada").
- On a day without a meeting: "Próxima junta: {día} · {hora}".

## 3. Attendance — saved on every tap

*"La asistencia junta dos fuentes: lo que marca el líder y lo que marcan las personas con el link."*

- **Roster** for a meeting: every active person of the group (participantes, asistentes, líderes, visitas), plus anyone already marked for it even if removed later.
- **A staff tap** = one request `{personId, present, tappedAt}` → upsert into `attendance`:
  - sets `present`, `changed_at`, `changed_by`
  - on the first present mark, also sets `source = lider` and `marked_at`
- **"Marcar todos"** = the same, for every unmarked person, in one request.
- **A link mark** (`source = link`, `link_recordado`, `primera_vez`) sets `present = true`:
  - **No row yet:** insert it, with this source and time.
  - **Row already present:** nothing changes, and the participant sees "Ya marcaste hoy a las {hora}".
  - **Row unchecked by staff:** **the latest change stands** (review 15 dic). A link mark made after the uncheck sets `present = true` again. The source stays as first recorded; `changed_at` is updated and `changed_by` is null.
- **Offline:** the phone queues taps with their `tappedAt` and replays them in order. The server applies a tap only if `tappedAt` is newer than the row's `changed_at`. **The latest change stands** across staff taps and link marks alike.
- **Every change** is pushed over SSE to everyone watching the meeting (§7): staff on Tomar asistencia, Mostrar QR and the desktop dashboard.
- **Corrections:** any past meeting can be reopened from Juntas and tapped the same way, also by asistentes.

## 4. The attendance link — `/a/{slug}/{token}`

| Rule | Source |
|---|---|
| **Signed token, nothing stored:** `base64url({m: meetingId, c: churchId, iat, exp}).HMAC-SHA256` with `ATTENDANCE_LINK_SECRET`. `exp` = end of the meeting day (hard ceiling). | Decisions 14–15 dic |
| On every request: valid signature, `exp` not passed, **now < `meeting.link_closes_at`**, `iat > meeting.link_closed_at`, meeting not `cancelada`. | |
| **When it opens:** a token is issued when staff open **Tomar asistencia**, **Mostrar QR** or **Compartir link** for a meeting that isn't cancelled and is today. | Prototype "Ciclo de una junta" |
| **When it closes:** at `link_closes_at` (the "Link abierto" option) or with **Cerrar link** (`link_closed_at = now()`). | Prototype |
| **What it shows:** the group's active people, **names only** (initials derived from them), alphabetical, with a filter box on the phone. No phones, roles, birthdays or history are sent. | Decision 14 dic |
| Marking twice → "Ya marcaste hoy a las {hora}" (no second row). | "no se cuenta dos veces" |
| Rate limits: mark 10/min per IP + token; first time 5/hour per IP + token. | [INFERRED] abuse protection |
| The token can't be forged or altered. The slug (`pinos-11dic`) is cosmetic. Rotating `ATTENDANCE_LINK_SECRET` closes every open link. | |
| `noindex`, `Referrer-Policy: same-origin`, `Cache-Control: no-store`. | [INFERRED] |

**First time ("Es mi primera vez")** (review 15 dic):
- **Nombre completo** is required; **Teléfono** is optional.
- This creates `person(role = visita)` in the group **right away**, with no confirmation step, and marks them present (`source = primera_vez`).
- If "Recordarme" is on, it sets the device cookie.
- The leader can later change their role or remove them in Personas.

## 5. "Recordarme" — signed cookie, nothing stored

- Marking with "Recordarme" sets an **httpOnly cookie `gc_dev_{groupId}`** (path `/a`, Secure, SameSite=Lax): `base64url({p: personId, g: groupId, exp}).HMAC` with `DEVICE_COOKIE_SECRET`.
- When the page opens, the server checks the signature, the expiry, that `g` is this meeting's group, and that the person is **still active in that group**. If all pass, it shows "Hola de nuevo, {nombre}" with one tap.
- The cookie lasts **180 days, renewed** on every use.
- "¿No eres…? Cambiar persona" deletes it.
- Removing the person from the group invalidates it at once.
- **One person per group per phone.** A family member uses "Cambiar persona".
- Rotating `DEVICE_COOKIE_SECRET` forgets every phone (emergency only).

## 6. Follow-up, stats and birthdays

### 6.1 "Te extrañamos" (admins and leaders only)
*"Se mide por juntas del grupo, no por semanas."*
- For each active person who isn't a visita: `missed` = the number of **`realizada` weekly** meetings of their group after their last present mark (or after `joined_at` if they never came).
- **Special meetings** (review 15 dic): attending one **counts** as "última vez"; missing one is **not** an absence.
- Filter chips, assuming weekly meetings: **+2 semanas → missed ≥ 2**, **+3 semanas → ≥ 3** (default), **+1 mes → ≥ 4** (confirmed, review 15 dic).
- Subtitle: "{missed} semanas · última vez {fecha}".
- The **leader home alert** uses ≥ 3 ("Más de 3 semanas sin asistir").
- A person leaves the list automatically when they come again.
- **Dot strip**: the last 6 `realizada` weekly meetings, oldest → newest.

### 6.2 Group status chip (admin list)
- **Sin líder**: no `group_leader` rows.
- **Baja**: at the last `realizada` weekly meeting, present members < `church.low_attendance_ratio` × active members (default **0.50**, set in Ajustes). Visitas count in neither number.
- **Activo**: otherwise. A group with no meetings yet shows "Sin juntas aún" and is Activo.

### 6.3 Admin dashboard and group detail
- **Grupos activos** = non-archived groups.
- **Personas** = active people who aren't visitas, across active groups.
- **Asistencia semana** = Σ present members ÷ Σ active members, over this week's `realizada` meetings (visitas excluded).
- **Por recuperar · +3 semanas** = people with missed ≥ 3.
- **Group detail:**
  - **Asistentes registrados** = active members who aren't visitas
  - **Promedio por junta** = average present over the last 8 `realizada` meetings (visitas included, since they were there)
  - **Últimas 8 juntas** = present count per meeting
  - **Sin venir hace +3 semanas** = members of this group with missed ≥ 3

### 6.4 Cumpleaños de la semana
- Active people of the group whose birthday (day + month) falls **Sunday–Saturday of the current week**. A 29 Feb birthday shows on 28 Feb in non-leap years.
- Shown as first name + weekday and date, sorted by date. Visible to **admins, leaders and asistentes**.

## 7. API surface

Pages use SvelteKit `load` + **form actions** (they work without JS). JSON endpoints only for things the client calls directly: taps, SSE, link issuing.
- Staff endpoints live under `/c/{church}/api/…` (shortened below to `/api/…`).
- The hooks check the session and the church membership first. A resource from another church returns **404**.
- **Permissions** use `can()` with the actions of doc 02 §2 (doc 07 §3).

| Method & path | Who | Purpose |
|---|---|---|
| **Auth (Better Auth)** | | |
| `POST /api/auth/email-otp/send-verification-otp` `{email, type:"sign-in"}` | public, rate-limited | send the code |
| `POST /api/auth/sign-in/email-otp` `{email, otp}` | public, rate-limited | sign in |
| `POST /api/auth/sign-out` · `GET /api/auth/list-sessions` · `POST /api/auth/revoke-sessions` | logged in | sign out, Sesiones activas |
| **Church & staff** | | |
| `PATCH /api/church` `{name, timezone, defaultCountryCode, lowAttendanceRatio}` · `PUT /api/church/logo` | admin | Ajustes |
| `GET /api/staff` | admin | Admin · Líderes |
| `POST /api/staff` `{name, email, role: admin or leader or asistente, groupId?, personId?}` | admin (leader for asistente) | add staff by email |
| `DELETE /api/staff/:userId/role` `{role, groupId?}` | admin (leader for asistente) | remove a role; closes sessions if it was the last |
| `POST /api/staff/:userId/revoke-sessions` | admin | close all of a member's sessions |
| **Groups** | | |
| `GET /api/groups?q=` | admin | list + status + stats |
| `POST /api/groups` · `PATCH /api/groups/:id` | admin | create / edit (name, day, time, address) |
| `POST /api/groups/:id/archive` · `/unarchive` | admin | Archivar / Reactivar grupo |
| `PUT /api/groups/:id/leaders` `{userIds}` | admin | 1–2 leaders (checked here) |
| `PUT /api/groups/:id/photo` · `DELETE …/photo` | admin | group photo |
| `PUT /api/groups/:id/schedule` `{weekday, startTime, address, repeatsWeekly}` | admin, leader | the weekly repeat rule (Programar junta) |
| **People** | | |
| `GET /api/groups/:id/people` | group staff | Personas |
| `POST /api/groups/:id/people` `{fullName, phone?, email?, birthday?, role}` | group staff (asistente role: admin, leader) | Nueva persona |
| `PATCH /api/people/:id` · `DELETE /api/people/:id` | group staff (role changes: admin, leader) | edit / Quitar del grupo |
| `DELETE /api/people/:id?hard=true` | admin | delete a person and their attendance completely |
| `GET /api/groups/:id/missing?min=3` | admin, leader | Te extrañamos |
| **Meetings** | | |
| `GET /api/groups/:id/meetings?from&to` | group staff | Juntas (upcoming + past) |
| `POST /api/groups/:id/meetings` `{title, date, time, place?, linkWindow}` | admin, leader | Junta especial |
| `PATCH /api/meetings/:id` `{time?, place?, linkWindow?, title?}` | admin, leader | Editar junta (one date) |
| `POST /api/meetings/:id/cancel` `{reason?}` · `/reactivate` | admin, leader | cancel / reactivate (incl. "No hubo junta") |
| `GET /api/meetings/:id` | group staff | roster + current marks |
| `POST /api/meetings/:id/attendance` `{personId, present, tappedAt}` | group staff | **one tap** |
| `POST /api/meetings/:id/attendance/all` `{tappedAt}` | group staff | Marcar todos |
| `GET /api/meetings/:id/link` → `{url, closesAt}` | group staff | issue the signed token (nothing stored) |
| `POST /api/meetings/:id/link/close` | group staff | Cerrar link |
| `GET /api/meetings/:id/stream` | group staff | **SSE**: `attendance.changed {personId, present, source, at}`, `link.closed` |
| **Public attendance page** | | |
| `GET /a/{slug}/{token}` | valid token | header + **names only**, or "Hola de nuevo" |
| `POST /a/{slug}/{token}?/mark` `{personId, remember}` | rate-limited | mark present (+ device cookie) |
| `POST /a/{slug}/{token}?/markRemembered` | rate-limited | one tap |
| `POST /a/{slug}/{token}?/firstTime` `{fullName, phone?, remember}` | rate-limited | Es mi primera vez |
| `POST /a/{slug}/{token}?/forget` | public | ¿No eres…? |

"group staff" = an admin of the church, or a leader or asistente of that group.
- Asistente permissions: register people, take attendance, show the QR / share the link, close the link.
- **Not** for asistentes: scheduling or cancelling ("No hubo junta" included), Te extrañamos, roles.

## 8. Non-functional

- **Performance.** The attendance page loads in < 1.5 s on a mid-range Android over 3G (Lighthouse mobile ≥ 90), JS < 30 KB gzipped, fonts subset and self-hosted. A tap is confirmed ("Guardado") in < 300 ms on a normal connection.
- **Offline (staff PWA).** Mi grupo, Personas and today's Tomar asistencia open from cache. Taps queue and sync.
- **Privacy.**
  - Phones, emails and birthdays are visible only to staff of that group and to admins.
  - Anyone holding an open attendance link sees the group's names until it closes.
  - **Quitar del grupo** keeps the person's history. A full deletion (person + their attendance) is available to admins. This is a local app for a church in Chile, not a SaaS, so no extra compliance work is planned for v1 (review 15 dic).
- **Church isolation.** Membership check + composite foreign keys + RLS (doc 03), plus the two-church test suite in CI.
- **Security.** CSRF protection (SvelteKit form actions + same-origin checks on JSON), httpOnly SameSite=Lax cookies, permission checks on the server, rate limiting (in memory; one instance).
- **Backups.** Nightly database + uploads volume, 30-day retention, restore tested before launch.
- **Accessibility.** WCAG 2.2 AA: real buttons and labels, `aria-pressed` toggles, 44 px targets, focus rings, `prefers-reduced-motion`, as on the canvas.

## 9. Open questions

None open. Resolved in review 15 dic:
- the week starts on **Sunday** (JavaScript standard)
- special meetings count as "última vez" but missing one isn't an absence
- filters = 2 / 3 / 4 missed meetings
- **the latest change stands** between staff taps and link marks
- built for **Chile** (`America/Santiago`, `+56`, `es-CL`), with no extra privacy compliance in v1
