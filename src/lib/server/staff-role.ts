/**
 * The "Rol" line on Perfil (doc 02 §3.0b, Desk-Perfil.dc.html): "Admin",
 * "Líder de Los Pinos", "Asistente de Los Pinos". Split into a pure part
 * (`roleLabel`/`adminGroupLinkLabel`, unit-testable in plain vitest like
 * home-destination.ts) and the db-wired lookup (`getStaffRole`, in
 * get-staff-role.ts), same "keep pure logic importable without a SvelteKit
 * test runner" pattern as home.ts/home-destination.ts.
 *
 * `isAdmin` and `group` are independent: someone can be a church admin *and*
 * lead (or assist) a group (doc 02 §3.0: "Someone who is both admin and
 * leader lands on admin, with 'Ver mi grupo' in the profile menu.").
 */
export type StaffRole = {
	isAdmin: boolean;
	group: { kind: 'lider' | 'asistente'; name: string } | null;
};

/** The single "Rol" value shown on the account card. Admin takes priority when both apply. */
export function roleLabel(role: StaffRole): string {
	if (role.isAdmin) return 'Admin';
	if (role.group) {
		return role.group.kind === 'lider'
			? `Líder de ${role.group.name}`
			: `Asistente de ${role.group.name}`;
	}
	return 'Miembro del equipo';
}

/**
 * The secondary shortcut card shown when both apply — "Ver mi grupo" for an
 * admin who also leads/assists a group (doc 02 §3.0). `null` when there's
 * nothing extra to link to.
 */
export function groupShortcutLabel(role: StaffRole): string | null {
	if (!role.isAdmin || !role.group) return null;
	return 'Ver mi grupo';
}
