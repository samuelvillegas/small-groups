// M1-02 (doc 02 §3.1, doc 04 §6.2): listGroups() is pure data-layer work for
// the not-yet-built Admin · Todos los grupos screen, but its status chip
// (Sin líder / Baja / Activo) depends on real joins across group, person,
// meeting and attendance — worth proving against a real Postgres instance
// with RLS engaged, same pattern as the church-isolation suite (#26):
// fixtures seeded through the owning-role connection, exercised through the
// app's own withTenant() (runAsChurch here).
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	attendance,
	church,
	churchMembership,
	group,
	groupLeader,
	meeting,
	person,
	user
} from '../../src/lib/server/db/schema';
import { listGroups } from '../../src/lib/server/groups';
import { ownerDb } from './helpers/owner-db';
import { runAsChurch } from './helpers/run-as-church';

function locals(membership: { isAdmin: boolean } | null, userId = 'm1-02-admin') {
	return {
		user: membership ? { id: userId } : null,
		session: null,
		church: null,
		membership
	} as unknown as App.Locals;
}

async function makeUser(name: string) {
	const id = `m1-02-user-${randomUUID().slice(0, 8)}`;
	await ownerDb.insert(user).values({ id, name, email: `${id}@correo.cl` });
	return id;
}

describe('listGroups (M1-02)', () => {
	const suffix = randomUUID().slice(0, 8);
	let churchId: string;
	let adminUserId: string;
	let leaderActivoId: string;
	let leaderBajaId: string;
	let leaderSinJuntasId: string;
	let groupSinLiderId: string;
	let groupActivoId: string;
	let groupBajaId: string;
	let groupSinJuntasId: string;
	let groupArchivedId: string;
	const userIds: string[] = [];

	beforeAll(async () => {
		const [churchRow] = await ownerDb
			.insert(church)
			.values({ name: `M1-02 test church ${suffix}`, slug: `m1-02-${suffix}` })
			.returning();
		if (!churchRow) throw new Error('church insert failed');
		churchId = churchRow.id;

		adminUserId = await makeUser('Admin de Prueba');
		userIds.push(adminUserId);
		await ownerDb
			.insert(churchMembership)
			.values({ churchId, userId: adminUserId, isAdmin: true, status: 'active' });

		leaderActivoId = await makeUser('Marcos Activo');
		leaderBajaId = await makeUser('Carla Baja');
		leaderSinJuntasId = await makeUser('Pedro Nuevo');
		userIds.push(leaderActivoId, leaderBajaId, leaderSinJuntasId);

		// "Sin líder": no group_leader rows at all.
		const [groupSinLider] = await ownerDb
			.insert(group)
			.values({
				churchId,
				name: `Grupo Sin Líder ${suffix}`,
				weekday: 1,
				startTime: '19:00',
				address: 'Calle 1'
			})
			.returning();
		if (!groupSinLider) throw new Error('group insert failed');
		groupSinLiderId = groupSinLider.id;

		// "Activo": a leader and a last meeting where present ≥ ratio × active members.
		const [groupActivo] = await ownerDb
			.insert(group)
			.values({
				churchId,
				name: `Grupo Activo ${suffix}`,
				weekday: 2,
				startTime: '19:00',
				address: 'Calle 2'
			})
			.returning();
		if (!groupActivo) throw new Error('group insert failed');
		groupActivoId = groupActivo.id;
		await ownerDb
			.insert(groupLeader)
			.values({ churchId, groupId: groupActivoId, userId: leaderActivoId });

		// "Baja": a leader, but the last meeting's present count is below the ratio.
		const [groupBaja] = await ownerDb
			.insert(group)
			.values({
				churchId,
				name: `Grupo Baja ${suffix}`,
				weekday: 3,
				startTime: '19:00',
				address: 'Calle 3'
			})
			.returning();
		if (!groupBaja) throw new Error('group insert failed');
		groupBajaId = groupBaja.id;
		await ownerDb
			.insert(groupLeader)
			.values({ churchId, groupId: groupBajaId, userId: leaderBajaId });

		// "Sin juntas aún": a leader, no meetings yet — still Activo (doc 04 §6.2).
		const [groupSinJuntas] = await ownerDb
			.insert(group)
			.values({
				churchId,
				name: `Grupo Sin Juntas ${suffix}`,
				weekday: 4,
				startTime: '19:00',
				address: 'Calle 4'
			})
			.returning();
		if (!groupSinJuntas) throw new Error('group insert failed');
		groupSinJuntasId = groupSinJuntas.id;
		await ownerDb
			.insert(groupLeader)
			.values({ churchId, groupId: groupSinJuntasId, userId: leaderSinJuntasId });

		// Archived: must never appear, whatever its status would otherwise be.
		const [groupArchived] = await ownerDb
			.insert(group)
			.values({
				churchId,
				name: `Grupo Archivado ${suffix}`,
				weekday: 0,
				startTime: '19:00',
				address: 'Calle 5',
				archivedAt: new Date()
			})
			.returning();
		if (!groupArchived) throw new Error('group insert failed');
		groupArchivedId = groupArchived.id;

		const today = new Date().toISOString().slice(0, 10);

		// Grupo Activo: 2 active (non-visita) members, both present → 2/2 ≥ 0.50.
		const activoPeople = await ownerDb
			.insert(person)
			.values([
				{ churchId, groupId: groupActivoId, fullName: 'A1', role: 'participante', joinedAt: today },
				{ churchId, groupId: groupActivoId, fullName: 'A2', role: 'participante', joinedAt: today }
			])
			.returning();
		const [activoMeeting] = await ownerDb
			.insert(meeting)
			.values({
				churchId,
				groupId: groupActivoId,
				kind: 'semanal',
				localDate: today,
				startsAt: new Date(),
				status: 'realizada',
				linkWindow: 'hasta_23',
				linkClosesAt: new Date()
			})
			.returning();
		if (!activoMeeting) throw new Error('meeting insert failed');
		await ownerDb.insert(attendance).values(
			activoPeople.map((p) => ({
				churchId,
				meetingId: activoMeeting.id,
				personId: p.id,
				present: true,
				source: 'lider' as const,
				markedAt: new Date(),
				changedAt: new Date()
			}))
		);

		// Grupo Baja: 2 active members, neither present → 0/2 < 0.50.
		const bajaPeople = await ownerDb
			.insert(person)
			.values([
				{ churchId, groupId: groupBajaId, fullName: 'B1', role: 'participante', joinedAt: today },
				{ churchId, groupId: groupBajaId, fullName: 'B2', role: 'participante', joinedAt: today }
			])
			.returning();
		const [bajaMeeting] = await ownerDb
			.insert(meeting)
			.values({
				churchId,
				groupId: groupBajaId,
				kind: 'semanal',
				localDate: today,
				startsAt: new Date(),
				status: 'realizada',
				linkWindow: 'hasta_23',
				linkClosesAt: new Date()
			})
			.returning();
		if (!bajaMeeting) throw new Error('meeting insert failed');
		await ownerDb.insert(attendance).values(
			bajaPeople.map((p) => ({
				churchId,
				meetingId: bajaMeeting.id,
				personId: p.id,
				present: false,
				source: 'lider' as const,
				markedAt: new Date(),
				changedAt: new Date()
			}))
		);
	});

	afterAll(async () => {
		await ownerDb.delete(attendance).where(eq(attendance.churchId, churchId));
		await ownerDb.delete(meeting).where(eq(meeting.churchId, churchId));
		await ownerDb.delete(person).where(eq(person.churchId, churchId));
		await ownerDb.delete(groupLeader).where(eq(groupLeader.churchId, churchId));
		await ownerDb.delete(group).where(eq(group.churchId, churchId));
		await ownerDb.delete(churchMembership).where(eq(churchMembership.churchId, churchId));
		await ownerDb.delete(church).where(eq(church.id, churchId));
		for (const id of userIds) {
			await ownerDb.delete(user).where(eq(user.id, id));
		}
	});

	it('returns active groups sorted by weekday then time, each with its status chip', async () => {
		const items = await runAsChurch(churchId, (tx) => listGroups(tx, locals({ isAdmin: true })));

		expect(items.map((g) => g.id)).toEqual([
			groupSinLiderId,
			groupActivoId,
			groupBajaId,
			groupSinJuntasId
		]);
		expect(items.some((g) => g.id === groupArchivedId)).toBe(false);

		const byId = new Map(items.map((g) => [g.id, g]));
		expect(byId.get(groupSinLiderId)?.status).toBe('sin_lider');
		expect(byId.get(groupSinLiderId)?.leaders).toEqual([]);

		expect(byId.get(groupActivoId)?.status).toBe('activo');
		expect(byId.get(groupActivoId)?.leaders).toEqual([
			{ userId: leaderActivoId, name: 'Marcos Activo' }
		]);
		expect(byId.get(groupActivoId)?.lastMeetingDate).not.toBeNull();

		expect(byId.get(groupBajaId)?.status).toBe('baja');

		expect(byId.get(groupSinJuntasId)?.status).toBe('activo'); // "Sin juntas aún" is Activo
		expect(byId.get(groupSinJuntasId)?.lastMeetingDate).toBeNull();
	});

	it('filters by group name', async () => {
		const items = await runAsChurch(churchId, (tx) =>
			listGroups(tx, locals({ isAdmin: true }), 'Sin Juntas')
		);
		expect(items.map((g) => g.id)).toEqual([groupSinJuntasId]);
	});

	it('filters by leader name', async () => {
		const items = await runAsChurch(churchId, (tx) =>
			listGroups(tx, locals({ isAdmin: true }), 'carla')
		);
		expect(items.map((g) => g.id)).toEqual([groupBajaId]);
	});

	it('returns nothing (empty, not an error) when the search matches no group or leader', async () => {
		const items = await runAsChurch(churchId, (tx) =>
			listGroups(tx, locals({ isAdmin: true }), 'no existe')
		);
		expect(items).toEqual([]);
	});

	it('denies a non-admin (leader): reports.view is admin-only (doc 02 §2)', async () => {
		await expect(
			runAsChurch(churchId, (tx) => listGroups(tx, locals({ isAdmin: false }, leaderActivoId)))
		).rejects.toMatchObject({ status: 404 });
	});

	it('denies a signed-out caller', async () => {
		await expect(runAsChurch(churchId, (tx) => listGroups(tx, locals(null)))).rejects.toMatchObject(
			{
				status: 404
			}
		);
	});
});
