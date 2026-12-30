import { describe, expect, it } from 'vitest';
import { groupShortcutLabel, roleLabel } from './staff-role.js';

describe('roleLabel', () => {
	it('labels a plain admin as "Admin"', () => {
		expect(roleLabel({ isAdmin: true, group: null })).toBe('Admin');
	});

	it('still labels an admin who also leads a group as "Admin"', () => {
		expect(roleLabel({ isAdmin: true, group: { kind: 'lider', name: 'Los Pinos' } })).toBe('Admin');
	});

	it('labels a leader with their group', () => {
		expect(roleLabel({ isAdmin: false, group: { kind: 'lider', name: 'Los Pinos' } })).toBe(
			'Líder de Los Pinos'
		);
	});

	it('labels an asistente with their group', () => {
		expect(roleLabel({ isAdmin: false, group: { kind: 'asistente', name: 'Los Pinos' } })).toBe(
			'Asistente de Los Pinos'
		);
	});

	it('falls back when there is no admin flag and no group at all', () => {
		expect(roleLabel({ isAdmin: false, group: null })).toBe('Miembro del equipo');
	});
});

describe('groupShortcutLabel', () => {
	it('offers "Ver mi grupo" for an admin who also leads a group', () => {
		expect(groupShortcutLabel({ isAdmin: true, group: { kind: 'lider', name: 'Los Pinos' } })).toBe(
			'Ver mi grupo'
		);
	});

	it('is null for a plain admin with no group', () => {
		expect(groupShortcutLabel({ isAdmin: true, group: null })).toBeNull();
	});

	it('is null for a plain leader (not an admin)', () => {
		expect(
			groupShortcutLabel({ isAdmin: false, group: { kind: 'lider', name: 'Los Pinos' } })
		).toBeNull();
	});
});
