// M0-21 (doc 02 §3.0, doc 07 §2): the post-login routing *decision*, kept in
// its own module with no server/db imports (unlike home.ts, which pulls in
// tenant.ts → db/index.ts → `$env/dynamic/private`, a SvelteKit virtual
// module vitest can't resolve — see src/lib/format/*.test.ts for the same
// "keep pure logic importable in plain vitest" pattern) so it's unit-testable
// without a SvelteKit test runner.
export const SIN_ACCESO_PATH = '/sin-acceso';

export type Membership = { church: { slug: string }; isAdmin: boolean } | null;

/**
 * Admin → their church's "admin/grupos"; leader/asistente (any non-admin
 * `church_membership`, doc 03 §4.3) → "grupo"; no active membership at all
 * (e.g. their last role was removed) → the top-level "Sin acceso" screen.
 */
export function destinationFor(membership: Membership) {
	if (!membership) return SIN_ACCESO_PATH;
	return membership.isAdmin
		? `/c/${membership.church.slug}/admin/grupos`
		: `/c/${membership.church.slug}/grupo`;
}
