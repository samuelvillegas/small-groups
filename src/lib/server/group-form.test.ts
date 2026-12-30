import { describe, expect, it } from 'vitest';
import { parseGroupForm, startTimeToColumn, WEEKDAY_OPTIONS } from './group-form.js';

function form(fields: Record<string, string>): FormData {
	const fd = new FormData();
	for (const [k, v] of Object.entries(fields)) fd.set(k, v);
	return fd;
}

const VALID_FIELDS = {
	name: 'Grupo Los Pinos',
	weekday: String(WEEKDAY_OPTIONS[0].value),
	startTime: '20:00',
	address: 'Calle Los Pinos 214',
	leaderName0: 'Leo Líder',
	leaderEmail0: 'leo@example.test'
};

describe('parseGroupForm()', () => {
	it('accepts a fully valid submission with one leader', () => {
		const { values, errors } = parseGroupForm(form(VALID_FIELDS));
		expect(errors).toEqual({});
		expect(values).toEqual({
			name: 'Grupo Los Pinos',
			weekday: '1',
			startTime: '20:00',
			address: 'Calle Los Pinos 214',
			leaders: [{ name: 'Leo Líder', email: 'leo@example.test' }]
		});
	});

	it('accepts two leaders', () => {
		const { values, errors } = parseGroupForm(
			form({ ...VALID_FIELDS, leaderName1: 'Ana Líder', leaderEmail1: 'ana@example.test' })
		);
		expect(errors).toEqual({});
		expect(values.leaders).toEqual([
			{ name: 'Leo Líder', email: 'leo@example.test' },
			{ name: 'Ana Líder', email: 'ana@example.test' }
		]);
	});

	it('rejects a missing name', () => {
		const { errors } = parseGroupForm(form({ ...VALID_FIELDS, name: '  ' }));
		expect(errors.name).toBeDefined();
	});

	it('rejects an invalid weekday', () => {
		const { errors } = parseGroupForm(form({ ...VALID_FIELDS, weekday: '9' }));
		expect(errors.weekday).toBeDefined();
	});

	it('rejects a missing weekday', () => {
		const { errors } = parseGroupForm(form({ ...VALID_FIELDS, weekday: '' }));
		expect(errors.weekday).toBeDefined();
	});

	it('rejects an invalid time', () => {
		const { errors } = parseGroupForm(form({ ...VALID_FIELDS, startTime: '25:99' }));
		expect(errors.startTime).toBeDefined();
	});

	it('rejects a missing address', () => {
		const { errors } = parseGroupForm(form({ ...VALID_FIELDS, address: '' }));
		expect(errors.address).toBeDefined();
	});

	it('rejects zero leaders', () => {
		const { errors } = parseGroupForm(
			form({
				name: VALID_FIELDS.name,
				weekday: VALID_FIELDS.weekday,
				startTime: VALID_FIELDS.startTime,
				address: VALID_FIELDS.address
			})
		);
		expect(errors.leaders).toBeDefined();
	});

	it('rejects a leader missing a name', () => {
		const { errors } = parseGroupForm(form({ ...VALID_FIELDS, leaderName0: '' }));
		expect(errors.leaderErrors?.[0]?.name).toBeDefined();
	});

	it('rejects a leader with an invalid email', () => {
		const { errors } = parseGroupForm(form({ ...VALID_FIELDS, leaderEmail0: 'not-an-email' }));
		expect(errors.leaderErrors?.[0]?.email).toBeDefined();
	});

	it('rejects two leaders sharing the same email', () => {
		const { errors } = parseGroupForm(
			form({ ...VALID_FIELDS, leaderName1: 'Ana Líder', leaderEmail1: VALID_FIELDS.leaderEmail0 })
		);
		expect(errors.leaders).toBeDefined();
	});

	it('is case-insensitive when comparing the two leaders\u2019 emails', () => {
		const { errors } = parseGroupForm(
			form({
				...VALID_FIELDS,
				leaderName1: 'Ana Líder',
				leaderEmail1: VALID_FIELDS.leaderEmail0.toUpperCase()
			})
		);
		expect(errors.leaders).toBeDefined();
	});
});

describe('startTimeToColumn()', () => {
	it('appends seconds for the time column', () => {
		expect(startTimeToColumn('20:00')).toBe('20:00:00');
	});
});
