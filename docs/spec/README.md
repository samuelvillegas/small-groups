# Grupos de Conexión — Development Spec (v0.3, docs 01–05 reviewed)

Source design: Claude Design canvas "App Grupos de Conexión": https://claude.ai/artifact/Uui8TJBF3cDyPf9uDQZsUC (mobile + desktop boards and the "Cómo funciona" process board). Where the canvas and the spec disagree, the spec wins.
UI language: **Spanish (Chile, es-CL)**. Spec language: English, with UI strings quoted in Spanish exactly as designed.

| # | Doc | What's in it |
|---|-----|--------------|
| 01 | [Architecture & stack](01-architecture-and-stack.md) | **DECIDED.** Stack, hosting (Hetzner + Coolify), auth, email, scheduler, routes, CI/CD, decision log |
| 02 | [Product spec](02-product-spec.md) | **REVIEWED.** Roles, permissions, every screen, flows |
| 03 | [Data model](03-data-model.md) | **REVIEWED.** Tables, constraints, RLS, seed, files on disk |
| 04 | [Business rules & API](04-business-rules-and-api.md) | **REVIEWED.** Meetings, per-tap attendance, link, "Recordarme", stats, endpoints |
| 05 | [Design system](05-design-system.md) | Tokens with measured contrast, type scale, Tailwind theme, components, es-CL formats |
| 06 | [Roadmap & open questions](06-roadmap-and-open-questions.md) | Milestones M0–M6 with story points, tracking, design status, launch checklist, open questions, not-in-v1 list |
| 07 | [Auth & link code](07-auth-and-link-code.md) | Reference code: Better Auth email + code (staff only), adding staff, tenant guard, permissions, signed attendance link, "Recordarme" cookie |

## One-paragraph summary

A church runs weekly home groups ("grupos de conexión"). **Admins** create groups and assign 1–2 **Líderes**. Leaders schedule meetings, manage their group's people, take attendance tap by tap, and share a per-meeting **attendance link** (open for the time the leader chose when scheduling, names only) so participants mark themselves present. **Only staff log in** (email + 6-digit code); participants never have an account. Leaders can make a member **Asistente** (a helper who takes attendance and registers people). The app tracks who hasn't come in a while ("Te extrañamos") so leaders can follow up. The system isolates churches from each other; **v1 serves one church in Chile**, created by a seed. One responsive web app: phone layouts are installed as a **PWA**, desktop layouts use a sidebar, with the same features on both.

## Status legend used in these docs

- **[DESIGNED]** exists on the canvas, implement as drawn.
- **[INFERRED]** not drawn but required by a drawn flow; we specified a reasonable default.
- **[DECIDE]** open question, see doc 06.
