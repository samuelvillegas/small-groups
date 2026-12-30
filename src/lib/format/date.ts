/**
 * es-CL date/time formatting (doc 05 §8).
 *
 * `Intl.DateTimeFormat('es-CL', …)` gives lowercase parts joined with a comma
 * (e.g. "vie, 11 dic", "8:00 p. m."); the design calls for "Jue 11 dic" and
 * "8:00 PM", so we build the string from `formatToParts` and adjust casing.
 */

export const DEFAULT_TIMEZONE = 'America/Santiago';

function capitalize(value: string): string {
	return value.length === 0 ? value : value[0]!.toUpperCase() + value.slice(1);
}

function buildDateString(
	date: Date,
	options: Intl.DateTimeFormatOptions,
	timeZone: string
): string {
	const parts = new Intl.DateTimeFormat('es-CL', { ...options, timeZone }).formatToParts(date);
	return parts
		.map((part) => {
			if (part.type === 'weekday') return capitalize(part.value);
			if (part.type === 'literal' && part.value === ', ') return ' ';
			return part.value;
		})
		.join('');
}

/** "Jue 11 dic" */
export function formatDateShort(date: Date, timeZone: string = DEFAULT_TIMEZONE): string {
	return buildDateString(date, { weekday: 'short', day: 'numeric', month: 'short' }, timeZone);
}

/** "Jueves 11 de diciembre" */
export function formatDateLong(date: Date, timeZone: string = DEFAULT_TIMEZONE): string {
	return buildDateString(date, { weekday: 'long', day: 'numeric', month: 'long' }, timeZone);
}

/**
 * "Ahora" / "Hace 5 min" / "Hace 3 horas" / "Hace 2 días" (doc 02 §3.0b,
 * Perfil's "Sesiones activas": each device shows when it was last used).
 * `now` defaults to the current time but is injectable for tests.
 */
export function formatRelativeTime(date: Date, now: Date = new Date()): string {
	const diffMs = now.getTime() - date.getTime();
	const diffMin = Math.floor(diffMs / 60_000);

	if (diffMin < 2) return 'Ahora';
	if (diffMin < 60) return `Hace ${diffMin} min`;

	const diffHours = Math.floor(diffMin / 60);
	if (diffHours < 24) return `Hace ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;

	const diffDays = Math.floor(diffHours / 24);
	return `Hace ${diffDays} ${diffDays === 1 ? 'día' : 'días'}`;
}

/** "8:00 PM" */
export function formatTime(date: Date, timeZone: string = DEFAULT_TIMEZONE): string {
	const parts = new Intl.DateTimeFormat('es-CL', {
		timeZone,
		hour: 'numeric',
		minute: '2-digit',
		hour12: true
	}).formatToParts(date);
	return parts
		.map((part) => {
			if (part.type === 'dayPeriod') return part.value.replace(/[.\s]/g, '').toUpperCase();
			// ICU uses a narrow no-break space (U+202F) before the day period.
			if (part.type === 'literal') return part.value.replace(/\u202f/g, ' ');
			return part.value;
		})
		.join('');
}
