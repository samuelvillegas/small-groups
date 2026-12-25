/**
 * Chilean phone numbers (doc 05 §8): typed locally ("9 1234 5678"), stored as
 * E.164 ("+56912345678"), shown back as "+56 9 1234 5678".
 *
 * Chile's national significant number is 9 digits (since the 2012
 * renumbering), for both mobiles (leading "9") and landlines (leading area
 * code, 1–2 digits). No phone library is installed yet, so this is plain
 * string/regex logic rather than full libphonenumber-style validation.
 */

/**
 * Parses a local Chilean phone number into E.164. Accepts any mix of
 * spaces/dashes/parentheses, an optional leading "+56"/"56"/"0". Returns
 * `null` if the remaining national number isn't 9 digits.
 */
export function parsePhoneCL(input: string): string | null {
	let digits = input.replace(/\D/g, '');

	if (digits.startsWith('56') && digits.length > 9) {
		digits = digits.slice(2);
	}
	if (digits.length === 10 && digits.startsWith('0')) {
		digits = digits.slice(1);
	}

	if (!/^\d{9}$/.test(digits)) return null;

	return `+56${digits}`;
}

/** Formats an E.164 Chilean number ("+56912345678") as "+56 9 1234 5678". */
export function formatPhoneCL(e164: string): string {
	const match = /^\+56(\d)(\d{4})(\d{4})$/.exec(e164);
	if (!match) return e164;
	const [, areaOrNine, part1, part2] = match;
	return `+56 ${areaOrNine} ${part1} ${part2}`;
}
