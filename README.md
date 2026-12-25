# Grupos de Conexión (small-groups)

A web app and PWA for a church's home groups: admins set up groups and leaders, leaders schedule meetings and take attendance, and participants mark themselves through a link or QR, with no account.

- **Specs:** [`docs/spec/`](docs/spec/README.md). Start with the README there.
- **Backlog:** [`planning/BACKLOG.md`](planning/BACKLOG.md): milestones M0–M6, 104 tasks, story points (1 point = 1 hour). The source is `planning/backlog.json`; tickets are tracked in the GitHub Project.
- **Design:** the Claude Design canvas linked from the specs.

Stack: SvelteKit 3 + TypeScript, PostgreSQL + Drizzle, Better Auth (email + code), Resend, Hetzner + Coolify. See [doc 01](docs/spec/01-architecture-and-stack.md).

## Local setup

Requirements: **Node 24 LTS** (see `.nvmrc`; `nvm use` picks it up) and npm.

```sh
npm install        # also runs `svelte-kit sync`
npm run dev        # http://localhost:5173
```

## Scripts

| Script            | What it does                                                              |
| ----------------- | ------------------------------------------------------------------------- |
| `npm run dev`     | Dev server with hot reload                                                |
| `npm run build`   | Production build into `build/` (adapter-node)                             |
| `npm start`       | Run the production build (`node build`, port 3000; set `PORT` / `ORIGIN`) |
| `npm run preview` | Preview the production build with Vite                                    |
| `npm run check`   | Typecheck with `svelte-check` (TypeScript strict)                         |
| `npm run lint`    | Prettier check + ESLint                                                   |
| `npm run format`  | Format everything with Prettier                                           |

Before pushing, run `npm run format && npm run lint && npm run check`.

## Docker

`docker-compose.yml` runs PostgreSQL 18 (and the app, hot-reloading via `npm run dev`) for local development. It does not build the production image (see `docs/spec/01-architecture-and-stack.md` §5 and §6 for that).

```sh
cp .env.example .env   # fill in real values; .env is gitignored
docker compose up      # Postgres on localhost:5432, app on localhost:5173
```

Postgres data persists in the `db-data` named volume; uploaded group photos persist in the `uploads` volume, mounted at `/data/uploads` (matching `UPLOADS_DIR`). To run only Postgres and keep using `npm run dev` on the host, use `docker compose up db`.

## Project notes

- SvelteKit 3: the SvelteKit config (adapter, compiler options) lives in `vite.config.ts`; there is no `svelte.config.js`.
- Import from `src/lib` with `#lib/...` (package.json subpath imports). Kit 3 removed `$lib`.
- UI strings are Spanish (Chile); the page `lang` is `es-CL`.
