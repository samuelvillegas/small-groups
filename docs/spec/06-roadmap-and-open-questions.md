# 06 · Roadmap & Open Questions

**Status: UPDATED, ready for review** (18 dic 2026). Docs 01–05 are decided and reviewed. This doc turns them into a build plan.

### What changed in this version

| Change | Why |
|---|---|
| Story points (1 pt = 1 h) from a granular backlog of 104 tasks; tracking in GitHub Projects | Decision 18 dic |
| Milestones rebuilt around the decisions: one church from a seed, staff login with email + code, scheduling, per-tap attendance, signed link and cookie | Docs 01–04 |
| Removed: church switcher, operator console, visit confirmation, Historial, group numbers, reminders | Reviews 14–15 dic |
| Design status per screen: everything designed except Reportes, install prompt and 404 | Canvas rounds 1–5 |
| Launch checklist and "not in v1" list added | |
| The open-question list shrank from 15 to 4 | Everything else decided |

---

## 1. Milestones

Each milestone is a **deliverable a real user can use**. Sizes are **story points, 1 point = 1 hour** (decision 18 dic), summed from the granular tasks in [`planning/BACKLOG.md`](../../planning/BACKLOG.md). **Each milestone ends deployed on staging** (Hetzner + Coolify), with its tests green in CI.

