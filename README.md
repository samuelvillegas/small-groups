# Grupos de Conexión (small-groups)

A web app and PWA for a church's home groups: admins set up groups and leaders, leaders schedule meetings and take attendance, and participants mark themselves through a link or QR, with no account.

- **Specs:** [`docs/spec/`](docs/spec/README.md). Start with the README there.
- **Backlog:** [`planning/BACKLOG.md`](planning/BACKLOG.md): milestones M0–M6, 104 tasks, story points (1 point = 1 hour). The source is `planning/backlog.json`; tickets are tracked in the GitHub Project.
- **Design:** the Claude Design canvas linked from the specs.

Stack: SvelteKit 2 + TypeScript, PostgreSQL + Drizzle, Better Auth (email + code), Resend, Hetzner + Coolify. See [doc 01](docs/spec/01-architecture-and-stack.md).
