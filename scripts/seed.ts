// M0-15 (doc 03 §5, doc 01 CI/CD section): creates the first church and its first
// admin from SEED_* environment variables. Idempotent: does nothing if the church
// (by slug) already exists.
//
// Standalone script run via `npm run seed` (tsx), not a SvelteKit module, so it
// can't use `$env/dynamic/private` and opens its own DB connection from
// `process.env` instead (same pattern as drizzle.config.ts).
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { church, churchMembership, user } from '../src/lib/server/db/schema.js';

const REQUIRED_ENV_VARS = [
	'DATABASE_URL',
	'SEED_CHURCH_NAME',
	'SEED_CHURCH_SLUG',
	'SEED_CHURCH_TIMEZONE',
	'SEED_CHURCH_COUNTRY_CODE',
	'SEED_ADMIN_NAME',
	'SEED_ADMIN_EMAIL'
] as const;

function readEnv() {
	const missing = REQUIRED_ENV_VARS.filter((name) => !process.env[name]);
	if (missing.length > 0) {
		throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
	}
	return {
		databaseUrl: process.env.DATABASE_URL!,
		churchName: process.env.SEED_CHURCH_NAME!,
		churchSlug: process.env.SEED_CHURCH_SLUG!,
		churchTimezone: process.env.SEED_CHURCH_TIMEZONE!,
		churchCountryCode: process.env.SEED_CHURCH_COUNTRY_CODE!,
		adminName: process.env.SEED_ADMIN_NAME!,
		adminEmail: process.env.SEED_ADMIN_EMAIL!
	};
}

type Db = ReturnType<typeof drizzle>;
type Env = ReturnType<typeof readEnv>;

async function findOrCreateChurch(db: Db, env: Env) {
	const [existing] = await db.select().from(church).where(eq(church.slug, env.churchSlug)).limit(1);
	if (existing) {
		console.log(`Church "${existing.slug}" already exists, skipping.`);
		return existing;
	}

	const [created] = await db
		.insert(church)
		.values({
			name: env.churchName,
			slug: env.churchSlug,
			timezone: env.churchTimezone,
			defaultCountryCode: env.churchCountryCode
		})
		.returning();
	if (!created) throw new Error('Failed to create church.');
	console.log(`Created church "${created.name}" (${created.slug}).`);
	return created;
}

async function findOrCreateAdminUser(db: Db, env: Env) {
	const [existing] = await db.select().from(user).where(eq(user.email, env.adminEmail)).limit(1);
	if (existing) {
		console.log(`User "${existing.email}" already exists, skipping.`);
		return existing;
	}

	// Better Auth's own sign-up flow isn't wired up yet (OTP login is #17/#19/#20), so the
	// first admin's `user` row is inserted directly via Drizzle. `id` is generated the same
	// way any other text primary key in this app would be: a random UUID. Better Auth
	// accepts any string id on rows it didn't create itself.
	const [created] = await db
		.insert(user)
		.values({
			id: randomUUID(),
			email: env.adminEmail,
			emailVerified: true,
			name: env.adminName
		})
		.returning();
	if (!created) throw new Error('Failed to create admin user.');
	console.log(`Created admin user "${created.email}".`);
	return created;
}

async function ensureAdminMembership(
	db: Db,
	churchRow: { id: string; slug: string },
	userRow: { id: string; email: string }
) {
	const [existing] = await db
		.select()
		.from(churchMembership)
		.where(eq(churchMembership.userId, userRow.id))
		.limit(1);
	if (existing) {
		console.log(`Membership for "${userRow.email}" already exists, skipping.`);
		return;
	}

	await db.insert(churchMembership).values({
		churchId: churchRow.id,
		userId: userRow.id,
		isAdmin: true
	});
	console.log(`Added "${userRow.email}" as admin of "${churchRow.slug}".`);
}

async function main() {
	const env = readEnv();
	const pool = new Pool({ connectionString: env.databaseUrl });
	const db = drizzle(pool);

	try {
		const churchRow = await findOrCreateChurch(db, env);
		const userRow = await findOrCreateAdminUser(db, env);
		await ensureAdminMembership(db, churchRow, userRow);
	} finally {
		await pool.end();
	}
}

main().catch((err) => {
	console.error(err);
	process.exitCode = 1;
});