| # | Milestone | Scope | Done when | Points |
|---|---|---|---|---|
| **M0** | **Foundation** | Repo, SvelteKit + TypeScript, Tailwind tokens + fonts (doc 05), Drizzle schema + migrations + **RLS** (doc 03), **seed** (church + first admin), Docker, GitHub Actions → GHCR → Coolify, Sentry, Uptime Kuma, backups (DB + uploads). **Login**: email → 6-digit code (Better Auth emailOTP + Resend), Sesiones activas, Perfil, Sin acceso. **Two-church isolation test suite.** | The seeded admin logs in on staging over HTTPS with a code from a real email | 82 |
| **M1** | **Admin** | Todos los grupos (list, search, status chips), Nuevo grupo, Editar grupo (photo to local disk, leaders by name + email, **Archivar / Reactivar**), Detalle del grupo (without charts), **Admin · Líderes** (add/remove staff), **Ajustes** (name, logo, timezone, +56, "Baja" ratio). Mobile + desktop. | The admin can set up every group and its leaders, and the leaders can log in | 53 |
| **M2** | **Leader core** | Mi grupo home (Junta de hoy, Próximas juntas, Cumpleaños), **Programar junta** (weekly rule, special meetings), **Juntas** (upcoming + past), **Editar / Cancelar / Reactivar** a date, weekly **generator job**, Personas (list, detail, Nueva / Editar persona, Quitar del grupo, make Asistente by email), **Tomar asistencia with per-tap saving**, Marcar todos, "No hubo junta". Asistente view. Mobile + desktop. | A leader schedules meetings and takes attendance without the link | 84 |
| **M3** | **Attendance link** | **Signed link token** (window per meeting, Cerrar link), participant page (**names only**, filter), mark, **Primera vez** (name only → Visita), "Recordarme" **signed cookie**, link states (closed / already marked / cancelled), **Mostrar QR** (wake lock), **Compartir link** (Copiar, WhatsApp, share sheet), **SSE** live counter and list, rate limits. "Latest change stands" between taps and link marks. | During a real meeting, people mark themselves by QR and link, and the leader sees it live | 47 |
| **M4** | **Follow-up & stats** | **Te extrañamos** (+2 / +3 / +1 mes, dot strips, Llamar / Escribir), home alert, "Baja" chips, admin dashboard stats, group detail stats + **Últimas 8 juntas** chart, nightly `sin_registro` job, cleanup job. | Every number on the canvas comes from real data and matches doc 04 §6 | 31 |
| **M5** | **PWA & polish** | Manifest + icons, install prompt, offline shell (Mi grupo, Personas, today's Tomar asistencia), **offline tap queue**, empty / error / 404 states, a11y audit (doc 05 §9), Lighthouse ≥ 90 on the participant page, performance budget (JS < 30 KB on `/a/…`). | Installable on Android and iOS; works through a Wi-Fi drop; audits pass | 35 |
| **M6** | **Pilot** | 2–3 real groups for 3 weeks. Real meetings, feedback, fixes. Backups restored once as a test. Short guides for admins and leaders (WhatsApp-friendly). | The pilot groups use it every week without help, then go-live to all groups | 37 (3 calendar weeks) |

**Total: 369 points (104 tasks).** For one developer at ~30 focused hours a week, that's about **12–13 weeks**, including the 3-week pilot. M3 can start in parallel with M2 once the meeting and attendance tables exist.
- **Points cover the work itself.** Meetings, reviews and waiting on feedback are not included, so plan velocity from real data after M0.
- **M6 includes a 16-point bug-fix buffer** for the pilot. No other contingency is built in.

### Tests expected per milestone
- **Unit (Vitest):** every rule in doc 04 has unit tests: link window, repeat-rule generation and changes, status transitions, "latest change stands", missed-meeting counts, "Baja", the birthday week (Sunday–Saturday, 29 Feb), token and cookie signing.
- **Isolation suite:** grows with every new endpoint.
- **E2E (Playwright, phone + desktop viewports):**
  - login with a code (Resend mocked)
  - create a group
  - schedule meetings
  - take attendance
  - mark through the link
  - first-time visitor
  - remembered device
  - Te extrañamos

### Tracking: GitHub Projects

- Repo **`samuelvillegas/small-groups`**:
  - one **GitHub milestone per milestone** (M0–M6), with the deliverable in its description
  - **one issue per task**, titled `[M0-01] …`, with acceptance criteria, spec reference, dependencies (linked issues) and **Story points** in the body
- Labels:
  - `type:*`: feature, infra, ops, test, design, docs, bug
  - `area:*`: which part of the app
  - `security`
- A **GitHub Project (v2)** with a **Points** number field holds every issue. Group or slice it by Milestone to see the points per milestone.
- **Source of truth:** `planning/backlog.json`.
  - `planning/render_backlog.py` regenerates `BACKLOG.md`.
  - `planning/github/create_issues.py` creates the labels, milestones and issues. It is re-runnable and never duplicates.
  - `planning/github/setup_project.sh` creates the Project and fills Points. It needs `gh` with the `project` scope (`gh auth refresh -s project`).
- New work found later: add it to the JSON (next id in the milestone) and re-run the scripts, or create the issue by hand with the same body format.

## 2. Design status (canvas)

Canvas: https://claude.ai/artifact/Uui8TJBF3cDyPf9uDQZsUC

| Area | Mobile | Desktop |
|---|---|---|
| Login: Splash, Código, Sin acceso, Perfil y sesiones | ✅ | ✅ |
| Admin: Grupos, Nuevo / Editar grupo (Archivar), Detalle, Líderes, Ajustes | ✅ | ✅ |
| Líder: Mi grupo, Juntas, Programar, Editar junta | ✅ | ✅ |
| Líder: Tomar asistencia (menu, offline), Mostrar QR, Compartir link | ✅ | ✅ |
| Líder: Personas, Detalle / Nueva / Editar persona, Te extrañamos | ✅ | ✅ |
| Asistente: Mi grupo, Juntas | ✅ | ✅ (attendance via the leader board's `asistente` tweak) |
| Participante: Marcar, Primera vez, Estados, Dispositivo recordado | ✅ | ✅ |
| Reportes | ❌ not designed (content not defined, §4) | ❌ |
| Install prompt, 404 | ❌ (design in M5) | ❌ |

Canvas version `1797377355-9bff`: 43 boards, mobile and desktop at parity. **Where the canvas and the spec disagree, the spec wins** (doc 05 §10).

## 3. Launch checklist

- [ ] **Domain** bought (§4.1); DNS pointing to the Hetzner server.
- [ ] Hetzner CX22 (US region) + Coolify installed; SSH keys only; unattended upgrades on.
- [ ] Coolify: app, PostgreSQL, uploads volume, Uptime Kuma.
- [ ] Environment variables set:
  - `DATABASE_URL`, `ORIGIN`
  - `BETTER_AUTH_SECRET`, `ATTENDANCE_LINK_SECRET`, `DEVICE_COOKIE_SECRET`
  - `RESEND_API_KEY`, `SENTRY_DSN`, `UPLOADS_DIR`, `TZ=UTC`
  - `SEED_*`
- [ ] **Resend:** sending domain verified (SPF, DKIM); a test code arrives in Gmail and Outlook inboxes (not spam).
- [ ] **Backups:** nightly DB + uploads to R2/B2; **one restore tested**.
- [ ] Seed run: church (`America/Santiago`, `+56`) + first admin.
- [ ] Sentry receiving errors; Uptime Kuma checking `/healthz` and an attendance URL.
- [ ] PWA installed and tested on one Android and one iPhone.
- [ ] Short guides: "Cómo entrar" (staff), "Cómo tomar asistencia" (leaders), and a sample WhatsApp message with the link.

## 4. Open questions

1. **Domain** for the app and the attendance links (`grupos.app` in the design is a placeholder). A short `.cl` domain is easy to type and share on WhatsApp.
2. **Reportes** (admin nav): what should it show? Until decided, the tab is hidden in v1. Ideas: attendance per group over time, people missing across the church, growth.
3. **One group per person** (doc 03 §4.6): someone in two groups would be two separate entries. Confirm, or allow several groups per person.
4. **Percent format:** "81%" (as on the canvas) or "81 %"?

## 5. Not in v1 (decided or deferred)

| Item | Status |
|---|---|
| Staff in several churches, church switcher, operator console, church sign-up, billing | Out: one church per staff member; v1 church from a seed |
| Login by phone (SMS / WhatsApp codes) | Deferred: email only |
| Reminders to leaders (push, email, WhatsApp) | Out of v1 (review 15 dic) |
| Several family members remembered on one phone | Out: one person per group per phone |
| "Visitas por confirmar" step | Out: visitors added as Visita directly |
| Group numbers, Líder principal / Colíder | Out (review 15 dic) |
| Historial as a separate section | Merged into Juntas |
| Reportes | Pending definition (§4.2) |
| Privacy compliance beyond deleting a person | Not needed: local app in Chile |
| Leader of several groups | Out: one group per leader |
| Native app | Not needed: PWA |

## 6. Decision log

All stack decisions are in doc 01 §7. Product decisions are in the "What changed" table at the top of docs 02–05.
