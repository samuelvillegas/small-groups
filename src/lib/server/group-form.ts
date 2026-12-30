// M1-05 (doc 02 §3.2): parsing/validation for Nuevo grupo, split out from the
// route the same way church-settings.ts is for Ajustes — testable without a
// database. Day options are shown Monday-first per the spec ("Día
// (Lunes…Domingo)") but store `group.weekday` as 0=domingo…6=sábado (doc 03
// §4.4, groups.ts).
export const WEEKDAY_OPTIONS = [
	{ value: 1, label: 'Lunes' },
	{ value: 2, label: 'Martes' },
	{ value: 3, label: 'Miércoles' },
	{ value: 4, label: 'Jueves' },
	{ value: 5, label: 'Viernes' },
	{ value: 6, label: 'Sábado' },
	{ value: 0, label: 'Domingo' }
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LeaderFormValues = { name: string; email: string };

export type GroupFormValues = {
	name: string;
	/** Raw string from the <select>; NaN-safe parsing happens in errors below. */
	weekday: string;
	/** "HH:MM", from a <input type="time">. */
	startTime: string;
	address: string;
	leaders: LeaderFormValues[];
};

export type GroupFormErrors = {
	name?: string;
	weekday?: string;
	startTime?: string;
	address?: string;
	leaders?: string;
	leaderErrors?: Array<{ name?: string; email?: string } | undefined>;
};

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Reads the fixed `leaderName0`/`leaderEmail0`, `leaderName1`/`leaderEmail1` slots (1–2 leaders, doc 02 §3.2). */
function readLeaders(form: FormData): LeaderFormValues[] {
	const leaders: LeaderFormValues[] = [];
	for (const i of [0, 1]) {
		const rawName = form.get(`leaderName${i}`);
		const rawEmail = form.get(`leaderEmail${i}`);
		const name = (typeof rawName === 'string' ? rawName : '').trim();
		const email = (typeof rawEmail === 'string' ? rawEmail : '').trim();
		if (!name && !email) continue; // slot not used (second leader not added)
		leaders.push({ name, email });
	}
	return leaders;
}

/** Parses and validates the Nuevo grupo form; never throws, returns field-level errors instead. */
export function parseGroupForm(form: FormData): {
	values: GroupFormValues;
	errors: GroupFormErrors;
} {
	const rawName = form.get('name');
	const rawWeekday = form.get('weekday');
	const rawStartTime = form.get('startTime');
	const rawAddress = form.get('address');

	const name = (typeof rawName === 'string' ? rawName : '').trim();
	const weekday = (typeof rawWeekday === 'string' ? rawWeekday : '').trim();
	const startTime = (typeof rawStartTime === 'string' ? rawStartTime : '').trim();
	const address = (typeof rawAddress === 'string' ? rawAddress : '').trim();
	const leaders = readLeaders(form);

	const values: GroupFormValues = { name, weekday, startTime, address, leaders };
	const errors: GroupFormErrors = {};

	if (!name) errors.name = 'Escribe el nombre del grupo';

	// `Number('')` is 0, a valid weekday (Domingo) — reject the empty string
	// explicitly so a blank <select> doesn't silently pass as "Domingo".
	const weekdayNum = weekday === '' ? NaN : Number(weekday);
	if (!WEEKDAY_OPTIONS.some((o) => o.value === weekdayNum)) {
		errors.weekday = 'Elige un día válido';
	}

	if (!TIME_RE.test(startTime)) errors.startTime = 'Elige una hora válida';

	if (!address) errors.address = 'Escribe la dirección';

	if (leaders.length === 0) {
		errors.leaders = 'Agrega al menos un líder';
	} else if (leaders.length > 2) {
		errors.leaders = 'Un grupo tiene uno o dos líderes';
	}

	const leaderErrors = leaders.map((leader) => {
		const leaderError: { name?: string; email?: string } = {};
		if (!leader.name) leaderError.name = 'Escribe el nombre';
		if (!leader.email) {
			leaderError.email = 'Escribe el correo';
		} else if (!EMAIL_RE.test(leader.email)) {
			leaderError.email = 'Correo inválido';
		}
		return Object.keys(leaderError).length > 0 ? leaderError : undefined;
	});
	if (leaderErrors.some((e) => e !== undefined)) errors.leaderErrors = leaderErrors;

	const [firstLeader, secondLeader] = leaders;
	if (
		leaders.length === 2 &&
		firstLeader?.email &&
		secondLeader?.email &&
		firstLeader.email.toLowerCase() === secondLeader.email.toLowerCase()
	) {
		errors.leaders = 'Los dos líderes no pueden tener el mismo correo';
	}

	return { values, errors };
}

/** `group.start_time` is a Postgres `time`; "HH:MM" from the form needs seconds. */
export function startTimeToColumn(startTime: string): string {
	return `${startTime}:00`;
}
