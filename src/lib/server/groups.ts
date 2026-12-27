// M1-02 (doc 02 §3.1, doc 04 §6.2): the data behind Admin · Todos los grupos.
// "Ver todos los grupos y reportes" is admin-only (doc 02 §2) — unlike group-
// scoped actions, there is no leader-facing "all groups" list (a leader's
// home is Mi grupo, a single group, doc 02 §3.4), so this gates on `can()`'s
// 'reports.view' with no groupId and returns every non-archived group in the
// caller's church (`tx` must already be inside `withTenant()`, same as every
// other tenant-scoped query — RLS then limits "every group" to this church).
import { and, asc, desc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
import { assertCan } from './permissions';
import { attendance, church, group, groupLeader, meeting, person, user } from './db/schema';
import type { db as DB } from './db';

export type GroupStatus = 'activo' | 'baja' | 'sin_lider';

export interface GroupListLeader {
	userId: string;
	name: string;
}

export interface GroupListItem {
	id: string;
	name: string;
	/** 0 = domingo … 6 = sábado (doc 03 §4.4). */
	weekday: number;
	/** "HH:MM:SS", as stored. */
	startTime: string;
	address: string;
	leaders: GroupListLeader[];
	/** The most recent `realizada` weekly meeting's date, or null ("Sin juntas aún"). */
	lastMeetingDate: string | null;
	status: GroupStatus;
}

/**
 * Admin · Todos los grupos (doc 02 §3.1): active groups, sorted by weekday
 * then time, with their leaders and status chip (doc 04 §6.2), optionally
 * filtered by a search term matched against the group's or any of its
 * leaders' names (doc 02 §3.1 "Buscar (group or leader)").
 *
 * Throws the same 404 `can()` always throws for a denied action (doc 07 §3)
 * when the caller isn't an admin — there is nothing a leader or asistente is
 * allowed to see here.
 */
export async function listGroups(
	tx: typeof DB,
	locals: App.Locals,
	search?: string
): Promise<GroupListItem[]> {
	await assertCan(tx, locals, 'reports.view');

	const groups = await tx
		.select({
			id: group.id,
			name: group.name,
			weekday: group.weekday,
			startTime: group.startTime,
			address: group.address
		})
		.from(group)
		.where(isNull(group.archivedAt))
		.orderBy(asc(group.weekday), asc(group.startTime));

	if (groups.length === 0) return [];
	const groupIds = groups.map((g) => g.id);

	const leaderRows = await tx
		.select({ groupId: groupLeader.groupId, userId: groupLeader.userId, name: user.name })
		.from(groupLeader)
		.innerJoin(user, eq(user.id, groupLeader.userId))
		.where(inArray(groupLeader.groupId, groupIds));

	const leadersByGroup = new Map<string, GroupListLeader[]>();
	for (const row of leaderRows) {
		const list = leadersByGroup.get(row.groupId) ?? [];
		list.push({ userId: row.userId, name: row.name });
		leadersByGroup.set(row.groupId, list);
	}

	// The most recent `realizada` weekly meeting per group (doc 04 §6.2 reads
	// off "the last `realizada` weekly meeting"; special meetings don't count).
	const pastMeetingRows = await tx
		.select({ groupId: meeting.groupId, id: meeting.id, localDate: meeting.localDate })
		.from(meeting)
		.where(
			and(
				inArray(meeting.groupId, groupIds),
				eq(meeting.kind, 'semanal'),
				eq(meeting.status, 'realizada')
			)
		)
		.orderBy(desc(meeting.localDate));

	const lastMeetingByGroup = new Map<string, { id: string; localDate: string }>();
	for (const row of pastMeetingRows) {
		if (!lastMeetingByGroup.has(row.groupId)) lastMeetingByGroup.set(row.groupId, row);
	}

	// "Activos" per group: active (not removed) members who aren't visitas
	// (doc 04 §6.2: "Visitas count in neither number").
	const memberCountRows = await tx
		.select({ groupId: person.groupId, count: sql<string>`count(*)` })
		.from(person)
		.where(
			and(inArray(person.groupId, groupIds), isNull(person.removedAt), ne(person.role, 'visita'))
		)
		.groupBy(person.groupId);
	const activeMembersByGroup = new Map(memberCountRows.map((r) => [r.groupId, Number(r.count)]));

	// Present members (same visita exclusion) at each group's last meeting.
	const lastMeetingIds = [...lastMeetingByGroup.values()].map((m) => m.id);
	const presentByMeeting = new Map<string, number>();
	if (lastMeetingIds.length > 0) {
		const presentRows = await tx
			.select({ meetingId: attendance.meetingId, count: sql<string>`count(*)` })
			.from(attendance)
			.innerJoin(person, eq(person.id, attendance.personId))
			.where(
				and(
					inArray(attendance.meetingId, lastMeetingIds),
					eq(attendance.present, true),
					ne(person.role, 'visita')
				)
			)
			.groupBy(attendance.meetingId);
		for (const row of presentRows) presentByMeeting.set(row.meetingId, Number(row.count));
	}

	// church.low_attendance_ratio (doc 03 §4.2), default 0.50 — read once, the
	// same ratio applies to every group in this (single) church.
	const [churchRow] = await tx
		.select({ lowAttendanceRatio: church.lowAttendanceRatio })
		.from(church)
		.limit(1);
	const lowAttendanceRatio = churchRow ? Number(churchRow.lowAttendanceRatio) : 0.5;

	const items: GroupListItem[] = groups.map((g) => {
		const leaders = leadersByGroup.get(g.id) ?? [];
		const lastMeeting = lastMeetingByGroup.get(g.id);
		const activeMembers = activeMembersByGroup.get(g.id) ?? 0;
		const present = lastMeeting ? (presentByMeeting.get(lastMeeting.id) ?? 0) : null;

		let status: GroupStatus;
		if (leaders.length === 0) {
			status = 'sin_lider'; // Sin líder overrides Baja/Activo (doc 04 §6.2 order)
		} else if (!lastMeeting || activeMembers === 0) {
			status = 'activo'; // "Sin juntas aún" (or no members yet) is Activo
		} else if (present! < lowAttendanceRatio * activeMembers) {
			status = 'baja';
		} else {
			status = 'activo';
		}

		return {
			id: g.id,
			name: g.name,
			weekday: g.weekday,
			startTime: g.startTime,
			address: g.address,
			leaders,
			lastMeetingDate: lastMeeting?.localDate ?? null,
			status
		};
	});

	const term = search?.trim().toLowerCase();
	if (!term) return items;
	return items.filter(
		(item) =>
			item.name.toLowerCase().includes(term) ||
			item.leaders.some((leader) => leader.name.toLowerCase().includes(term))
	);
}
