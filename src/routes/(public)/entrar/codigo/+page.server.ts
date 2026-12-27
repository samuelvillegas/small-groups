// Código de acceso: verify the 6-digit email-OTP code, or resend it (doc 02 §3.0b, doc 07).
import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { auth } from '#lib/server/auth.js';
import { homeFor } from '#lib/server/home.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const email = url.searchParams.get('email');
	if (!email) redirect(303, '/');
	return { email };
};

export const actions: Actions = {
	verify: async ({ request }) => {
		const form = await request.formData();
		const rawEmail = form.get('email');
		const rawOtp = form.get('otp');
		const email = (typeof rawEmail === 'string' ? rawEmail : '').trim().toLowerCase();
		const otp = (typeof rawOtp === 'string' ? rawOtp : '').replace(/\D/g, '');
		let userId: string;
		try {
			// Returns { token, user } directly; cookie is set via sveltekitCookies on the
			// response. Don't re-fetch with auth.api.getSession(request.headers) — the
			// incoming request never has the cookie that call just created, so it returns null.
			const result = await auth.api.signInEmailOTP({
				body: { email, otp },
				headers: request.headers
			});
			userId = result.user.id;
		} catch (e) {
			if (e instanceof APIError) return fail(400, { email, error: 'Código incorrecto o vencido' });
			throw e;
		}
		redirect(303, await homeFor(userId)); // admin → admin/grupos, leader/asistente → grupo, no role → /sin-acceso
	},

	resend: async ({ request }) => {
		const form = await request.formData();
		const rawEmail = form.get('email');
		const email = (typeof rawEmail === 'string' ? rawEmail : '').trim().toLowerCase();
		try {
			await auth.api.sendVerificationOTP({
				body: { email, type: 'sign-in' },
				headers: request.headers
			});
		} catch {
			// same neutral handling as the email-entry screen: never reveal whether it worked
		}
		return { email, resent: true };
	}
};
