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
export const pool = new Pool({ connectionString: env.APP_DATABASE_URL });
export const db = drizzle(pool, { schema });
