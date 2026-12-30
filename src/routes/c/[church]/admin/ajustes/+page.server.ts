// Admin · Ajustes (doc 02 §3.13, doc 03 §4.2): edits the church row itself —
// name, logo, timezone, default country code, "Baja" threshold. The parent
// admin/+layout.server.ts already redirects a non-admin away from this whole
// subtree on page *load*, but that load never runs before a form action on a
// direct POST — so `assertCan('group.manage', ...)` below is the real gate,
// same pattern as every other write in the app (doc 07 §3).
import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { church } from '#lib/server/db/schema.js';
import { withTenant } from '#lib/server/tenant.js';
import { assertCan } from '#lib/server/permissions.js';
import {
	COUNTRY_CODE_OPTIONS,
	parseChurchSettingsForm,
	ratioToPercent,
	TIMEZONE_OPTIONS,
	updateChurchSettings,
	type ChurchSettingsErrors,
	type ChurchSettingsValues
} from '#lib/server/church-settings.js';
import { saveChurchLogo } from '#lib/server/uploads.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const [row] = await withTenant(locals.church!.id, (tx) =>
		tx.select().from(church).where(eq(church.id, locals.church!.id)).limit(1)
	);
	// locals.church already resolved this id for this request (tenantHandle); it
	// not existing here would mean the row vanished mid-request.
	if (!row) throw new Error('Church row not found inside its own tenant transaction');

	return {
		timezoneOptions: TIMEZONE_OPTIONS,
		countryCodeOptions: COUNTRY_CODE_OPTIONS,
		settings: {
			name: row.name,
			logoPath: row.logoPath,
			timezone: row.timezone,
			defaultCountryCode: row.defaultCountryCode,
			lowAttendancePercent: ratioToPercent(row.lowAttendanceRatio)
		}
	};
};

const MAX_LOGO_BYTES = 5 * 1024 * 1024; // generous; sharp resizes down anyway

/** Same shape on every branch (success or fail()) so `form` is one flat type in +page.svelte. */
type ActionResult = {
	values: ChurchSettingsValues;
	errors: ChurchSettingsErrors;
	logoError?: string;
	saved?: boolean;
};

export const actions: Actions = {
	update: async ({ request, locals }) => {
		const churchId = locals.church!.id;

		await withTenant(churchId, (tx) => assertCan(tx, locals, 'group.manage'));

		const form = await request.formData();
		const { values, errors } = parseChurchSettingsForm(form);

		const rawLogo = form.get('logo');
		const logoFile = rawLogo instanceof File && rawLogo.size > 0 ? rawLogo : null;
		if (logoFile && !logoFile.type.startsWith('image/')) {
			const result: ActionResult = { values, errors, logoError: 'El logo debe ser una imagen' };
			return fail(400, result);
		}
		if (logoFile && logoFile.size > MAX_LOGO_BYTES) {
			const result: ActionResult = {
				values,
				errors,
				logoError: 'El logo es demasiado grande (máx. 5 MB)'
			};
			return fail(400, result);
		}

		if (Object.keys(errors).length > 0) {
			const result: ActionResult = { values, errors };
			return fail(400, result);
		}

		const logoPath = logoFile ? await saveChurchLogo(churchId, logoFile) : undefined;

		await withTenant(churchId, (tx) => updateChurchSettings(tx, churchId, values, logoPath));

		const result: ActionResult = { values, errors: {}, saved: true };
		return result;
	}
};
