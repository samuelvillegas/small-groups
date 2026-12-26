import { describe, expect, it } from 'vitest';
import { destinationFor, SIN_ACCESO_PATH } from './home-destination.js';

describe('destinationFor', () => {
	it('sends a church admin to admin/grupos', () => {
		expect(destinationFor({ church: { slug: 'iglesia-demo' }, isAdmin: true })).toBe(
			'/c/iglesia-demo/admin/grupos'
		);
	});

	it('sends a leader or asistente (any non-admin membership) to grupo', () => {
		expect(destinationFor({ church: { slug: 'iglesia-demo' }, isAdmin: false })).toBe(
			'/c/iglesia-demo/grupo'
		);
	});

	it('sends someone with no active membership to Sin acceso', () => {
		expect(destinationFor(null)).toBe(SIN_ACCESO_PATH);
	});

	it('uses the church slug of the membership given, not a hardcoded one', () => {
		expect(destinationFor({ church: { slug: 'segunda-iglesia-demo' }, isAdmin: true })).toBe(
			'/c/segunda-iglesia-demo/admin/grupos'
		);
	});
});
