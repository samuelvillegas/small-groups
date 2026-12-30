// Perfil y sesiones (doc 02 §3.0b, Desk-Perfil.dc.html / Perfil.dc.html):
// account info + "Sesiones activas" + "Cerrar sesión" / "Cerrar sesión en
// todos los dispositivos". Reachable by any staff member (admin, líder or
// asistente) — hooks.server.ts's tenantHandle already resolved
// locals.church/locals.membership for every route under /c/[church]/, so
// there's no extra permission check here beyond being logged into this church.
import { redirect } from '@sveltejs/kit';
import { describeDevice } from '#lib/format/device.js';
import { formatRelativeTime } from '#lib/format/date.js';
import { auth } from '#lib/server/auth.js';
import { getStaffRole } from '#lib/server/get-staff-role.js';
import { groupShortcutLabel, roleLabel } from '#lib/server/staff-role.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, request }) => {
	const church = locals.church!;
	const user = locals.user!;

	const role = await getStaffRole(church.id, user.id, locals.membership!.isAdmin);
	const sessions = await auth.api.listSessions({ headers: request.headers });
	const currentToken = locals.session?.token;

	return {
		account: {
			name: user.name,
			email: user.email,
			churchName: church.name,
			roleLabel: roleLabel(role),
			groupShortcut:
				groupShortcutLabel(role) !== null
					? { label: groupShortcutLabel(role)!, churchSlug: church.slug }
					: null
		},
		sessions: [...sessions]
			.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
			.map((session) => ({
				id: session.id,
				isCurrent: session.token === currentToken,
				device: describeDevice(session.userAgent),
				lastActive: formatRelativeTime(session.updatedAt)
			}))
	};
};

export const actions: Actions = {
	// Current device only — same pattern as src/routes/sin-acceso/+page.server.ts.
	signOut: async ({ request }) => {
		await auth.api.signOut({ headers: request.headers });
		redirect(303, '/');
	},
	// Revokes every *other* session, keeping this one signed in (doc 02 §3.0b).
	// Assumption: the canvas button stays on the page rather than navigating
	// away like "Cerrar sesión" does, which we read as "close the other
	// sessions", not "close every session including this one" — flagged in
	// the PR since the copy ("en todos los dispositivos") is ambiguous either way.
	signOutEverywhere: async ({ request }) => {
		await auth.api.revokeOtherSessions({ headers: request.headers });
		return { signedOutEverywhere: true };
	}
};
