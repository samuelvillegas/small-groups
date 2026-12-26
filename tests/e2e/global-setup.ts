// M0-27: Playwright globalSetup, run once before the E2E suite. A real
// sign-in needs a real registered user — Better Auth's emailOTP plugin only
// sends a code to an email that already has a `user` row (disableSignUp,
// auth.ts) — so this seeds one dedicated church + admin, the same
// idempotent find-or-create pattern as scripts/seed.ts, using DATABASE_URL
// (the owning role) exactly like that script.
//
// Not a SvelteKit module (same reason as scripts/seed.ts: no
// `$env/dynamic/private` outside a request), so it opens its own `pg` pool.
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { church, churchMembership, user } from '../../src/lib/server/db/schema.js';
import { E2E_ADMIN_EMAIL, E2E_CHURCH_SLUG } from './mock-resend.js';

export default async function globalSetup(): Promise<void> {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		throw new Error(
			'Missing DATABASE_URL: the login E2E test needs a real Postgres to seed its admin into.'
		);
	}

	const pool = new Pool({ connectionString: databaseUrl });
	const db = drizzle(pool);

	try {
		let [churchRow] = await db
			.select()
			.from(church)
			.where(eq(church.slug, E2E_CHURCH_SLUG))
			.limit(1);
		if (!churchRow) {
			[churchRow] = await db
				.insert(church)
				.values({
					name: 'Iglesia E2E',
					slug: E2E_CHURCH_SLUG,
					timezone: 'America/Santiago',
					defaultCountryCode: '+56'
				})
				.returning();
		}
		if (!churchRow) throw new Error('Failed to create the E2E church.');

		let [userRow] = await db.select().from(user).where(eq(user.email, E2E_ADMIN_EMAIL)).limit(1);
		if (!userRow) {
			[userRow] = await db
				.insert(user)
				.values({
					id: randomUUID(),
					email: E2E_ADMIN_EMAIL,
					emailVerified: true,
					name: 'Admin E2E'
				})
				.returning();
		}
		if (!userRow) throw new Error('Failed to create the E2E admin user.');

		const [existingMembership] = await db
			.select()
			.from(churchMembership)
			.where(eq(churchMembership.userId, userRow.id))
			.limit(1);
		if (!existingMembership) {
			await db
				.insert(churchMembership)
				.values({ churchId: churchRow.id, userId: userRow.id, isAdmin: true });
		}
	} finally {
		await pool.end();
	}
}
