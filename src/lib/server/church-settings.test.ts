import { describe, expect, it, vi } from 'vitest';
import { church } from './db/schema';
import {
	COUNTRY_CODE_OPTIONS,
	parseChurchSettingsForm,
	percentToRatio,
	ratioToPercent,
	TIMEZONE_OPTIONS,
	updateChurchSettings
} from './church-settings.js';
import type { db as DB } from './db';

function form(fields: Record<string, string>): FormData {
	const fd = new FormData();
	for (const [k, v] of Object.entries(fields)) fd.set(k, v);
	return fd;
}

const VALID_FIELDS = {
	name: 'Los Pinos',
	timezone: TIMEZONE_OPTIONS[0].value,
	defaultCountryCode: COUNTRY_CODE_OPTIONS[0].value,
	lowAttendancePercent: '50'
};

describe('parseChurchSettingsForm()', () => {
	it('accepts a fully valid submission', () => {
		const { values, errors } = parseChurchSettingsForm(form(VALID_FIELDS));
		expect(errors).toEqual({});
		expect(values).toEqual({
			name: 'Los Pinos',
			timezone: 'America/Santiago',
			defaultCountryCode: '+56',
			lowAttendancePercent: 50
		});
	});

	it('rejects an empty name', () => {
		const { errors } = parseChurchSettingsForm(form({ ...VALID_FIELDS, name: '  ' }));
		expect(errors.name).toBeDefined();
	});

	it('rejects a timezone not in the canvas\u2019s three options', () => {
		const { errors } = parseChurchSettingsForm(form({ ...VALID_FIELDS, timezone: 'UTC' }));
		expect(errors.timezone).toBeDefined();
	});

	it('accepts every offered timezone', () => {
		for (const option of TIMEZONE_OPTIONS) {
			const { errors } = parseChurchSettingsForm(form({ ...VALID_FIELDS, timezone: option.value }));
			expect(errors.timezone).toBeUndefined();
		}
	});

	it('rejects a country code not offered', () => {
		const { errors } = parseChurchSettingsForm(form({ ...VALID_FIELDS, defaultCountryCode: '+1' }));
		expect(errors.defaultCountryCode).toBeDefined();
	});

	it.each([9, 91, 0, 100])('rejects a Baja percent outside 10-90 (%s)', (percent) => {
		const { errors } = parseChurchSettingsForm(
			form({ ...VALID_FIELDS, lowAttendancePercent: String(percent) })
		);
		expect(errors.lowAttendancePercent).toBeDefined();
	});

	it.each([10, 50, 90])('accepts the boundary Baja percents (%s)', (percent) => {
		const { errors } = parseChurchSettingsForm(
			form({ ...VALID_FIELDS, lowAttendancePercent: String(percent) })
		);
		expect(errors.lowAttendancePercent).toBeUndefined();
	});

	it('rejects a non-integer Baja percent', () => {
		const { errors } = parseChurchSettingsForm(
			form({ ...VALID_FIELDS, lowAttendancePercent: '50.5' })
		);
		expect(errors.lowAttendancePercent).toBeDefined();
	});

	it('rejects a non-numeric Baja percent', () => {
		const { errors } = parseChurchSettingsForm(
			form({ ...VALID_FIELDS, lowAttendancePercent: 'abc' })
		);
		expect(errors.lowAttendancePercent).toBeDefined();
	});
});

describe('percentToRatio() / ratioToPercent()', () => {
	it('round-trips the default 50%', () => {
		expect(percentToRatio(50)).toBe('0.50');
		expect(ratioToPercent('0.50')).toBe(50);
	});

	it('round-trips a non-default value', () => {
		expect(percentToRatio(35)).toBe('0.35');
		expect(ratioToPercent('0.35')).toBe(35);
	});

	it('ratioToPercent() tolerates a numeric (not string) input, as pg may return either', () => {
		expect(ratioToPercent(0.5)).toBe(50);
	});
});

describe('updateChurchSettings()', () => {
	it('sets every field, including the new logo path when one is given', async () => {
		const where = vi.fn();
		const set = vi.fn(() => ({ where }));
		const update = vi.fn(() => ({ set }));
		const tx = { update } as unknown as typeof DB;

		await updateChurchSettings(
			tx,
			'church-1',
			{
				name: 'Los Pinos',
				timezone: 'America/Santiago',
				defaultCountryCode: '+56',
				lowAttendancePercent: 40
			},
			'church-1/logo.webp'
		);

		expect(update).toHaveBeenCalledWith(church);
		expect(set).toHaveBeenCalledWith(
			expect.objectContaining({
				name: 'Los Pinos',
				timezone: 'America/Santiago',
				defaultCountryCode: '+56',
				lowAttendanceRatio: '0.40',
				logoPath: 'church-1/logo.webp'
			})
		);
	});

	it('omits logoPath from the update when no new logo was uploaded', async () => {
		const where = vi.fn();
		const set = vi.fn((values: Record<string, unknown>) => ({ values, where }));
		const update = vi.fn(() => ({ set }));
		const tx = { update } as unknown as typeof DB;

		await updateChurchSettings(tx, 'church-1', {
			name: 'Los Pinos',
			timezone: 'America/Santiago',
			defaultCountryCode: '+56',
			lowAttendancePercent: 40
		});

		const setArg = set.mock.calls[0]?.[0];
		expect(setArg && 'logoPath' in setArg).toBe(false);
	});
});
