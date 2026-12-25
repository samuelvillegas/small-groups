import { describe, expect, it } from 'vitest';
import { formatPhoneCL, parsePhoneCL } from './phone.js';

describe('parsePhoneCL', () => {
	it('parses a mobile number typed with spaces', () => {
		expect(parsePhoneCL('9 1234 5678')).toBe('+56912345678');
	});

	it('parses a number with dashes and parentheses', () => {
		expect(parsePhoneCL('(9) 1234-5678')).toBe('+56912345678');
	});

	it('parses a number with a leading national trunk 0', () => {
		expect(parsePhoneCL('09 1234 5678')).toBe('+56912345678');
	});

	it('parses a number already given in E.164', () => {
		expect(parsePhoneCL('+56 9 1234 5678')).toBe('+56912345678');
	});

	it('parses a number with the country code but no plus', () => {
		expect(parsePhoneCL('56912345678')).toBe('+56912345678');
	});

	it('parses a landline number', () => {
		expect(parsePhoneCL('2 2123 4567')).toBe('+56221234567');
	});

	it('rejects a number that is too short', () => {
		expect(parsePhoneCL('1234 5678')).toBeNull();
	});

	it('rejects a number that is too long', () => {
		expect(parsePhoneCL('9 1234 5678 9')).toBeNull();
	});

	it('rejects non-numeric input', () => {
		expect(parsePhoneCL('not a phone')).toBeNull();
	});
});

describe('formatPhoneCL', () => {
	it('formats a mobile E.164 number for display', () => {
		expect(formatPhoneCL('+56912345678')).toBe('+56 9 1234 5678');
	});

	it('formats a landline E.164 number for display', () => {
		expect(formatPhoneCL('+56221234567')).toBe('+56 2 2123 4567');
	});

	it('returns the input unchanged if it does not match the expected shape', () => {
		expect(formatPhoneCL('+1 415 555 0100')).toBe('+1 415 555 0100');
	});
});
