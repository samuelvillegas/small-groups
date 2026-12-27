// M0-26: proves church isolation actually holds — not just that the app happens to
// filter by church, but that Postgres row-level security (drizzle/0001_row_level_security.sql)
// is the backstop, so even a buggy or malicious query scoped to church A cannot see or
// change church B's rows. Runs against a real Postgres instance (see
// tests/integration/helpers/owner-db.ts); there is no meaningful way to test RLS against
// a mock. In CI (.github/workflows/ci.yml) this runs after `npm run db:migrate`, against
// the `postgres:18` service, exactly like the app's own `app_user` connection would.
//
// Doc 03 (data model) §2: "an isolation suite seeds two churches and asserts that every
// endpoint, as a member of A, returns nothing from B." No church-scoped endpoint exists
// yet at M0 (routes are still just login/healthz) — `runAsChurch()` (= the app's own
// `withTenant()`) is the reusable helper future endpoint tests should call; this suite
// exercises it directly against every RLS-protected table and the two SECURITY DEFINER
// lookup functions, which together are the whole of today's isolation boundary.
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../src/lib/server/db';
import {
	attendance,
	auditLog,
	church,
	churchMembership,
	group,
	groupLeader,
	meeting,
	person
} from '../../src/lib/server/db/schema';
import { findMembership } from '../../src/lib/server/tenant';
import { cleanupChurch, seedChurch, type ChurchFixture } from './helpers/fixtures';
import { ownerDb } from './helpers/owner-db';
import { runAsChurch } from './helpers/run-as-church';

/** The Postgres error text, from under drizzle-orm's "Failed query: ..." wrapper. */
function pgMessage(error: unknown): string {
	const cause = error instanceof Error ? (error.cause ?? error) : error;
	return cause instanceof Error ? cause.message : String(cause);
}

// Definite assignment: all three are always set in beforeAll(), before any test runs.
let churchA: ChurchFixture;
let churchB: ChurchFixture;
let suspendedChurch: ChurchFixture;

beforeAll(async () => {
	[churchA, churchB, suspendedChurch] = await Promise.all([
		seedChurch({ slugPrefix: 'a' }),
		seedChurch({ slugPrefix: 'b' }),
		seedChurch({ slugPrefix: 'suspended', status: 'suspended' })
	]);
});

afterAll(async () => {
	await Promise.all(
		[churchA, churchB, suspendedChurch].map((fixture) => cleanupChurch(fixture.church.id))
	);
});

describe('reading as church A never returns church B rows', () => {
	it('church', async () => {
		const rows = await runAsChurch(churchA.church.id, (tx) =>
			tx
				.select()
				.from(church)
				.where(sql`true`)
		);
		const ids = rows.map((r) => r.id);
		expect(ids).toContain(churchA.church.id);
		expect(ids).not.toContain(churchB.church.id);
	});

	it('church_membership', async () => {
		const rows = await runAsChurch(churchA.church.id, (tx) => tx.select().from(churchMembership));
		expect(rows.every((r) => r.churchId === churchA.church.id)).toBe(true);
		expect(rows.some((r) => r.id === churchB.membership.id)).toBe(false);
	});

	it('group', async () => {
		const rows = await runAsChurch(churchA.church.id, (tx) => tx.select().from(group));
		expect(rows.every((r) => r.churchId === churchA.church.id)).toBe(true);
		expect(rows.some((r) => r.id === churchB.group.id)).toBe(false);
	});

	it('group_leader', async () => {
		const rows = await runAsChurch(churchA.church.id, (tx) => tx.select().from(groupLeader));
		expect(rows.every((r) => r.churchId === churchA.church.id)).toBe(true);
		expect(rows.some((r) => r.id === churchB.groupLeader.id)).toBe(false);
	});

	it('person', async () => {
		const rows = await runAsChurch(churchA.church.id, (tx) => tx.select().from(person));
		expect(rows.every((r) => r.churchId === churchA.church.id)).toBe(true);
		expect(rows.some((r) => r.id === churchB.person.id)).toBe(false);
	});

	it('meeting', async () => {
		const rows = await runAsChurch(churchA.church.id, (tx) => tx.select().from(meeting));
		expect(rows.every((r) => r.churchId === churchA.church.id)).toBe(true);
		expect(rows.some((r) => r.id === churchB.meeting.id)).toBe(false);
	});

	it('attendance', async () => {
		const rows = await runAsChurch(churchA.church.id, (tx) => tx.select().from(attendance));
		expect(rows.every((r) => r.churchId === churchA.church.id)).toBe(true);
		expect(rows.some((r) => r.id === churchB.attendance.id)).toBe(false);
	});

	it('audit_log', async () => {
		const rows = await runAsChurch(churchA.church.id, (tx) => tx.select().from(auditLog));
		expect(rows.every((r) => r.churchId === churchA.church.id)).toBe(true);
		expect(rows.some((r) => r.id === churchB.auditLog.id)).toBe(false);
	});
});

