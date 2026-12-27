// Seeds one full "church" fixture — one row in every RLS-protected table
// (drizzle/0001_row_level_security.sql) — through the owning-role connection, which
// bypasses RLS. Used by the isolation suite to build two (or more) independent
// churches whose rows must never cross over once queried through `runAsChurch()`.
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { ownerDb } from './owner-db';
import {
	attendance,
	auditLog,
	church,
	churchMembership,
	group,
	groupLeader,
	meeting,
	person
} from '../../../src/lib/server/db/schema';

export type ChurchFixture = Awaited<ReturnType<typeof seedChurch>>;

/** `noUncheckedIndexedAccess` makes `[row] = await ...returning()` row type `T | undefined`. */
function assertInserted<T>(row: T | undefined, table: string): T {
	if (!row) throw new Error(`Insert into "${table}" did not return a row.`);
	return row;
}

export async function seedChurch(opts: { slugPrefix: string; status?: 'active' | 'suspended' }) {
	const suffix = randomUUID().slice(0, 8);
	const staffUserId = `test-staff-${suffix}`;
	const leaderUserId = `test-leader-${suffix}`;
	const now = new Date();
	const today = now.toISOString().slice(0, 10);

	const churchRow = assertInserted(
		(
			await ownerDb
				.insert(church)
				.values({
					name: `M0-26 test church ${suffix}`,
					slug: `m0-26-${opts.slugPrefix}-${suffix}`,
					status: opts.status ?? 'active'
				})
				.returning()
		)[0],
		'church'
	);

	const membershipRow = assertInserted(
		(
			await ownerDb
				.insert(churchMembership)
				.values({
					churchId: churchRow.id,
					userId: staffUserId,
					isAdmin: false,
					status: 'active'
				})
				.returning()
		)[0],
		'church_membership'
	);

	const groupRow = assertInserted(
		(
			await ownerDb
				.insert(group)
				.values({
					churchId: churchRow.id,
					name: `Group ${suffix}`,
					weekday: 2,
					startTime: '19:00',
					address: 'Calle Falsa 123'
				})
				.returning()
		)[0],
		'group'
	);

	const groupLeaderRow = assertInserted(
		(
			await ownerDb
				.insert(groupLeader)
				.values({
					churchId: churchRow.id,
					groupId: groupRow.id,
					userId: leaderUserId
				})
				.returning()
		)[0],
		'group_leader'
	);

	const personRow = assertInserted(
		(
			await ownerDb
				.insert(person)
				.values({
					churchId: churchRow.id,
					groupId: groupRow.id,
					fullName: `Person ${suffix}`,
					role: 'participante',
					joinedAt: today
				})
				.returning()
		)[0],
		'person'
	);

	const meetingRow = assertInserted(
		(
			await ownerDb
				.insert(meeting)
				.values({
					churchId: churchRow.id,
					groupId: groupRow.id,
					kind: 'semanal',
					localDate: today,
					startsAt: now,
					linkWindow: 'hasta_23',
					linkClosesAt: now
				})
				.returning()
		)[0],
		'meeting'
	);

	const attendanceRow = assertInserted(
		(
			await ownerDb
				.insert(attendance)
				.values({
					churchId: churchRow.id,
					meetingId: meetingRow.id,
					personId: personRow.id,
					present: true,
					source: 'lider',
					markedAt: now,
					changedAt: now
				})
				.returning()
		)[0],
		'attendance'
	);

	const auditLogRow = assertInserted(
		(
			await ownerDb
				.insert(auditLog)
				.values({
					churchId: churchRow.id,
					actorUserId: staffUserId,
					action: 'test.seed',
					entity: 'person',
					entityId: personRow.id
				})
				.returning()
		)[0],
		'audit_log'
	);

	return {
		church: churchRow,
		membership: membershipRow,
		group: groupRow,
		groupLeader: groupLeaderRow,
		person: personRow,
		meeting: meetingRow,
		attendance: attendanceRow,
		auditLog: auditLogRow,
		staffUserId,
		leaderUserId
	};
}

/** Deletes a fixture's rows in FK-safe order. Owning-role connection, bypasses RLS. */
export async function cleanupChurch(churchId: string) {
	await ownerDb.delete(attendance).where(eq(attendance.churchId, churchId));
	await ownerDb.delete(auditLog).where(eq(auditLog.churchId, churchId));
	await ownerDb.delete(meeting).where(eq(meeting.churchId, churchId));
	await ownerDb.delete(person).where(eq(person.churchId, churchId));
	await ownerDb.delete(groupLeader).where(eq(groupLeader.churchId, churchId));
	await ownerDb.delete(group).where(eq(group.churchId, churchId));
	await ownerDb.delete(churchMembership).where(eq(churchMembership.churchId, churchId));
	await ownerDb.delete(church).where(eq(church.id, churchId));
}
