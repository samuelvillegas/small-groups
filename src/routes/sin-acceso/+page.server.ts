// Sin acceso (doc 01 §6, doc 02 §3.0): reached only after a successful
// login whose account has no active church_membership (e.g. their last
// role was removed). Not a 404, not an error page — a logged-in user with
// nowhere in a church to go. Offers "Cerrar sesión" so they aren't stuck.
import { redirect } from '@sveltejs/kit';
import { auth } from '#lib/server/auth.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(303, '/');
	return { name: locals.user.name };
};

export const actions: Actions = {
	signOut: async ({ request }) => {
		await auth.api.signOut({ headers: request.headers });
		redirect(303, '/');
	}
};
