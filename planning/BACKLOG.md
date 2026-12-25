# Backlog

Generated from `planning/backlog.json` by `planning/render_backlog.py`. **Edit the JSON, then re-run the script.**

Unit: **story points (1 point = 1 hour)**. 104 tasks, **369 points** in total.

Every milestone is a **deliverable a real user can use**, deployed on staging (production for M6).

| Milestone | Deliverable | Tasks | Points |
|---|---|---|---|
| **M0 · Foundation: staff can log in** | The church's admin opens the app on staging, logs in with email + 6-digit code, sees Perfil y sesiones and can log out. | 27 | 82 |
| **M1 · Admin: set up groups and leaders** | The admin creates and edits every group (photo, leaders by email), archives groups, manages staff and church settings. Leaders can log in. | 14 | 53 |
| **M2 · Leader: schedule meetings and take attendance** | A leader schedules weekly and special meetings, manages the people in the group and takes attendance tap by tap on the phone. Asistentes help with attendance. | 20 | 84 |
| **M3 · Participants mark themselves (link + QR)** | During a meeting, participants scan the QR or open the WhatsApp link, pick their name and mark; first-time visitors register; phones remember them. The leader sees it live. | 14 | 47 |
| **M4 · Follow-up and stats** | Leaders see who hasn't come in a while (Te extrañamos) and reach them by WhatsApp; admins see group health and attendance stats. | 11 | 31 |
| **M5 · Installable PWA that works offline** | Staff install the app on Android and iPhone; attendance keeps working through a Wi-Fi drop; accessible and fast. | 10 | 35 |
| **M6 · Pilot and go-live** | 2–3 real groups use the app every week for 3 weeks; then all groups go live in production. | 8 | 37 |

Labels: `type:*` (feature, infra, ops, test, design, docs, bug), `area:*` (which part of the app) and `security`.

## M0 · Foundation: staff can log in — 82 pts

**Deliverable:** The church's admin opens the app on staging, logs in with email + 6-digit code, sees Perfil y sesiones and can log out.

**Done when:** The seeded admin logs in on staging over HTTPS with a code from a real email; CI green; backups running.

| ID | Task | Pts | Depends on | Spec |
|---|---|---|---|---|
| M0-01 | Create SvelteKit 3 + TypeScript project | 2 | — | 01 §3 |
| M0-02 | Tailwind v4 theme, fonts and base styles | 3 | M0-01 | 05 §2–§7 |
| M0-03 | Local dev with Docker Compose | 2 | M0-01 | 01 §5 |
| M0-04 | Production Dockerfile and /healthz | 3 | M0-01, M0-10 | 01 §6 |
| M0-05 | CI: lint, typecheck and tests on pull requests | 3 | M0-01 | 01 §6 |
| M0-06 | CD: build image to GHCR and deploy via Coolify | 2 | M0-04, M0-05, M0-07 | 01 §6 |
| M0-07 | Staging server: Hetzner CX22 + Coolify | 4 | — | 01 §5 |
| M0-08 | Backups: database + uploads to R2/B2 | 3 | M0-07 | 01 §5 |
| M0-09 | Sentry and Uptime Kuma | 2 | M0-06 | 01 §3 |
| M0-10 | Drizzle setup and migration workflow | 2 | M0-01 | 03 §1 |
| M0-11 | Database schema (doc 03) | 6 | M0-10 | 03 §4 |
| M0-12 | Better Auth tables in the schema | 2 | M0-10 | 03 §4.1 |
| M0-13 | Row-level security and lookup functions | 5 | M0-11 | 03 §7 |
| M0-14 | withTenant() and church resolution in hooks | 3 | M0-13, M0-17 | 07 §2 |
| M0-15 | Seed: first church and admin | 2 | M0-11, M0-12 | 03 §5 |
| M0-16 | Demo seed with canvas sample data | 3 | M0-15 | 03 §5 |
| M0-17 | Better Auth: email + code login | 3 | M0-12 | 07 §2 |
| M0-18 | Send login codes with Resend | 2 | M0-17 | 07 §2 |
| M0-19 | Login screen: Correo → Continuar | 4 | M0-17, M0-23 | 02 §3.0 |
| M0-20 | Code screen: 6 digits, resend, change email | 4 | M0-19 | 02 §3.0b |
| M0-21 | Post-login routing and Sin acceso | 2 | M0-14, M0-20 | 02 §3.0 |
| M0-22 | Perfil y sesiones | 4 | M0-21 | 02 §3.0b |
| M0-23 | App shell and base components | 6 | M0-02 | 05 §4, §6 |
| M0-24 | Permission helper can() | 2 | M0-14 | 07 §3 |
| M0-25 | es-CL format helpers | 3 | M0-01 | 05 §8 |
| M0-26 | Church isolation test harness | 3 | M0-14, M0-16 | 03 §2 |
| M0-27 | E2E: log in with a code | 2 | M0-20 | 06 §1 |

<details><summary><b>M0-01</b> · Create SvelteKit 3 + TypeScript project (2 pts)</summary>

