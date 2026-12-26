// M0-21 (doc 02 §3.0: "Admin → admin/grupos"): the admin area is for church
// admins only. A leader/asistente who lands here (e.g. an old bookmark)
// goes to their own "grupo" home instead of seeing a 404 or an admin screen
// they have no role for.
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, params }) => {
	if (!locals.membership?.isAdmin) redirect(303, `/c/${params.church}/grupo`);
};
