// M1-05 (doc 02 §3.2): Admin · Nuevo grupo. The parent admin/+layout.server.ts
// already redirects a non-admin away from this whole subtree on page *load*,
// but that load never runs before a form action on a direct POST — so
// `assertCan('group.manage', ...)` inside `createGroup()`/`insertGroup()` is
// the real gate (404, doc 07 §3), same pattern as Ajustes (M1-11).
import { fail, redirect } from '@sveltejs/kit';
import { withTenant } from '#lib/server/tenant.js';
import { assertCan } from '#lib/server/permissions.js';
import { createGroup, listLeaderCandidates } from '#lib/server/groups.js';
import { StaffEmailTakenError } from '#lib/server/staff.js';
import {
	parseGroupForm,
	startTimeToColumn,
	WEEKDAY_OPTIONS,
	type GroupFormErrors,
	type GroupFormValues
} from '#lib/server/group-form.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const churchId = locals.church!.id;
	await withTenant(churchId, (tx) => assertCan(tx, locals, 'group.manage'));
	const candidates = await withTenant(churchId, (tx) => listLeaderCandidates(tx, locals));

	return {
		weekdayOptions: WEEKDAY_OPTIONS,
		leaderCandidates: candidates
	};
};

type ActionResult = {
	values: GroupFormValues;
	errors: GroupFormErrors;
	formError?: string;
};

export const actions: Actions = {
	create: async ({ request, locals, params }) => {
		const churchId = locals.church!.id;
		await withTenant(churchId, (tx) => assertCan(tx, locals, 'group.manage'));

		const form = await request.formData();
		const { values, errors } = parseGroupForm(form);

		if (Object.keys(errors).length > 0) {
			const result: ActionResult = { values, errors };
			return fail(400, result);
		}

		try {
			await createGroup(locals, churchId, locals.user!.id, {
				name: values.name,
				weekday: Number(values.weekday),
				startTime: startTimeToColumn(values.startTime),
				address: values.address,
				leaders: values.leaders
			});
			// Spec: "Crear grupo → group detail" (doc 02 §3.2). That screen
			// (`admin/grupos/[id]`, doc 02 §3.3) isn't built yet — M1-06+ — so this
			// redirects to the groups list instead until it exists, rather than
			// sending the admin to a 404. Flagged in the PR.
			redirect(303, `/c/${params.church}/admin/grupos`);
		} catch (err) {
			if (err instanceof StaffEmailTakenError) {
				const result: ActionResult = { values, errors: {}, formError: err.message };
				return fail(400, result);
			}
			throw err;
		}
	}
};