- [ ] SvelteKit 3 / Svelte 5, TypeScript strict, adapter-node
- [ ] ESLint + Prettier + svelte-check scripts
- [ ] README with local setup

Labels: `type:infra`, `area:platform`
</details>

<details><summary><b>M0-02</b> · Tailwind v4 theme, fonts and base styles (3 pts)</summary>

- [ ] @theme tokens + disp/ser/mic utilities from doc 05 §5
- [ ] Fontsource fonts self-hosted, no Google Fonts calls
- [ ] Motion keyframes copied, disabled under prefers-reduced-motion

Labels: `type:feature`, `area:design-system`
</details>

<details><summary><b>M0-03</b> · Local dev with Docker Compose (2 pts)</summary>

- [ ] docker-compose: app + PostgreSQL 18 + uploads volume
- [ ] .env.example with every variable from doc 01 §5

Labels: `type:infra`, `area:platform`
</details>

<details><summary><b>M0-04</b> · Production Dockerfile and /healthz (3 pts)</summary>

- [ ] Multi-stage Node 24 image
- [ ] Runs drizzle-kit migrate before the server starts
- [ ] /healthz checks the DB connection

Labels: `type:infra`, `area:platform`
</details>

<details><summary><b>M0-05</b> · CI: lint, typecheck and tests on pull requests (3 pts)</summary>

- [ ] GitHub Actions with a Postgres service container
- [ ] Runs lint, svelte-check, Vitest, Playwright (--trace off)

Labels: `type:infra`, `area:platform`
</details>

<details><summary><b>M0-06</b> · CD: build image to GHCR and deploy via Coolify (2 pts)</summary>

- [ ] On main: build + push to GHCR
- [ ] Trigger the Coolify deploy webhook

Labels: `type:infra`, `area:platform`
</details>

<details><summary><b>M0-07</b> · Staging server: Hetzner CX22 + Coolify (4 pts)</summary>

- [ ] Server in a US region, SSH keys only, unattended upgrades
- [ ] Coolify with app, PostgreSQL, uploads volume, HTTPS on a staging domain

Labels: `type:ops`, `area:platform`
</details>

<details><summary><b>M0-08</b> · Backups: database + uploads to R2/B2 (3 pts)</summary>

- [ ] Nightly DB backup and uploads copy, 30-day retention
- [ ] One restore tested and documented

Labels: `type:ops`, `area:platform`
</details>

<details><summary><b>M0-09</b> · Sentry and Uptime Kuma (2 pts)</summary>

- [ ] @sentry/sveltekit on server and client
- [ ] Uptime Kuma checks /healthz

Labels: `type:ops`, `area:platform`
</details>

<details><summary><b>M0-10</b> · Drizzle setup and migration workflow (2 pts)</summary>

- [ ] Drizzle client + drizzle-kit config
- [ ] npm scripts: db:generate, db:migrate

Labels: `type:infra`, `area:data`
</details>

<details><summary><b>M0-11</b> · Database schema (doc 03) (6 pts)</summary>

- [ ] Tables church, church_membership, group, group_leader, person, meeting, attendance, audit_log with enums
- [ ] Composite FKs on church_id; unique constraints from doc 03 (one church per staff, one group per leader, email per church, weekly meeting per date)

Labels: `type:feature`, `area:data`
</details>

<details><summary><b>M0-12</b> · Better Auth tables in the schema (2 pts)</summary>

- [ ] Generate auth-schema.ts with the Better Auth CLI
- [ ] Migration created

Labels: `type:feature`, `area:auth`
</details>

<details><summary><b>M0-13</b> · Row-level security and lookup functions (5 pts)</summary>

- [ ] App connects as a non-owner role
- [ ] RLS policy on every church-owned table
- [ ] SECURITY DEFINER membership_for_user() and meeting_church()

Labels: `type:feature`, `area:data`, `security`
</details>

<details><summary><b>M0-14</b> · withTenant() and church resolution in hooks (3 pts)</summary>

