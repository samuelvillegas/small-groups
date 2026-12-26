// Doc 07 §2. findMembership() runs before app.church_id is set, so a plain
// join across church_membership/church would be blocked by RLS (doc 03 §7,
// drizzle/0001_row_level_security.sql): nothing is visible yet. It's backed
// instead by the SECURITY DEFINER function membership_for_user(), which runs
// as the owning role regardless of the caller's RLS context and is narrowly
// scoped to just that one user's own active memberships.
import { and, eq, sql } from 'drizzle-orm';
import { db } from './db';
import { church } from './db/schema';

type MembershipRow = { church_id: string; slug: string; is_admin: boolean };

export async function findMembership(userId: string, slug: string) {
	return resolveMembership(userId, (row) => row.slug === slug);
}

// M0-21 (doc 07 §2, homeFor()): a staff member belongs to exactly one church
// (doc 03 §0), so this is findMembership() without a slug to filter by — used
// right after login, before the destination church is known.
export async function findMembershipForUser(userId: string) {
	return resolveMembership(userId, () => true);
}

async function resolveMembership(userId: string, pick: (row: MembershipRow) => boolean) {
	const { rows } = await db.execute<MembershipRow>(
		sql`select * from membership_for_user(${userId})`
	);
	const row = rows.find(pick);
	if (!row) return null;

	// membership_for_user() only checks church_membership.status, not
	// church.status (doc 03 §7's function predates that check; the doc 07
	// reference findMembership, written as a plain join, checked both). A
	// staff member at a suspended church must not still resolve a
	// membership, so confirm the church itself is active with one more
	// lookup — inside withTenant so RLS allows it to see this one church.
	const [churchRow] = await withTenant(row.church_id, (tx) =>
		tx
			.select({ id: church.id, slug: church.slug, name: church.name, timezone: church.timezone })
			.from(church)
			.where(and(eq(church.id, row.church_id), eq(church.status, 'active')))
			.limit(1)
	);
	if (!churchRow) return null;

	return { church: churchRow, isAdmin: row.is_admin };
}

/** Every tenant query runs inside this: Postgres RLS then only sees this church's rows. */
export function withTenant<T>(churchId: string, fn: (tx: typeof db) => Promise<T>) {
	return db.transaction(async (tx) => {
		await tx.execute(sql`select set_config('app.church_id', ${churchId}, true)`); // true = local to this transaction
		return fn(tx as unknown as typeof db);
	});
}
