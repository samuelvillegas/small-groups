// Test-only Postgres connection as the OWNING role (DATABASE_URL), used only to seed
// and clean up fixture rows directly, bypassing row-level security entirely.
//
// A proper isolation test must create its church A / church B fixtures through a
// connection that can see and write every row regardless of RLS, then exercise the
// APP's own connection (app_user, withTenant()) to prove the boundary. This file is
// only ever the former: it never asserts anything about isolation itself.
//
// This isn't a SvelteKit module (same as scripts/seed.ts and drizzle.config.ts), so it
// can't use `$env/dynamic/private` either, and reads `process.env` directly.
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../../../src/lib/server/db/schema';

const REQUIRED_ENV_VARS = ['DATABASE_URL', 'APP_DATABASE_URL'];

for (const name of REQUIRED_ENV_VARS) {
	if (!process.env[name]) {
		throw new Error(
			`${name} must be set to run the church-isolation suite against a real Postgres instance ` +
				`with drizzle/0001_row_level_security.sql already migrated (npm run db:migrate).`
		);
	}
}

export const ownerPool = new Pool({ connectionString: process.env.DATABASE_URL });
export const ownerDb = drizzle(ownerPool, { schema });
