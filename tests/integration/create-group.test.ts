// M1-05 (doc 02 §3.2, doc 07 §4): Admin · Nuevo grupo. `createGroup()` inserts
// the group (inside `withTenant()`) and then assigns each leader through
// `addStaff()` (M1-01, #131) — reused rather than reimplemented. Run against a
// real Postgres instance for the same reason tests/integration/add-staff.test.ts
// does: `group_leader`'s FK to `group`, the lider `person` row and
// `church_membership` are all RLS-protected (withTenant()), and `group.manage`'s
// `assertCan()` gate is only meaningful under real RLS.
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createGroup, listLeaderCandidates } from '../../src/lib/server/groups';
import { addStaff } from '../../src/lib/server/staff';
import {
	auditLog,
	church,
	churchMembership,
	group,
	groupLeader,
	person,
	user
} from '../../src/lib/server/db/schema';
import { ownerDb } from './helpers/owner-db';
import { runAsChurch } from './helpers/run-as-church';

function locals(membership: { isAdmin: boolean } | null, userId = 'm1-05-admin') {
	return {
		user: membership ? { id: userId } : null,
		session: null,
		church: null,
		membership
	} as unknown as App.Locals;
}

function uniqueEmail(label: string) {
	return `m1-05-${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
}

describe('createGroup() (M1-05)', () => {
	const suffix = randomUUID().slice(0, 8);
	let churchId: string;
	let adminUserId: string;
	const createdGroupIds: string[] = [];
	const createdUserIds: string[] = [];

	beforeAll(async () => {
		const [churchRow] = await ownerDb
			.insert(church)
			.values({ name: `M1-05 test church ${suffix}`, slug: `m1-05-${suffix}` })
			.returning();
		if (!churchRow) throw new Error('church insert failed');
		churchId = churchRow.id;

		adminUserId = `m1-05-admin-${suffix}`;
		await ownerDb.insert(user).values({
			id: adminUserId,
			name: 'Admin de Prueba',
			email: `${adminUserId}@correo.cl`
		});
		await ownerDb
			.insert(churchMembership)
			.values({ churchId, userId: adminUserId, isAdmin: true, status: 'active' });
	});

	afterAll(async () => {
		await ownerDb.delete(auditLog).where(eq(auditLog.churchId, churchId));
		await ownerDb.delete(groupLeader).where(eq(groupLeader.churchId, churchId));
		await ownerDb.delete(person).where(eq(person.churchId, churchId));
		await ownerDb.delete(group).where(eq(group.churchId, churchId));
		await ownerDb.delete(churchMembership).where(eq(churchMembership.churchId, churchId));
		for (const id of createdUserIds) {
			await ownerDb.delete(user).where(eq(user.id, id));
		}
		await ownerDb.delete(user).where(eq(user.id, adminUserId));
		await ownerDb.delete(church).where(eq(church.id, churchId));
	});

	it('creates a group with one brand-new leader via addStaff', async () => {
		const email = uniqueEmail('new-leader');
		const created = await createGroup(
			locals({ isAdmin: true }, adminUserId),
			churchId,
			adminUserId,
			{
				name: `Grupo Nuevo ${suffix}`,
				weekday: 4,
				startTime: '20:00:00',
				address: 'Calle Los Pinos 214',
				leaders: [{ name: 'Leo Líder', email }]
			}
		);
		createdGroupIds.push(created.id);

		const [groupRow] = await ownerDb.select().from(group).where(eq(group.id, created.id));
		expect(groupRow?.name).toBe(`Grupo Nuevo ${suffix}`);
		expect(groupRow?.weekday).toBe(4);
		expect(groupRow?.address).toBe('Calle Los Pinos 214');

		const [leaderRow] = await ownerDb
			.select()
			.from(groupLeader)
			.where(eq(groupLeader.groupId, created.id));
		expect(leaderRow).toBeDefined();
		createdUserIds.push(leaderRow!.userId);

		const [personRow] = await ownerDb
			.select()
			.from(person)
			.where(eq(person.userId, leaderRow!.userId));
		expect(personRow?.role).toBe('lider');
		expect(personRow?.groupId).toBe(created.id);
		expect(personRow?.email).toBe(email.toLowerCase());

		const [membershipRow] = await ownerDb
			.select()
			.from(churchMembership)
			.where(eq(churchMembership.userId, leaderRow!.userId));
		expect(membershipRow?.status).toBe('active');
		expect(membershipRow?.isAdmin).toBe(false);
	});

	it('creates a group with an existing member (already staff elsewhere) picked as leader', async () => {
		const email = uniqueEmail('existing-leader');

		// Seed an "existing church member" the way addStaff() actually makes one:
		// a leader of a first group, with a real Better Auth account. That's what
		// listLeaderCandidates() surfaces — a `person` row with a `user_id`
		// (doc 03 §4.6) — not a plain `participante` with no account yet (see
		// listLeaderCandidates()'s doc comment for why that case can't be reused
		// as-is).
		const [firstGroup] = await ownerDb
			.insert(group)
			.values({
				churchId,
				name: `Grupo Portador ${suffix}`,
				weekday: 1,
				startTime: '19:00',
				address: 'Calle 1'
			})
			.returning();
		if (!firstGroup) throw new Error('group insert failed');
		createdGroupIds.push(firstGroup.id);

		const existingUser = await addStaff(churchId, adminUserId, {
			role: 'leader',
			groupId: firstGroup.id,
			name: 'Miembro Existente',
			email
		});
		createdUserIds.push(existingUser.id);

		const candidates = await runAsChurch(churchId, (tx) =>
			listLeaderCandidates(tx, locals({ isAdmin: true }, adminUserId))
		);
		const picked = candidates.find((c) => c.email.toLowerCase() === email.toLowerCase());
		expect(picked).toMatchObject({ name: 'Miembro Existente', email: email.toLowerCase() });

		const created = await createGroup(
			locals({ isAdmin: true }, adminUserId),
			churchId,
			adminUserId,
			{
				name: `Grupo Con Líder Existente ${suffix}`,
				weekday: 2,
				startTime: '19:30:00',
				address: 'Calle 2',
				leaders: [{ name: picked!.name, email: picked!.email }]
			}
		);
		createdGroupIds.push(created.id);

		// addStaff() moved the existing leader's single group_leader/person row to
		// the new group rather than creating a second one (same unique(user_id)
		// behavior add-staff.test.ts already covers for "moving" a leader).
		const leaderRows = await ownerDb
			.select()
			.from(groupLeader)
			.where(eq(groupLeader.userId, existingUser.id));
		expect(leaderRows).toHaveLength(1);
		expect(leaderRows[0]?.groupId).toBe(created.id);

		const personRows = await ownerDb
			.select()
			.from(person)
			.where(eq(person.userId, existingUser.id));
		expect(personRows).toHaveLength(1);
		expect(personRows[0]?.groupId).toBe(created.id);
		expect(personRows[0]?.role).toBe('lider');
	});

	it('creates a group with two equal leaders', async () => {
		const emailA = uniqueEmail('leader-a');
		const emailB = uniqueEmail('leader-b');
		const created = await createGroup(
			locals({ isAdmin: true }, adminUserId),
			churchId,
			adminUserId,
			{
				name: `Grupo Dos Líderes ${suffix}`,
				weekday: 3,
				startTime: '18:00:00',
				address: 'Calle 3',
				leaders: [
					{ name: 'Leo Líder', email: emailA },
					{ name: 'Ana Líder', email: emailB }
				]
			}
		);
		createdGroupIds.push(created.id);

		const leaderRows = await ownerDb
			.select()
			.from(groupLeader)
			.where(eq(groupLeader.groupId, created.id));
		expect(leaderRows).toHaveLength(2);
		createdUserIds.push(...leaderRows.map((r) => r.userId));
	});

	it('denies a non-admin: group.manage is admin-only (doc 02 §2), no group row is created', async () => {
		await expect(
			createGroup(locals({ isAdmin: false }), churchId, adminUserId, {
				name: `Grupo Rechazado ${suffix}`,
				weekday: 5,
				startTime: '20:00:00',
				address: 'Calle 4',
				leaders: [{ name: 'Alguien', email: uniqueEmail('denied') }]
			})
		).rejects.toMatchObject({ status: 404 });

		const rows = await ownerDb
			.select()
			.from(group)
			.where(eq(group.name, `Grupo Rechazado ${suffix}`));
		expect(rows).toHaveLength(0);
	});

	it('denies a signed-out caller', async () => {
		await expect(
			createGroup(locals(null), churchId, adminUserId, {
				name: `Grupo Rechazado 2 ${suffix}`,
				weekday: 5,
				startTime: '20:00:00',
				address: 'Calle 5',
				leaders: [{ name: 'Alguien', email: uniqueEmail('denied-2') }]
			})
		).rejects.toMatchObject({ status: 404 });
	});
});
