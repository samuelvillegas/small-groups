// Plumbing-only placeholder (M0-10). The real schema is M0-11 (doc 03).
import { pgTable, text } from 'drizzle-orm/pg-core';

export const healthCheck = pgTable('health_check', {
	id: text('id').primaryKey()
});
