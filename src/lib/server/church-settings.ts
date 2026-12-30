// M1-11 (doc 02 §3.13, doc 03 §4.2): the Ajustes form edits the `church` row
// itself — name, timezone, default_country_code, low_attendance_ratio (and,
// via uploads.ts, logo_path). Parsing/validation is split out from the route
// so it's unit-testable without a database.
import { eq } from 'drizzle-orm';
import { church } from './db/schema';
import type { db as DB } from './db';

/** The canvas's Ajustes boards (project/{Admin,Desk}-Ajustes.dc.html) offer exactly these. */
export const TIMEZONE_OPTIONS = [
	{ value: 'America/Santiago', label: 'Santiago (Chile)' },
	{ value: 'America/Punta_Arenas', label: 'Punta Arenas' },
	{ value: 'Pacific/Easter', label: 'Isla de Pascua' }
] as const;

/** Only Chile is offered today (doc 03 §4.2 default `+56`); the select exists for future countries. */
export const COUNTRY_CODE_OPTIONS = [{ value: '+56', label: '+56 Chile' }] as const;

export const BAJA_MIN = 10;
export const BAJA_MAX = 90;

export type ChurchSettingsValues = {
	name: string;
	timezone: string;
	defaultCountryCode: string;
	/** Whole percent (10-90), as shown in the "Asistencia baja" field — not the stored 0-1 fraction. */
	lowAttendancePercent: number;
};

export type ChurchSettingsErrors = Partial<Record<keyof ChurchSettingsValues, string>>;

/** Parses and validates the Ajustes form; never throws, returns field-level errors instead. */
export function parseChurchSettingsForm(form: FormData): {
	values: ChurchSettingsValues;
	errors: ChurchSettingsErrors;
} {
	const rawName = form.get('name');
	const rawTimezone = form.get('timezone');
	const rawCountryCode = form.get('defaultCountryCode');
	const rawBaja = form.get('lowAttendancePercent');

	const name = (typeof rawName === 'string' ? rawName : '').trim();
	const timezone = (typeof rawTimezone === 'string' ? rawTimezone : '').trim();
	const defaultCountryCode = (typeof rawCountryCode === 'string' ? rawCountryCode : '').trim();
	const lowAttendancePercent = Number(typeof rawBaja === 'string' ? rawBaja : NaN);

	const values: ChurchSettingsValues = {
		name,
		timezone,
		defaultCountryCode,
		lowAttendancePercent
	};
	const errors: ChurchSettingsErrors = {};

	if (!name) errors.name = 'Escribe el nombre de la iglesia';

	if (!TIMEZONE_OPTIONS.some((o) => o.value === timezone)) {
		errors.timezone = 'Elige una zona horaria válida';
	}

	if (!COUNTRY_CODE_OPTIONS.some((o) => o.value === defaultCountryCode)) {
		errors.defaultCountryCode = 'Elige un código de país válido';
	}

	if (
		!Number.isInteger(lowAttendancePercent) ||
		lowAttendancePercent < BAJA_MIN ||
		lowAttendancePercent > BAJA_MAX
	) {
		errors.lowAttendancePercent = `Debe ser un número entero entre ${BAJA_MIN} y ${BAJA_MAX}`;
	}

	return { values, errors };
}

/** `church.low_attendance_ratio` is numeric(3,2): a 0-1 fraction, two decimal places. */
export function percentToRatio(percent: number): string {
	return (percent / 100).toFixed(2);
}

export function ratioToPercent(ratio: string | number): number {
	return Math.round(Number(ratio) * 100);
}

/**
 * Updates the church row inside `withTenant()`. `logoPath` is omitted when no
 * new logo was uploaded this submit (keeps the existing one).
 */
export async function updateChurchSettings(
	tx: typeof DB,
	churchId: string,
	values: ChurchSettingsValues,
	logoPath?: string
) {
	await tx
		.update(church)
		.set({
			name: values.name,
			timezone: values.timezone,
			defaultCountryCode: values.defaultCountryCode,
			lowAttendanceRatio: percentToRatio(values.lowAttendancePercent),
			...(logoPath !== undefined ? { logoPath } : {}),
			updatedAt: new Date()
		})
		.where(eq(church.id, churchId));
}
