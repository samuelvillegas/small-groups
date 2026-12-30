// Declares every private, runtime (non-static) environment variable the app reads
// via `$env/dynamic/private` (src/lib/server/db/index.ts, src/lib/server/auth.ts,
// src/lib/server/uploads.ts).
//
// In this @sveltejs/kit version, `$env/dynamic/private` (and its replacement,
// `$app/env/private`) only exposes variables declared here — an undeclared name
// silently resolves to `undefined` instead of falling through to `process.env`.
// Without this file, `db.pool` connects with `connectionString: undefined` and
// falls back to node-postgres's own defaults (PGHOST/PGUSER/...), which in CI and
// in a real isolation test run is NOT the `app_user` role RLS applies to — so RLS
// isolation looked enforced by accident, not by the app's own connection. Adding
// this file is the actual fix: it's what lets `withTenant()`/`db` connect as
// `app_user` at all when exercised outside of `vite dev`/`vite build` (e.g. from
// this test harness, via plain `vitest run`).
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	APP_DATABASE_URL: {
		description:
			'Postgres connection as app_user, the non-owner role RLS policies apply to (drizzle/0001_row_level_security.sql).'
	},
	BETTER_AUTH_SECRET: {
		description: 'Session signing secret for Better Auth.'
	},
	ORIGIN: {
		description: 'Public URL; required by SvelteKit and Better Auth.'
	},
	RESEND_API_KEY: {
		description: 'Resend API key used to send staff login codes.'
	},
	UPLOADS_DIR: {
		description: 'Persistent volume for group photos and the church logo (doc 01 §5, doc 03 §6).'
	}
});
