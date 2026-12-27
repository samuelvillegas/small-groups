// Serves the church logo saved by admin/ajustes (doc 03 §6: "Files are served
// by an app route that checks the church, so they're not public by path").
// Any signed-in staff of this church can view it — this is a GET, no can()
// check beyond the tenant hook's own membership lookup (hooks.server.ts).
import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { church } from '#lib/server/db/schema.js';
import { withTenant } from '#lib/server/tenant.js';
import { readUpload } from '#lib/server/uploads.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
	const [row] = await withTenant(locals.church!.id, (tx) =>
		tx
			.select({ logoPath: church.logoPath })
			.from(church)
			.where(eq(church.id, locals.church!.id))
			.limit(1)
	);
	if (!row?.logoPath) error(404, 'No encontrado');

	try {
		const bytes = await readUpload(row.logoPath);
		return new Response(new Uint8Array(bytes), {
			headers: {
				'Content-Type': 'image/webp',
				'Cache-Control': 'private, max-age=300'
			}
		});
	} catch {
		error(404, 'No encontrado'); // file row exists but the disk file doesn't (deleted volume, etc.)
	}
};