- [ ] /c/[church]/* resolves church + active membership, else 404
- [ ] withTenant sets app.church_id per transaction

Labels: `type:feature`, `area:data`, `security`
</details>

<details><summary><b>M0-15</b> · Seed: first church and admin (2 pts)</summary>

- [ ] npm run seed from SEED_* env vars (America/Santiago, +56)
- [ ] Idempotent

Labels: `type:feature`, `area:data`
</details>

<details><summary><b>M0-16</b> · Demo seed with canvas sample data (3 pts)</summary>

- [ ] Los Pinos and other groups, 14 people, 8 past meetings
- [ ] A second church for isolation tests

Labels: `type:feature`, `area:data`
</details>

<details><summary><b>M0-17</b> · Better Auth: email + code login (3 pts)</summary>

- [ ] emailOTP: 6 digits, 10 min, 5 attempts, disableSignUp
- [ ] Sessions 180 days renewed daily; rate limits; sveltekitCookies

Labels: `type:feature`, `area:auth`
</details>

<details><summary><b>M0-18</b> · Send login codes with Resend (2 pts)</summary>

- [ ] sendVerificationOTP calls Resend without awaiting
- [ ] es-CL email text; staging sending domain verified (SPF/DKIM)

Labels: `type:feature`, `area:auth`
</details>

<details><summary><b>M0-19</b> · Login screen: Correo → Continuar (4 pts)</summary>

- [ ] Mobile + desktop per canvas (Splash, Desk-Login)
- [ ] Same neutral message whether or not the email exists

Labels: `type:feature`, `area:auth`
</details>

<details><summary><b>M0-20</b> · Code screen: 6 digits, resend, change email (4 pts)</summary>

- [ ] autocomplete=one-time-code; Reenviar after 60 s; Cambiar correo
- [ ] Error 'Código incorrecto o vencido'

Labels: `type:feature`, `area:auth`
</details>

<details><summary><b>M0-21</b> · Post-login routing and Sin acceso (2 pts)</summary>

- [ ] Admin → admin/grupos; leader/asistente → grupo
- [ ] No active role → Sin acceso screen

Labels: `type:feature`, `area:auth`
</details>

<details><summary><b>M0-22</b> · Perfil y sesiones (4 pts)</summary>

- [ ] Account info, active sessions list
- [ ] Cerrar sesión; Cerrar sesión en todos los dispositivos; mobile + desktop

Labels: `type:feature`, `area:auth`
</details>

<details><summary><b>M0-23</b> · App shell and base components (6 pts)</summary>

- [ ] BottomNav (mobile) + Sidebar (desktop) with role-based items
- [ ] ScreenHeader, Button, IconButton, TextField, Avatar, Toast
- [ ] Safe-area padding, works at 360 px

Labels: `type:feature`, `area:design-system`
</details>

<details><summary><b>M0-24</b> · Permission helper can() (2 pts)</summary>

- [ ] Actions from doc 02 §2
- [ ] Unit tests for admin, leader, asistente

Labels: `type:feature`, `area:auth`, `security`
</details>

<details><summary><b>M0-25</b> · es-CL format helpers (3 pts)</summary>

- [ ] Dates 'Jue 11 dic', times '8:00 PM' in the church timezone
- [ ] Phones: local input → E.164 +56 → display
- [ ] Plurals; unit tests

Labels: `type:feature`, `area:platform`
</details>

<details><summary><b>M0-26</b> · Church isolation test harness (3 pts)</summary>

- [ ] Helper that runs an endpoint as church A and asserts nothing from church B
- [ ] Runs in CI

Labels: `type:test`, `security`
</details>

<details><summary><b>M0-27</b> · E2E: log in with a code (2 pts)</summary>

- [ ] Playwright, Resend mocked, phone + desktop viewports

Labels: `type:test`, `area:auth`
</details>

## M1 · Admin: set up groups and leaders — 53 pts

**Deliverable:** The admin creates and edits every group (photo, leaders by email), archives groups, manages staff and church settings. Leaders can log in.

**Done when:** All real groups and leaders are loaded on staging and each leader can log in.

| ID | Task | Pts | Depends on | Spec |
|---|---|---|---|---|
| M1-01 | addStaff(): add staff by email | 4 | M0-24 | 07 §4 |
| M1-02 | Groups list data | 3 | M0-14 | 04 §6.2 |
| M1-03 | Todos los grupos (mobile) | 5 | M1-02, M0-23 | 02 §3.1 |
| M1-04 | Todos los grupos (desktop) | 3 | M1-02 | 02 §3.1 |
| M1-05 | Nuevo grupo | 6 | M1-01 | 02 §3.2 |
| M1-06 | Editar grupo | 3 | M1-05 | 02 §3.2 |
| M1-07 | Archivar / Reactivar grupo | 2 | M1-06 | 02 §3.2, 03 §4.4 |
| M1-08 | Group photo upload | 5 | M1-06 | 03 §6 |
| M1-09 | Detalle del grupo | 5 | M1-02 | 02 §3.3 |
| M1-10 | Admin · Líderes | 6 | M1-01 | 02 §3.13 |
| M1-11 | Admin · Ajustes | 5 | M0-14 | 02 §3.13, 03 §4.2 |
| M1-12 | Close a member's sessions (admin) | 1 | M1-10 | 04 §7 |
| M1-13 | Audit log for staff and group actions | 2 | M1-01 | 03 §4.9 |
| M1-14 | E2E: admin creates a group and its leader logs in | 3 | M1-05 | 06 §1 |

<details><summary><b>M1-01</b> · addStaff(): add staff by email (4 pts)</summary>

- [ ] Creates the account if needed; refuses an email that is staff in another church
- [ ] Admin/leader/asistente roles; integration tests

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-02</b> · Groups list data (3 pts)</summary>

- [ ] Active groups sorted by weekday and time; leaders; Sin líder status
- [ ] Search by group or leader name

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-03</b> · Todos los grupos (mobile) (5 pts)</summary>

- [ ] Cards, search field, + Asignar líder on groups without a leader
- [ ] Stats grid placeholders (real numbers in M4)

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-04</b> · Todos los grupos (desktop) (3 pts)</summary>

- [ ] Table layout per Desk-Admin

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-05</b> · Nuevo grupo (6 pts)</summary>

- [ ] Name, day, time, address; 1–2 equal leaders (existing member or name + email)
- [ ] Mobile + desktop (Desk-GrupoForm)

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-06</b> · Editar grupo (3 pts)</summary>

- [ ] Prefilled form, save, change leaders

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-07</b> · Archivar / Reactivar grupo (2 pts)</summary>

- [ ] archived_at set/cleared; hidden from lists; undo toast

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-08</b> · Group photo upload (5 pts)</summary>

- [ ] sharp resize ≤1600 px WebP into UPLOADS_DIR
- [ ] Served by a route that checks the church; Cambiar/Quitar; initials when empty

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-09</b> · Detalle del grupo (5 pts)</summary>

- [ ] Header, photo, leaders, Editar grupo, Ver como líder
- [ ] Mobile + desktop; stats placeholders until M4

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-10</b> · Admin · Líderes (6 pts)</summary>

- [ ] List of leaders and asistentes with their group
- [ ] Agregar líder sheet (name, email, group); remove a role (closes sessions if last)
- [ ] Mobile + desktop

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-11</b> · Admin · Ajustes (5 pts)</summary>

- [ ] Church name, logo upload, timezone, country code, Baja ratio
- [ ] Mobile + desktop

Labels: `type:feature`, `area:admin`
</details>

<details><summary><b>M1-12</b> · Close a member's sessions (admin) (1 pts)</summary>

- [ ] Button in Admin · Líderes; deletes all sessions

Labels: `type:feature`, `area:admin`, `security`
</details>

<details><summary><b>M1-13</b> · Audit log for staff and group actions (2 pts)</summary>

- [ ] staff.add/remove, group.archive, role changes recorded with diff

Labels: `type:feature`, `area:data`
</details>

<details><summary><b>M1-14</b> · E2E: admin creates a group and its leader logs in (3 pts)</summary>

- [ ] Playwright happy path on phone + desktop

Labels: `type:test`, `area:admin`
</details>

## M2 · Leader: schedule meetings and take attendance — 84 pts

**Deliverable:** A leader schedules weekly and special meetings, manages the people in the group and takes attendance tap by tap on the phone. Asistentes help with attendance.

**Done when:** A leader runs a real meeting on staging and records attendance without the link.

| ID | Task | Pts | Depends on | Spec |
|---|---|---|---|---|
| M2-01 | Meeting time rules | 3 | M0-25 | 04 §2.4 |
| M2-02 | Weekly meeting generator | 5 | M2-01 | 04 §2.1 |
| M2-03 | Repeat-rule changes | 4 | M2-02 | 04 §2.1 |
| M2-04 | Mi grupo home (mobile) | 5 | M2-02 | 02 §3.4 |
| M2-05 | Mi grupo dashboard (desktop) | 4 | M2-04 | 02 §3.4 |
| M2-06 | Programar junta: weekly rule | 5 | M2-03 | 02 §3.5 |
| M2-07 | Programar junta: special meeting | 4 | M2-01 | 02 §3.5 |
| M2-08 | Juntas tab | 4 | M2-02 | 02 §3.5 |
| M2-09 | Editar junta: one date, cancel, reactivate | 5 | M2-08 | 04 §2.3 |
| M2-10 | Personas list | 5 | M0-23 | 02 §3.10 |
| M2-11 | Nueva persona | 6 | M2-10, M1-01 | 02 §3.10 |
| M2-12 | Detalle / Editar persona, Quitar del grupo | 5 | M2-11 | 02 §3.10 |
| M2-13 | Attendance tap endpoint | 5 | M0-11 | 04 §3 |
| M2-14 | Tomar asistencia (mobile) | 6 | M2-13 | 02 §3.6 |
| M2-15 | Tomar asistencia on desktop | 3 | M2-14 | 02 §3.6 |
| M2-16 | Más opciones: No hubo junta | 2 | M2-14, M2-09 | 02 §3.6 |
| M2-17 | Cumpleaños de la semana | 3 | M2-11 | 04 §6.4 |
| M2-18 | Asistente views and permissions | 4 | M2-04, M2-08 | 02 §2 |
| M2-19 | Leaders appear as people in their group | 2 | M1-05 | 03 §4.5 |
| M2-20 | E2E: schedule, cancel a date, take attendance | 4 | M2-14, M2-09 | 06 §1 |

<details><summary><b>M2-01</b> · Meeting time rules (3 pts)</summary>

- [ ] link_window → link_closes_at in America/Santiago (DST-safe)
- [ ] Unit tests

Labels: `type:feature`, `area:meetings`
</details>

<details><summary><b>M2-02</b> · Weekly meeting generator (5 pts)</summary>

- [ ] Next 4 weeks; skips existing and cancelled dates; idempotent
- [ ] croner daily job + generation when Mi grupo / Juntas open; tests

Labels: `type:feature`, `area:meetings`
</details>

<details><summary><b>M2-03</b> · Repeat-rule changes (4 pts)</summary>

- [ ] Updates/removes future programada weekly meetings with no attendance and edited=false
- [ ] Turning repeat off; tests

Labels: `type:feature`, `area:meetings`
</details>

<details><summary><b>M2-04</b> · Mi grupo home (mobile) (5 pts)</summary>

- [ ] Junta de hoy (1 or 2), Próxima junta, Próximas juntas (3)
- [ ] Te extrañamos alert placeholder (real in M4)

Labels: `type:feature`, `area:leader`
</details>

<details><summary><b>M2-05</b> · Mi grupo dashboard (desktop) (4 pts)</summary>

- [ ] Desk-Lider layout with the same content

Labels: `type:feature`, `area:leader`
</details>

<details><summary><b>M2-06</b> · Programar junta: weekly rule (5 pts)</summary>

- [ ] Day, time, place, Repetir cada {día}; no Link abierto in weekly mode
- [ ] Admin and leader only; mobile + desktop

Labels: `type:feature`, `area:meetings`
</details>

<details><summary><b>M2-07</b> · Programar junta: special meeting (4 pts)</summary>

- [ ] Name (required), date chips + calendar, time, place, Link abierto

Labels: `type:feature`, `area:meetings`
</details>

<details><summary><b>M2-08</b> · Juntas tab (4 pts)</summary>

- [ ] Upcoming (Semanal/Especial/Cancelada) + past meetings
- [ ] Past meeting opens Tomar asistencia; mobile + desktop

Labels: `type:feature`, `area:meetings`
</details>

<details><summary><b>M2-09</b> · Editar junta: one date, cancel, reactivate (5 pts)</summary>

- [ ] Edit time/place/link window → edited=true
- [ ] Cancelar esta junta with reason; Reactivar

Labels: `type:feature`, `area:meetings`
</details>

<details><summary><b>M2-10</b> · Personas list (5 pts)</summary>

- [ ] Filter, tags (Asistente/Visita), last attended
- [ ] Mobile + desktop (Desk-Personas)

Labels: `type:feature`, `area:people`
</details>

<details><summary><b>M2-11</b> · Nueva persona (6 pts)</summary>

- [ ] Name, phone (+56), full birthday, email (unique per church)
- [ ] Asistente role requires email → addStaff()

Labels: `type:feature`, `area:people`
</details>

<details><summary><b>M2-12</b> · Detalle / Editar persona, Quitar del grupo (5 pts)</summary>

- [ ] Prefilled edit; role change; removed_at keeps history
- [ ] Removing an asistente closes sessions if last role

Labels: `type:feature`, `area:people`
</details>

<details><summary><b>M2-13</b> · Attendance tap endpoint (5 pts)</summary>

- [ ] Upsert per tap with tappedAt; latest change stands
- [ ] programada → realizada on first present; tests

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M2-14</b> · Tomar asistencia (mobile) (6 pts)</summary>

- [ ] Roster, counter + bar, Marcar todos, Guardado status, Listo
- [ ] Subtitles (Líder, Marcó por link…)

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M2-15</b> · Tomar asistencia on desktop (3 pts)</summary>

- [ ] Inline list on the desktop dashboard

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M2-16</b> · Más opciones: No hubo junta (2 pts)</summary>

- [ ] Admin/leader only; cancels today's meeting

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M2-17</b> · Cumpleaños de la semana (3 pts)</summary>

- [ ] Sunday–Saturday week; 29 Feb → 28 Feb; tests
- [ ] Visible to admin, leader, asistente

Labels: `type:feature`, `area:leader`
</details>

<details><summary><b>M2-18</b> · Asistente views and permissions (4 pts)</summary>

- [ ] Asistente Mi grupo and read-only Juntas; no Seguimiento, Programar, No hubo junta
- [ ] Server-side permission tests

Labels: `type:feature`, `area:leader`, `security`
</details>

<details><summary><b>M2-19</b> · Leaders appear as people in their group (2 pts)</summary>

- [ ] Assigning a leader creates/links person role=lider
- [ ] One group per leader enforced

Labels: `type:feature`, `area:people`
</details>

<details><summary><b>M2-20</b> · E2E: schedule, cancel a date, take attendance (4 pts)</summary>

- [ ] Weekly + special meeting, cancel one date, tap attendance

Labels: `type:test`, `area:meetings`
</details>

## M3 · Participants mark themselves (link + QR) — 47 pts

**Deliverable:** During a meeting, participants scan the QR or open the WhatsApp link, pick their name and mark; first-time visitors register; phones remember them. The leader sees it live.

**Done when:** In a real meeting, people mark by QR and link and the leader's counter updates live.

| ID | Task | Pts | Depends on | Spec |
|---|---|---|---|---|
| M3-01 | Signed attendance token | 2 | M2-01 | 07 §5 |
| M3-02 | Issue and close the link | 3 | M3-01 | 04 §4 |
| M3-03 | Participant page shell | 4 | M3-02 | 02 §3.11, 04 §8 |
| M3-04 | Pick your name and mark | 5 | M3-03, M2-13 | 04 §4 |
| M3-05 | Es mi primera vez | 3 | M3-04 | 04 §4 |
| M3-06 | Recordarme: signed device cookie | 4 | M3-04 | 04 §5 |
| M3-07 | Link states: closed, already marked, cancelled | 2 | M3-04 | 02 §3.11 |
| M3-08 | Participant page on desktop | 2 | M3-04 | 02 §3.11 |
| M3-09 | SSE stream for live attendance | 4 | M2-13 | 04 §7 |
| M3-10 | Live updates in Tomar asistencia | 3 | M3-09, M2-14 | 02 §3.6 |
| M3-11 | Mostrar QR | 5 | M3-02, M3-09 | 02 §3.8 |
| M3-12 | Compartir link | 4 | M3-02, M3-09 | 02 §3.7 |
| M3-13 | E2E: mark by link, first time, remembered phone | 4 | M3-06 | 06 §1 |
| M3-14 | Real-phone dry run on staging | 2 | M3-11 | 06 §3 |

<details><summary><b>M3-01</b> · Signed attendance token (2 pts)</summary>

- [ ] HMAC sign/verify with ATTENDANCE_LINK_SECRET; exp = end of meeting day; tests

Labels: `type:feature`, `area:participant`, `security`
</details>

<details><summary><b>M3-02</b> · Issue and close the link (3 pts)</summary>

- [ ] Issued when Tomar asistencia / Mostrar QR / Compartir link open
- [ ] Checks link_closes_at, link_closed_at, cancelled; Cerrar link

Labels: `type:feature`, `area:participant`
</details>

<details><summary><b>M3-03</b> · Participant page shell (4 pts)</summary>

- [ ] Sky layout, no app shell, not precached; noindex, no-store, referrer headers
- [ ] JS budget < 30 KB gzipped

Labels: `type:feature`, `area:participant`
</details>

<details><summary><b>M3-04</b> · Pick your name and mark (5 pts)</summary>

- [ ] Names only (no other data), alphabetical, filter on the phone
- [ ] Mark action with rate limit; 'Ya marcaste' if already present

Labels: `type:feature`, `area:participant`
</details>

<details><summary><b>M3-05</b> · Es mi primera vez (3 pts)</summary>

- [ ] Name required, phone optional → person role=visita + attendance primera_vez

Labels: `type:feature`, `area:participant`
</details>

<details><summary><b>M3-06</b> · Recordarme: signed device cookie (4 pts)</summary>

- [ ] Sign/verify with DEVICE_COOKIE_SECRET; 180 days renewed; person still active check
- [ ] Hola de nuevo screen; ¿No eres…? deletes it; tests

Labels: `type:feature`, `area:participant`, `security`
</details>

<details><summary><b>M3-07</b> · Link states: closed, already marked, cancelled (2 pts)</summary>

- [ ] Copy from doc 02 §3.11

Labels: `type:feature`, `area:participant`
</details>

<details><summary><b>M3-08</b> · Participant page on desktop (2 pts)</summary>

- [ ] Desk-Link layout with all states

Labels: `type:feature`, `area:participant`
</details>

<details><summary><b>M3-09</b> · SSE stream for live attendance (4 pts)</summary>

- [ ] In-process pub/sub; /meetings/:id/stream; publish on taps and link marks
- [ ] Staff-only access

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M3-10</b> · Live updates in Tomar asistencia (3 pts)</summary>

- [ ] Rows update from events; counter and 'marcaron solos con el link'

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M3-11</b> · Mostrar QR (5 pts)</summary>

- [ ] QR (SVG), short URL, live 'N de M ya marcaron', wake lock
- [ ] Link-closed state; Compartir link button; mobile + desktop

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M3-12</b> · Compartir link (4 pts)</summary>

- [ ] Copiar, WhatsApp (wa.me), navigator.share; 'Abierto hasta…'; Cerrar link
- [ ] Ya marcaron · En vivo list

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M3-13</b> · E2E: mark by link, first time, remembered phone (4 pts)</summary>

- [ ] Includes closed link and leader seeing the live counter

Labels: `type:test`, `area:participant`
</details>

<details><summary><b>M3-14</b> · Real-phone dry run on staging (2 pts)</summary>

- [ ] One Android + one iPhone; QR scan, WhatsApp link, remembered device

Labels: `type:test`, `area:participant`
</details>

## M4 · Follow-up and stats — 31 pts

**Deliverable:** Leaders see who hasn't come in a while (Te extrañamos) and reach them by WhatsApp; admins see group health and attendance stats.

**Done when:** Every number on the canvas comes from real data and matches doc 04 §6.

| ID | Task | Pts | Depends on | Spec |
|---|---|---|---|---|
| M4-01 | Missed-meetings calculation | 4 | M2-13 | 04 §6.1 |
| M4-02 | Te extrañamos screen | 5 | M4-01 | 02 §3.9 |
| M4-03 | Home alert: Hace tiempo no los vemos | 1 | M4-01 | 02 §3.4 |
| M4-04 | 6-meeting dot strips | 2 | M4-01 | 04 §6.1 |
| M4-05 | Baja status chip | 2 | M4-01 | 04 §6.2 |
| M4-06 | Admin dashboard stats | 4 | M4-01 | 04 §6.3 |
| M4-07 | Group detail stats and 8-meeting chart | 4 | M4-01 | 04 §6.3 |
| M4-08 | Nightly jobs: sin_registro and cleanup | 3 | M2-02 | 01 §4 |
| M4-09 | Correct a past meeting | 1 | M2-13 | 04 §2.5 |
| M4-10 | Delete a person completely (admin) | 2 | M2-12 | 04 §8 |
| M4-11 | Check all numbers against the demo seed | 3 | M4-06, M4-07 | 04 §6 |

<details><summary><b>M4-01</b> · Missed-meetings calculation (4 pts)</summary>

- [ ] Counts realizada weekly meetings after last present; specials count as última vez
- [ ] Unit tests

Labels: `type:feature`, `area:stats`
</details>

<details><summary><b>M4-02</b> · Te extrañamos screen (5 pts)</summary>

- [ ] +2/+3/+1 mes filters (2/3/4 missed), dot strip, Llamar / Escribir
- [ ] Admin + leader only; mobile + desktop

Labels: `type:feature`, `area:stats`
</details>

<details><summary><b>M4-03</b> · Home alert: Hace tiempo no los vemos (1 pts)</summary>

- [ ] ≥ 3 missed; hidden when 0 or for asistentes

Labels: `type:feature`, `area:stats`
</details>

<details><summary><b>M4-04</b> · 6-meeting dot strips (2 pts)</summary>

- [ ] Personas rows and group detail table; accessible labels

Labels: `type:feature`, `area:stats`
</details>

<details><summary><b>M4-05</b> · Baja status chip (2 pts)</summary>

- [ ] Uses church.low_attendance_ratio; visitas excluded; tests

Labels: `type:feature`, `area:stats`
</details>

<details><summary><b>M4-06</b> · Admin dashboard stats (4 pts)</summary>

- [ ] Grupos activos, Personas, Asistencia semana (Sun–Sat), Por recuperar
- [ ] Tests

Labels: `type:feature`, `area:stats`
</details>

<details><summary><b>M4-07</b> · Group detail stats and 8-meeting chart (4 pts)</summary>

- [ ] Asistentes registrados, Promedio por junta, Última junta, +3 sem.
- [ ] Accessible bar chart

Labels: `type:feature`, `area:stats`
</details>

<details><summary><b>M4-08</b> · Nightly jobs: sin_registro and cleanup (3 pts)</summary>

- [ ] Mark unrecorded meetings; delete expired sessions, OTP and rate-limit rows
- [ ] Idempotent; tests

Labels: `type:feature`, `area:meetings`
</details>

<details><summary><b>M4-09</b> · Correct a past meeting (1 pts)</summary>

- [ ] sin_registro → realizada when someone is marked later

Labels: `type:feature`, `area:attendance`
</details>

<details><summary><b>M4-10</b> · Delete a person completely (admin) (2 pts)</summary>

- [ ] Removes person and their attendance; confirmation

Labels: `type:feature`, `area:people`
</details>

<details><summary><b>M4-11</b> · Check all numbers against the demo seed (3 pts)</summary>

- [ ] Automated test comparing stats with expected values

Labels: `type:test`, `area:stats`
</details>

## M5 · Installable PWA that works offline — 35 pts

**Deliverable:** Staff install the app on Android and iPhone; attendance keeps working through a Wi-Fi drop; accessible and fast.

**Done when:** Installable on Android and iOS; offline taps sync; a11y and Lighthouse audits pass.

| ID | Task | Pts | Depends on | Spec |
|---|---|---|---|---|
| M5-01 | Web app manifest and icons | 2 | M0-02 | 01 §3 |
| M5-02 | Service worker and offline shell | 5 | M5-01 | 04 §8 |
| M5-03 | Offline tap queue | 6 | M5-02, M2-13 | 04 §3 |
| M5-04 | Design: install prompt and 404 | 2 | — | 06 §2 |
| M5-05 | Install prompt | 3 | M5-01, M5-04 | 02 §3.14 |
| M5-06 | Empty states, error pages and 404 | 3 | M5-04 | 02 §3.14 |
| M5-07 | Accessibility audit and fixes | 5 | — | 05 §9 |
| M5-08 | Performance budget | 4 | M3-04 | 04 §8 |
| M5-09 | Small screens and zoom | 2 | — | 05 §4 |
| M5-10 | Security review | 3 | — | 04 §8 |

<details><summary><b>M5-01</b> · Web app manifest and icons (2 pts)</summary>

- [ ] Name, icons, theme color, standalone display

Labels: `type:feature`, `area:pwa`
</details>

<details><summary><b>M5-02</b> · Service worker and offline shell (5 pts)</summary>

- [ ] @vite-pwa/sveltekit; Mi grupo, Personas, today's Tomar asistencia open offline
- [ ] Participant page not precached

Labels: `type:feature`, `area:pwa`
</details>

<details><summary><b>M5-03</b> · Offline tap queue (6 pts)</summary>

- [ ] IndexedDB queue with tappedAt, replayed in order
- [ ] 'Sin conexión · se guardará al volver' status; tests

Labels: `type:feature`, `area:pwa`, `area:attendance`
</details>

<details><summary><b>M5-04</b> · Design: install prompt and 404 (2 pts)</summary>

- [ ] Mobile + desktop boards on the canvas

Labels: `type:design`
</details>

<details><summary><b>M5-05</b> · Install prompt (3 pts)</summary>

- [ ] Android beforeinstallprompt; iOS 'Agregar a inicio' instructions

Labels: `type:feature`, `area:pwa`
</details>

<details><summary><b>M5-06</b> · Empty states, error pages and 404 (3 pts)</summary>

- [ ] Every list has an empty state; friendly errors

Labels: `type:feature`, `area:design-system`
</details>

<details><summary><b>M5-07</b> · Accessibility audit and fixes (5 pts)</summary>

- [ ] axe + manual screen reader pass (VoiceOver, TalkBack)
- [ ] Checklist doc 05 §9 complete

Labels: `type:test`, `area:design-system`
</details>

<details><summary><b>M5-08</b> · Performance budget (4 pts)</summary>

- [ ] Lighthouse mobile ≥ 90 on the participant page; JS < 30 KB; font subsetting

Labels: `type:test`, `area:participant`
</details>

<details><summary><b>M5-09</b> · Small screens and zoom (2 pts)</summary>

- [ ] 360 px wide, 200 % zoom, safe areas on iPhone

Labels: `type:test`, `area:design-system`
</details>

<details><summary><b>M5-10</b> · Security review (3 pts)</summary>

- [ ] CSRF, rate limits, headers, RLS bypass attempts, token/cookie tampering

Labels: `type:test`, `security`
</details>

## M6 · Pilot and go-live — 37 pts

**Deliverable:** 2–3 real groups use the app every week for 3 weeks; then all groups go live in production.

**Done when:** Pilot groups use it weekly without help; production live for all groups.

| ID | Task | Pts | Depends on | Spec |
|---|---|---|---|---|
| M6-01 | Production environment | 3 | — | 06 §3 |
| M6-02 | Production restore test | 2 | M6-01 | 06 §3 |
| M6-03 | Seed production and load pilot groups | 2 | M6-01 | 03 §5 |
| M6-04 | User guides | 3 | — | 06 §3 |
| M6-05 | Pilot onboarding with leaders | 2 | M6-03, M6-04 | 06 §1 |
| M6-06 | Pilot follow-up (3 weeks) | 6 | M6-05 | 06 §1 |
| M6-07 | Pilot bug-fix buffer | 16 | M6-06 | 06 §1 |
| M6-08 | Go-live for all groups | 3 | M6-07 | 06 §1 |

<details><summary><b>M6-01</b> · Production environment (3 pts)</summary>

- [ ] Domain, Coolify production app, secrets, Resend production domain

Labels: `type:ops`, `area:platform`
</details>

<details><summary><b>M6-02</b> · Production restore test (2 pts)</summary>

- [ ] Restore last night's backup to a scratch DB and check it

Labels: `type:ops`, `area:platform`
</details>

<details><summary><b>M6-03</b> · Seed production and load pilot groups (2 pts)</summary>

- [ ] Church + admin seeded; pilot groups and leaders added

Labels: `type:ops`, `area:admin`
</details>

<details><summary><b>M6-04</b> · User guides (3 pts)</summary>

- [ ] 'Cómo entrar' (staff), 'Cómo tomar asistencia' (leaders), WhatsApp message template

Labels: `type:docs`
</details>

<details><summary><b>M6-05</b> · Pilot onboarding with leaders (2 pts)</summary>

- [ ] Short session; install the PWA on their phones

Labels: `type:ops`
</details>

<details><summary><b>M6-06</b> · Pilot follow-up (3 weeks) (6 pts)</summary>

- [ ] Weekly check-in; feedback triaged into issues

Labels: `type:ops`
</details>

<details><summary><b>M6-07</b> · Pilot bug-fix buffer (16 pts)</summary>

- [ ] Fix issues found during the pilot

Labels: `type:bug`
</details>

<details><summary><b>M6-08</b> · Go-live for all groups (3 pts)</summary>

- [ ] All groups and leaders loaded; announcement to leaders

Labels: `type:ops`
</details>

