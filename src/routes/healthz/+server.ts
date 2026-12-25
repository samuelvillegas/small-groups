import { sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { text } from '@sveltejs/kit';

export async function GET() {
	try {
		await db.execute(sql`select 1`);
		return text('ok', { status: 200 });
	} catch {
		return text('unavailable', { status: 503 });
	}
}
