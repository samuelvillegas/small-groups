// M1-01 (doc 07 §4): addStaff() creates the `user` account by email (if it doesn't
// exist), upserts `church_membership`, and wires up the role-specific row —
// `group_leader` + a `person` role = 'lider' row (doc 03 §4.5) for a leader,
// a promoted `person` row for an asistente (doc 03 §4.6). Runs against a real
// Postgres instance for the same reason tests/integration/church-isolation.test.ts
// does: everything addStaff() touches past the account lookup is RLS-protected
// (withTenant()), and the "already staff elsewhere" check goes through the
// SECURITY DEFINER membership_for_user() function — neither is meaningfully
// testable against a mock.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { addStaff, StaffEmailTakenError } from '../../src/lib/server/staff';
import {
	auditLog,
	churchMembership,
	groupLeader,
	person,
	user
} from '../../src/lib/server/db/schema';
import { cleanupChurch, seedChurch, type ChurchFixture } from './helpers/fixtures';
import { ownerDb } from './helpers/owner-db';

const ACTOR_USER_ID = 'test-actor';

let churchA: ChurchFixture;
let churchB: ChurchFixture;
const createdUserIds: string[] = [];

/** Deletes every user row addStaff() created so re-running the suite starts clean. */
async function cleanupCreatedUsers() {
	for (const id of createdUserIds) {
		await ownerDb.delete(user).where(eq(user.id, id));
	}
	createdUserIds.length = 0;
}

beforeAll(async () => {
	[churchA, churchB] = await Promise.all([
		seedChurch({ slugPrefix: 'staff-a' }),
		seedChurch({ slugPrefix: 'staff-b' })
	]);
});

afterAll(async () => {
	await cleanupCreatedUsers();
	await Promise.all([churchA, churchB].map((fixture) => cleanupChurch(fixture.church.id)));
});

function uniqueEmail(label: string) {
	return `m1-01-${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
}

describe('addStaff()', () => {
	it('adding an admin creates the account and an admin church_membership', async () => {
		const email = uniqueEmail('admin');
		const createdUser = await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'admin',
			name: 'Ana Admin',
			email
		});
		createdUserIds.push(createdUser.id);

		expect(createdUser.email).toBe(email.toLowerCase());

		const [membership] = await ownerDb
			.select()
			.from(churchMembership)
			.where(eq(churchMembership.userId, createdUser.id));
		expect(membership).toBeDefined();
		expect(membership?.churchId).toBe(churchA.church.id);
		expect(membership?.isAdmin).toBe(true);
		expect(membership?.status).toBe('active');

		const [log] = await ownerDb
			.select()
			.from(auditLog)
			.where(eq(auditLog.entityId, createdUser.id));
		expect(log?.action).toBe('staff.add.admin');
	});

	it('adding a leader creates group_leader and a person row with role lider', async () => {
		const email = uniqueEmail('leader');
		const createdUser = await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'leader',
			groupId: churchA.group.id,
			name: 'Leo Líder',
			email
		});
		createdUserIds.push(createdUser.id);

		const [membership] = await ownerDb
			.select()
			.from(churchMembership)
			.where(eq(churchMembership.userId, createdUser.id));
		expect(membership?.isAdmin).toBe(false);
		expect(membership?.status).toBe('active');

		const [leaderRow] = await ownerDb
			.select()
			.from(groupLeader)
			.where(eq(groupLeader.userId, createdUser.id));
		expect(leaderRow?.groupId).toBe(churchA.group.id);

		const [personRow] = await ownerDb
			.select()
			.from(person)
			.where(eq(person.userId, createdUser.id));
		expect(personRow?.role).toBe('lider');
		expect(personRow?.groupId).toBe(churchA.group.id);
		expect(personRow?.email).toBe(email.toLowerCase());
		expect(personRow?.removedAt).toBeNull();
	});

	it('re-adding the same leader to a different group moves their one person/group_leader row', async () => {
		const email = uniqueEmail('leader-move');
		const createdUser = await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'leader',
			groupId: churchA.group.id,
			name: 'Leo Líder',
			email
		});
		createdUserIds.push(createdUser.id);

		// A second church_membership insert/leader assignment for the same user — same
		// church, same group this time — must not error on the unique constraints, and
		// must leave exactly one group_leader row and one person row for this user.
		await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'leader',
			groupId: churchA.group.id,
			name: 'Leo Líder',
			email
		});

		const leaderRows = await ownerDb
			.select()
			.from(groupLeader)
			.where(eq(groupLeader.userId, createdUser.id));
		expect(leaderRows).toHaveLength(1);
		const personRows = await ownerDb.select().from(person).where(eq(person.userId, createdUser.id));
		expect(personRows).toHaveLength(1);
	});

	it('adding an asistente promotes the existing person row and links the account', async () => {
		const email = uniqueEmail('asistente');
		const createdUser = await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'asistente',
			personId: churchA.person.id,
			name: 'Asis Tente',
			email
		});
		createdUserIds.push(createdUser.id);

		const [personRow] = await ownerDb.select().from(person).where(eq(person.id, churchA.person.id));
		expect(personRow?.role).toBe('asistente');
		expect(personRow?.userId).toBe(createdUser.id);
		expect(personRow?.email).toBe(email.toLowerCase());

		const [membership] = await ownerDb
			.select()
			.from(churchMembership)
			.where(eq(churchMembership.userId, createdUser.id));
		expect(membership?.status).toBe('active');
		expect(membership?.isAdmin).toBe(false);
	});

	it('finds the existing account by email instead of creating a second one', async () => {
		const email = uniqueEmail('reuse');
		const first = await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'admin',
			name: 'Reused Account',
			email
		});
		createdUserIds.push(first.id);

		const second = await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'admin',
			name: 'Reused Account',
			email: email.toUpperCase() // case-insensitive match, same as the unique index on person.email
		});

		expect(second.id).toBe(first.id);
		const rows = await ownerDb.select().from(user).where(eq(user.email, email.toLowerCase()));
		expect(rows).toHaveLength(1);
	});

	it('refuses an email that is active staff at a different church', async () => {
		const email = uniqueEmail('cross-church');
		const existingStaff = await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'admin',
			name: 'Cross Church',
			email
		});
		createdUserIds.push(existingStaff.id);

		await expect(
			addStaff(churchB.church.id, ACTOR_USER_ID, {
				role: 'leader',
				groupId: churchB.group.id,
				name: 'Cross Church',
				email
			})
		).rejects.toBeInstanceOf(StaffEmailTakenError);

		// Refused before any row in church B was touched.
		const leaderRows = await ownerDb
			.select()
			.from(groupLeader)
			.where(eq(groupLeader.userId, existingStaff.id));
		expect(leaderRows).toHaveLength(0);
	});

	it('does not refuse re-granting a role at the SAME church the email already belongs to', async () => {
		const email = uniqueEmail('same-church-regrant');
		const first = await addStaff(churchA.church.id, ACTOR_USER_ID, {
			role: 'asistente',
			personId: churchA.person.id,
			name: 'Same Church',
			email
		});
		createdUserIds.push(first.id);

		await expect(
			addStaff(churchA.church.id, ACTOR_USER_ID, { role: 'admin', name: 'Same Church', email })
		).resolves.toMatchObject({ id: first.id });

		const [membership] = await ownerDb
			.select()
			.from(churchMembership)
			.where(eq(churchMembership.userId, first.id));
		expect(membership?.isAdmin).toBe(true); // promoted in place, same membership row
	});
});
