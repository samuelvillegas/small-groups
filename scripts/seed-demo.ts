// M0-16 (doc 03 §5): development-only seed that adds realistic demo data on
// top of `npm run seed` (#15, M0-15): the group "Los Pinos" (with its 14
// people and 8 past weekly meetings), the smaller "Jóvenes Norte" group in
// the same church, and a second, minimal church so the isolation test suite
// (#26) has two real tenants to test against.
//
// Standalone script run via `npm run seed:demo` (tsx), not a SvelteKit
// module, so it can't use `$env/dynamic/private` and opens its own DB
// connection from `process.env` instead (same pattern as seed.ts).
//
// Idempotent: existence checks (by church slug, person email or full name
// within a group, meeting date) mean a second run is a no-op.
import { randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import {
	attendance,
	church,
	churchMembership,
	group,
	groupLeader,
	meeting,
	person,
	user
} from '../src/lib/server/db/schema.js';

type Db = ReturnType<typeof drizzle>;
type ChurchRow = typeof church.$inferSelect;
type GroupRow = typeof group.$inferSelect;
type UserRow = typeof user.$inferSelect;
type PersonRow = typeof person.$inferSelect;
type PersonRole = (typeof person.$inferInsert)['role'];

const PRIMARY_CHURCH_SLUG = process.env.SEED_CHURCH_SLUG ?? 'iglesia-demo';

// Minimal second church, for the isolation test suite (#26): a different
// tenant with its own slug, admin, group and people.
const SECOND_CHURCH = {
	name: 'Segunda Iglesia (Demo)',
	slug: 'segunda-iglesia-demo',
	timezone: 'America/Santiago',
	defaultCountryCode: '+56',
	adminName: 'Administradora Dos',
	adminEmail: 'admin2@correo.cl'
};

// Thursday = 4 (doc 03 §4.4: 0 = domingo … 6 = sábado).
const LOS_PINOS_WEEKDAY = 4;
const LOS_PINOS_START_TIME = '20:00:00';

// Friday = 5.
const JOVENES_NORTE_WEEKDAY = 5;
const JOVENES_NORTE_START_TIME = '19:00:00';

const PAST_MEETING_COUNT = 8;

interface DemoPerson {
	fullName: string;
	role: PersonRole;
	phone?: string;
	email?: string;
	birthday?: string;
	/**
	 * Which of the 8 past weekly meetings (0 = most recent, 7 = oldest) this
	 * person was marked present at. Omitted entirely (or an empty array) means
	 * never present, e.g. a long-time absence.
	 */
	presentAtWeeksAgo?: number[];
}

// Real sample data from the design canvas (doc 03 §5), plus 3 more people in
// the same style to reach the 14 total: Marcos Díaz (the group's main líder,
// introduced below) plus these 13 make 14.
const LOS_PINOS_LEADER = {
	fullName: 'Marcos Díaz',
	email: 'marcos@correo.cl'
};

const ALL_WEEKS = [0, 1, 2, 3, 4, 5, 6, 7];

const LOS_PINOS_PEOPLE: DemoPerson[] = [
	{
		fullName: 'Ana Díaz',
		role: 'lider',
		phone: '+56 9 2345 6789',
		birthday: '1985-07-02',
		email: 'ana@correo.cl',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Diego Castro',
		role: 'participante',
		phone: '+56 9 3456 7890',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Elena Morales',
		role: 'visita',
		// First-timer: only present at the single most recent meeting.
		presentAtWeeksAgo: [0]
	},
	{
		fullName: 'Jorge López',
		role: 'participante',
		phone: '+56 9 4567 8901',
		birthday: '1990-12-20',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Lucía Herrera',
		role: 'participante',
		phone: '+56 9 5678 9012',
		birthday: '1992-12-17',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Mateo Flores',
		role: 'participante',
		phone: '+56 9 6789 0123',
		// Hasn't attended in ~3 weeks: present only 2 of the last 6 (weeks 0-5),
		// both well before the 3-week gap, plus the 2 oldest meetings.
		presentAtWeeksAgo: [3, 5, 6, 7]
	},
	{
		fullName: 'Paola Vega',
		role: 'participante',
		phone: '+56 9 7890 1234',
		// Hasn't attended in ~5 weeks: 0 of the last 6 (weeks 0-5).
		presentAtWeeksAgo: [6, 7]
	},
	{
		fullName: 'Raúl Medina',
		role: 'asistente',
		phone: '+56 9 8901 2345',
		birthday: '1988-05-09',
		email: 'raul@correo.cl',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Sofía Ramírez',
		role: 'asistente',
		phone: '+56 9 1234 5678',
		birthday: '1994-03-14',
		email: 'sofia@correo.cl',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Valeria Cruz',
		role: 'participante',
		// Hasn't attended in ~4 weeks: present only 1 of the last 6 (weeks 0-5).
		presentAtWeeksAgo: [4, 6, 7]
	},
	// 3 more, added in the same style, to reach 14 total (Marcos + these 10 + 3).
	{
		fullName: 'Camila Rojas',
		role: 'participante',
		phone: '+56 9 2233 4455',
		birthday: '1996-09-11',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Felipe Araya',
		role: 'participante',
		phone: '+56 9 3344 5566',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Ignacia Contreras',
		role: 'participante',
		phone: '+56 9 4455 6677',
		birthday: '1991-04-23',
		presentAtWeeksAgo: ALL_WEEKS
	}
];

const JOVENES_NORTE_LEADER = {
	fullName: 'Catalina Soto',
	email: 'catalina@correo.cl'
};

const JOVENES_NORTE_PEOPLE: DemoPerson[] = [
	{
		fullName: 'Benjamín Rivas',
		role: 'participante',
		phone: '+56 9 5566 7788',
		presentAtWeeksAgo: ALL_WEEKS
	},
	{
		fullName: 'Fernanda Núñez',
		role: 'participante',
		phone: '+56 9 6677 8899',
		presentAtWeeksAgo: [0, 1, 2, 3]
	},
	{
		fullName: 'Tomás Bravo',
		role: 'participante',
		presentAtWeeksAgo: [0, 1, 2, 3]
	}
];

async function findOrCreateChurch(
	db: Db,
	info: { name: string; slug: string; timezone: string; defaultCountryCode: string }
): Promise<ChurchRow> {
	const [existing] = await db.select().from(church).where(eq(church.slug, info.slug)).limit(1);
	if (existing) {
		console.log(`Church "${existing.slug}" already exists, skipping.`);
		return existing;
	}

	const [created] = await db
		.insert(church)
		.values({
			name: info.name,
			slug: info.slug,
			timezone: info.timezone,
			defaultCountryCode: info.defaultCountryCode
		})
		.returning();
	if (!created) throw new Error(`Failed to create church "${info.slug}".`);
	console.log(`Created church "${created.name}" (${created.slug}).`);
	return created;
}

async function findOrCreateUser(db: Db, name: string, email: string): Promise<UserRow> {
	const [existing] = await db.select().from(user).where(eq(user.email, email)).limit(1);
	if (existing) return existing;

	const [created] = await db
		.insert(user)
		.values({ id: randomUUID(), email, emailVerified: true, name })
		.returning();
	if (!created) throw new Error(`Failed to create user "${email}".`);
	console.log(`Created user "${created.email}".`);
	return created;
}

async function ensureAdminMembership(db: Db, churchRow: ChurchRow, userRow: UserRow) {
	const [existing] = await db
		.select()
		.from(churchMembership)
		.where(eq(churchMembership.userId, userRow.id))
		.limit(1);
	if (existing) return;

	await db
		.insert(churchMembership)
		.values({ churchId: churchRow.id, userId: userRow.id, isAdmin: true });
	console.log(`Added "${userRow.email}" as admin of "${churchRow.slug}".`);
}

async function findOrCreateGroup(
	db: Db,
	churchRow: ChurchRow,
	info: { name: string; weekday: number; startTime: string; address: string }
): Promise<GroupRow> {
	const [existing] = await db
		.select()
		.from(group)
		.where(and(eq(group.churchId, churchRow.id), eq(group.name, info.name)))
		.limit(1);
	if (existing) {
		console.log(`Group "${info.name}" already exists, skipping.`);
		return existing;
	}

	const [created] = await db
		.insert(group)
		.values({
			churchId: churchRow.id,
			name: info.name,
			weekday: info.weekday,
			startTime: info.startTime,
			address: info.address
		})
		.returning();
	if (!created) throw new Error(`Failed to create group "${info.name}".`);
	console.log(`Created group "${created.name}".`);
	return created;
}

async function findOrCreatePerson(
	db: Db,
	churchRow: ChurchRow,
	groupRow: GroupRow,
	demo: DemoPerson,
	userRow: UserRow | null,
	joinedAt: string
): Promise<PersonRow> {
	const [existing] = await db
		.select()
		.from(person)
		.where(
			and(
				eq(person.groupId, groupRow.id),
				eq(person.fullName, demo.fullName),
				isNull(person.removedAt)
			)
		)
		.limit(1);
	if (existing) return existing;

	const [created] = await db
		.insert(person)
		.values({
			churchId: churchRow.id,
			groupId: groupRow.id,
			fullName: demo.fullName,
			phone: demo.phone,
			email: demo.email,
			birthday: demo.birthday,
			role: demo.role,
			userId: userRow?.id,
			joinedAt
		})
		.returning();
	if (!created) throw new Error(`Failed to create person "${demo.fullName}".`);
	console.log(`Created person "${created.fullName}" (${created.role}) in "${groupRow.name}".`);
	return created;
}

async function ensureLeader(db: Db, churchRow: ChurchRow, groupRow: GroupRow, userRow: UserRow) {
	const [existing] = await db
		.select()
		.from(groupLeader)
		.where(and(eq(groupLeader.groupId, groupRow.id), eq(groupLeader.userId, userRow.id)))
		.limit(1);
	if (existing) return;

	await db
		.insert(groupLeader)
		.values({ churchId: churchRow.id, groupId: groupRow.id, userId: userRow.id });
	console.log(`Added "${userRow.email}" as leader of "${groupRow.name}".`);
}

/** The most recent past (or today, if it matches) occurrence of `weekday`. */
function mostRecentWeekday(weekday: number, from: Date): Date {
	const result = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
	const diff = (result.getUTCDay() - weekday + 7) % 7;
	result.setUTCDate(result.getUTCDate() - diff);
	return result;
}

function toLocalDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

async function findOrCreateMeeting(
	db: Db,
	churchRow: ChurchRow,
	groupRow: GroupRow,
	localDate: string,
	startTime: string
): Promise<{ id: string }> {
	const [existing] = await db
		.select({ id: meeting.id })
		.from(meeting)
		.where(and(eq(meeting.groupId, groupRow.id), eq(meeting.localDate, localDate)))
		.limit(1);
	if (existing) return existing;

	const startsAt = new Date(`${localDate}T${startTime}Z`);
	const linkClosesAt = new Date(`${localDate}T23:00:00Z`);

	const [created] = await db
		.insert(meeting)
		.values({
			churchId: churchRow.id,
			groupId: groupRow.id,
			kind: 'semanal',
			localDate,
			startsAt,
			linkWindow: 'hasta_23',
			linkClosesAt,
			status: 'realizada'
		})
		.returning({ id: meeting.id });
	if (!created) throw new Error(`Failed to create meeting on "${localDate}".`);
	return created;
}

async function ensureAttendance(
	db: Db,
	churchRow: ChurchRow,
	meetingRow: { id: string },
	personRow: PersonRow,
	source: 'lider' | 'primera_vez',
	markedAt: Date,
	changedBy: string | null
) {
	const [existing] = await db
		.select({ id: attendance.id })
		.from(attendance)
		.where(and(eq(attendance.meetingId, meetingRow.id), eq(attendance.personId, personRow.id)))
		.limit(1);
	if (existing) return;

	await db.insert(attendance).values({
		churchId: churchRow.id,
		meetingId: meetingRow.id,
		personId: personRow.id,
		present: true,
		source,
		markedAt,
		changedAt: markedAt,
		changedBy
	});
}

async function seedGroupWithPeople(
	db: Db,
	churchRow: ChurchRow,
	groupInfo: { name: string; weekday: number; startTime: string; address: string },
	leaderInfo: { fullName: string; email: string },
	demoPeople: DemoPerson[],
	now: Date
) {
	const groupRow = await findOrCreateGroup(db, churchRow, groupInfo);

	const mostRecentMeetingDate = mostRecentWeekday(groupInfo.weekday, now);
	const joinedAt = toLocalDate(
		new Date(mostRecentMeetingDate.getTime() - 90 * 24 * 60 * 60 * 1000)
	);

	const leaderUser = await findOrCreateUser(db, leaderInfo.fullName, leaderInfo.email);
	await ensureLeader(db, churchRow, groupRow, leaderUser);
	const leaderPerson = await findOrCreatePerson(
		db,
		churchRow,
		groupRow,
		{ fullName: leaderInfo.fullName, role: 'lider', email: leaderInfo.email },
		leaderUser,
		joinedAt
	);

	const people: { demo: DemoPerson; row: PersonRow }[] = [{ demo: null!, row: leaderPerson }];

	for (const demo of demoPeople) {
		const needsAccount = demo.role === 'lider' || demo.role === 'asistente';
		const personUser = needsAccount ? await findOrCreateUser(db, demo.fullName, demo.email!) : null;
		if (demo.role === 'lider' && personUser) {
			await ensureLeader(db, churchRow, groupRow, personUser);
		}
		const personJoinedAt = demo.role === 'visita' ? toLocalDate(mostRecentMeetingDate) : joinedAt;
		const row = await findOrCreatePerson(db, churchRow, groupRow, demo, personUser, personJoinedAt);
		people.push({ demo, row });
	}

	for (let weeksAgo = PAST_MEETING_COUNT - 1; weeksAgo >= 0; weeksAgo--) {
		const meetingDate = new Date(
			mostRecentMeetingDate.getTime() - weeksAgo * 7 * 24 * 60 * 60 * 1000
		);
		const localDate = toLocalDate(meetingDate);
		const meetingRow = await findOrCreateMeeting(
			db,
			churchRow,
			groupRow,
			localDate,
			groupInfo.startTime
		);
		const markedAt = new Date(`${localDate}T${groupInfo.startTime}Z`);

		for (const { demo, row } of people) {
			// The leader seeded above (index 0) always attends and marks the rest.
			const presentAtWeeksAgo = demo?.presentAtWeeksAgo ?? ALL_WEEKS;
			if (!presentAtWeeksAgo.includes(weeksAgo)) continue;

			const source = demo?.role === 'visita' ? 'primera_vez' : 'lider';
			const changedBy = source === 'primera_vez' ? null : leaderUser.id;
			await ensureAttendance(db, churchRow, meetingRow, row, source, markedAt, changedBy);
		}
	}

	console.log(`Seeded ${PAST_MEETING_COUNT} past meetings for "${groupRow.name}".`);
}

async function seedSecondChurch(db: Db) {
	const churchRow = await findOrCreateChurch(db, SECOND_CHURCH);
	const adminUser = await findOrCreateUser(db, SECOND_CHURCH.adminName, SECOND_CHURCH.adminEmail);
	await ensureAdminMembership(db, churchRow, adminUser);

	const groupRow = await findOrCreateGroup(db, churchRow, {
		name: 'Grupo Aislado',
		weekday: 2,
		startTime: '19:00:00',
		address: 'Lugar de siempre'
	});

	const leaderUser = await findOrCreateUser(db, 'Pedro Fuentes', 'pedro@correo.cl');
	await ensureLeader(db, churchRow, groupRow, leaderUser);
	await findOrCreatePerson(
		db,
		churchRow,
		groupRow,
		{ fullName: 'Pedro Fuentes', role: 'lider', email: 'pedro@correo.cl' },
		leaderUser,
		'2026-01-01'
	);
	await findOrCreatePerson(
		db,
		churchRow,
		groupRow,
		{ fullName: 'Javiera Soto', role: 'participante', phone: '+56 9 9988 7766' },
		null,
		'2026-01-01'
	);
	await findOrCreatePerson(
		db,
		churchRow,
		groupRow,
		{ fullName: 'Nicolás Pizarro', role: 'participante', phone: '+56 9 8877 6655' },
		null,
		'2026-01-01'
	);
}

async function main() {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) throw new Error('Missing required environment variable: DATABASE_URL');

	const pool = new Pool({ connectionString: databaseUrl });
	const db = drizzle(pool);
	const now = new Date();

	try {
		const [primaryChurch] = await db
			.select()
			.from(church)
			.where(eq(church.slug, PRIMARY_CHURCH_SLUG))
			.limit(1);
		if (!primaryChurch) {
			throw new Error(`Church "${PRIMARY_CHURCH_SLUG}" doesn't exist. Run "npm run seed" first.`);
		}

		await seedGroupWithPeople(
			db,
			primaryChurch,
			{
				name: 'Los Pinos',
				weekday: LOS_PINOS_WEEKDAY,
				startTime: LOS_PINOS_START_TIME,
				address: 'Lugar de siempre'
			},
			LOS_PINOS_LEADER,
			LOS_PINOS_PEOPLE,
			now
		);

		await seedGroupWithPeople(
			db,
			primaryChurch,
			{
				name: 'Jóvenes Norte',
				weekday: JOVENES_NORTE_WEEKDAY,
				startTime: JOVENES_NORTE_START_TIME,
				address: 'Lugar de siempre'
			},
			JOVENES_NORTE_LEADER,
			JOVENES_NORTE_PEOPLE,
			now
		);

		await seedSecondChurch(db);
	} finally {
		await pool.end();
	}
}

main().catch((err) => {
	console.error(err);
	process.exitCode = 1;
});
