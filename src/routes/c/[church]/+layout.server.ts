// hooks.server.ts's tenantHandle (doc 07 §2) already resolved locals.church
// and locals.membership for this slug, or 404'd before we get here — so
// locals.church is always set for every route under /c/[church]/.
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => {
	return { church: locals.church! };
};
