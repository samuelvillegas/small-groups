import { building } from '$app/env';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { error, redirect } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import type { Handle } from '@sveltejs/kit/hooks';
import { auth } from '#lib/server/auth.js';
import { findMembership } from '#lib/server/tenant.js';

const authHandle: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });
	event.locals.user = session?.user ?? null;
	event.locals.session = session?.session ?? null;
	event.locals.church = null;
	event.locals.membership = null;
	return svelteKitHandler({ event, resolve, auth, building }); // serves /api/auth/*
};

const tenantHandle: Handle = async ({ event, resolve }) => {
	// No /c/[church]/... route exists yet (separate issue), so SvelteKit's
	// generated RequestEvent['params'] type doesn't know about `church`.
	const slug = (event.params as Record<string, string | undefined>).church;
	if (!slug) return resolve(event);
	if (!event.locals.user) redirect(303, `/?next=${encodeURIComponent(event.url.pathname)}`);

	const found = await findMembership(event.locals.user.id, slug);
	if (!found) error(404, 'No encontrado'); // 404, not 403: don't reveal that the church exists

	event.locals.church = found.church;
	event.locals.membership = { isAdmin: found.isAdmin };
	return resolve(event);
};

export const handle: Handle = sequence(authHandle, tenantHandle);
