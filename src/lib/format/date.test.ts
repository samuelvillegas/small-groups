import { describe, expect, it } from 'vitest';
import {
	DEFAULT_TIMEZONE,
	formatDateLong,
	formatDateShort,
	formatRelativeTime,
	formatTime
} from './date.js';

describe('DEFAULT_TIMEZONE', () => {
	it('is the church default (doc 01)', () => {
		expect(DEFAULT_TIMEZONE).toBe('America/Santiago');
	});
});

describe('formatDateShort', () => {
	it('formats as "Jue 11 dic"', () => {
		const date = new Date('2025-12-11T20:00:00-03:00');
		expect(formatDateShort(date)).toBe('Jue 11 dic');
	});

	it('honors a custom timezone', () => {
		// 2025-12-12T01:00:00Z is still 11 dic in Santiago (UTC-3) but 12 dic in UTC.
		const date = new Date('2025-12-12T01:00:00Z');
		expect(formatDateShort(date, 'America/Santiago')).toBe('Jue 11 dic');
		expect(formatDateShort(date, 'UTC')).toBe('Vie 12 dic');
	});
});

describe('formatDateLong', () => {
	it('formats as "Jueves 11 de diciembre"', () => {
		const date = new Date('2025-12-11T20:00:00-03:00');
		expect(formatDateLong(date)).toBe('Jueves 11 de diciembre');
	});
});

describe('formatTime', () => {
	it('formats evening times as "8:00 PM"', () => {
		const date = new Date('2025-12-11T20:00:00-03:00');
		expect(formatTime(date)).toBe('8:00 PM');
	});

	it('formats morning times as "8:00 AM"', () => {
		const date = new Date('2025-12-11T08:00:00-03:00');
		expect(formatTime(date)).toBe('8:00 AM');
	});

	it('formats midnight as "12:00 AM"', () => {
		const date = new Date('2025-12-11T00:00:00-03:00');
		expect(formatTime(date)).toBe('12:00 AM');
	});

	it('formats noon as "12:00 PM"', () => {
		const date = new Date('2025-12-11T12:00:00-03:00');
		expect(formatTime(date)).toBe('12:00 PM');
	});
});

describe('formatRelativeTime', () => {
	const now = new Date('2025-12-11T20:00:00-03:00');

	it('shows "Ahora" for under 2 minutes', () => {
		expect(formatRelativeTime(new Date(now.getTime() - 30_000), now)).toBe('Ahora');
		expect(formatRelativeTime(new Date(now.getTime() - 119_000), now)).toBe('Ahora');
	});

	it('shows minutes under an hour', () => {
		expect(formatRelativeTime(new Date(now.getTime() - 5 * 60_000), now)).toBe('Hace 5 min');
	});

	it('shows singular and plural hours', () => {
		expect(formatRelativeTime(new Date(now.getTime() - 60 * 60_000), now)).toBe('Hace 1 hora');
		expect(formatRelativeTime(new Date(now.getTime() - 3 * 60 * 60_000), now)).toBe('Hace 3 horas');
	});

	it('shows singular and plural days', () => {
		expect(formatRelativeTime(new Date(now.getTime() - 24 * 60 * 60_000), now)).toBe('Hace 1 día');
		expect(formatRelativeTime(new Date(now.getTime() - 3 * 24 * 60 * 60_000), now)).toBe(
			'Hace 3 días'
		);
	});
});
