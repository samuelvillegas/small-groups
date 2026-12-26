import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { env } from '$env/dynamic/private';
import * as schema from './schema';

// The running app connects as `app_user`, the non-owner role RLS policies
// apply to (drizzle/0001_row_level_security.sql). DATABASE_URL stays the
// owning role: it's used by migrations and the standalone seed scripts
// (drizzle.config.ts, scripts/seed.ts, scripts/seed-demo.ts), which must
// see every row regardless of app.church_id. Keeping the two apart is what
// makes RLS actually enforced for the app, instead of bypassed by running
// as the table owner.
//
// `env.APP_DATABASE_URL` falls back to `process.env` because, with the
// current @sveltejs/kit (3.7.0) + @sveltejs/adapter-node (6.0.8) pair,
// `$env/dynamic/private` is never actually populated at runtime: this
// module is imported eagerly by hooks.server.ts (loaded for every request,
// so it's part of the server's initial module graph), and `set_env()` only
// runs after that graph has already finished evaluating — adapter-node
// 6.0.8 doesn't call the newer `builder.createInstrumentationInitializer()`
// hook Kit 3.x needs to wire real `process.env` values in before that
// point (no adapter-node release does; 6.0.8 is current latest). Without
// this fallback the pool silently connects with an empty connection
// string — found by M0-27's login E2E test, but it affects every real
// deployment too. Remove this once the two packages are compatible again.
export const pool = new Pool({
	connectionString: env.APP_DATABASE_URL ?? process.env.APP_DATABASE_URL
});
export const db = drizzle(pool, { schema });