describe('writing as church A into church B is rejected, not silently redirected', () => {
	it('insert a person with another church\u2019s id is rejected by the RLS policy', async () => {
		await expect(
			runAsChurch(churchA.church.id, (tx) =>
				tx.insert(person).values({
					churchId: churchB.church.id, // scoped as A, but the row claims to belong to B
					groupId: churchB.group.id,
					fullName: 'Sneaky insert',
					role: 'participante',
					joinedAt: new Date().toISOString().slice(0, 10)
				})
			)
		).rejects.toSatisfy((error: unknown) => /row-level security|violates/i.test(pgMessage(error)));
	});

	it('insert a meeting with another church\u2019s id is rejected by the RLS policy', async () => {
		const now = new Date();
		await expect(
			runAsChurch(churchA.church.id, (tx) =>
				tx.insert(meeting).values({
					churchId: churchB.church.id,
					groupId: churchB.group.id,
					kind: 'semanal',
					localDate: now.toISOString().slice(0, 10),
					startsAt: now,
					linkWindow: 'hasta_23',
					linkClosesAt: now
				})
			)
		).rejects.toSatisfy((error: unknown) => /row-level security|violates/i.test(pgMessage(error)));
	});
});

describe('updating as church A can never touch church B rows', () => {
	it('an update scoped to church A affects zero rows of a church B person', async () => {
		const result = await runAsChurch(churchA.church.id, (tx) =>
			tx
				.update(person)
				.set({ fullName: 'Renamed by church A' })
				.where(sql`${person.id} = ${churchB.person.id}`)
		);
		expect(result.rowCount).toBe(0);

		// Confirm it's untouched — not an error swallowed on a write that still landed.
		const rowsB = await runAsChurch(churchB.church.id, (tx) =>
			tx
				.select()
				.from(person)
				.where(sql`${person.id} = ${churchB.person.id}`)
		);
		expect(rowsB).toHaveLength(1);
		expect(rowsB[0]?.fullName).toBe(churchB.person.fullName);
	});
});

describe('no tenant context set: fail closed, not open', () => {
	it('querying without withTenant() never returns a row — it errors instead of silently exposing everything', async () => {
		// `app.church_id` is unset outside of withTenant(), so the policy's
		// `current_setting('app.church_id', true)::uuid` cast fails rather than
		// comparing against some wildcard — there is no code path that can return
		// rows here, only one that returns none or raises.
		await expect(
			db
				.select()
				.from(person)
				.where(sql`${person.id} in (${churchA.person.id}, ${churchB.person.id})`)
		).rejects.toThrow();
	});
});

describe('membership_for_user() / findMembership()', () => {
	it('an active membership at an active church resolves', async () => {
		const result = await findMembership(churchA.staffUserId, churchA.church.slug);
		expect(result).not.toBeNull();
		expect(result?.church.id).toBe(churchA.church.id);
		expect(result?.isAdmin).toBe(false);
	});

	it('an active membership at a suspended church does not resolve (church.status gap, #14)', async () => {
		const result = await findMembership(suspendedChurch.staffUserId, suspendedChurch.church.slug);
		expect(result).toBeNull();
	});

	it('a removed membership does not resolve', async () => {
		// Flipping another church's membership row is fixture setup, not something
		// under test — done through the owning-role connection, same as seedChurch().
		await ownerDb
			.update(churchMembership)
			.set({ status: 'removed' })
			.where(sql`${churchMembership.id} = ${churchA.membership.id}`);
		try {
			const result = await findMembership(churchA.staffUserId, churchA.church.slug);
			expect(result).toBeNull();
		} finally {
			await ownerDb
				.update(churchMembership)
				.set({ status: 'active' })
				.where(sql`${churchMembership.id} = ${churchA.membership.id}`);
		}
	});

	it('an unknown user does not resolve', async () => {
		const result = await findMembership('no-such-user', churchA.church.slug);
		expect(result).toBeNull();
	});

	it('the right slug for the wrong church does not resolve', async () => {
		const result = await findMembership(churchA.staffUserId, churchB.church.slug);
		expect(result).toBeNull();
	});
});

describe('meeting_church()', () => {
	it('resolves the owning church for a real meeting, regardless of tenant context', async () => {
		const { rows } = await db.execute<{ meeting_church: string }>(
			sql`select meeting_church(${churchA.meeting.id}) as meeting_church`
		);
		expect(rows[0]?.meeting_church).toBe(churchA.church.id);
	});

	it('resolves to null for an unknown meeting', async () => {
		const { rows } = await db.execute<{ meeting_church: string | null }>(
			sql`select meeting_church(${'00000000-0000-0000-0000-000000000000'}) as meeting_church`
		);
		expect(rows[0]?.meeting_church).toBeNull();
	});
});
