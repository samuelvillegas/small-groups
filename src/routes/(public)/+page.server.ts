// "Correo" → Continuar: always redirect to the code screen with the same neutral
// outcome, whether or not the email is registered (doc 02 §3.0, doc 07).
import { redirect } from '@sveltejs/kit';
import { auth } from '#lib/server/auth.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request }) => {
		const raw = (await request.formData()).get('email');
		const email = (typeof raw === 'string' ? raw : '').trim().toLowerCase();
		try {
			await auth.api.sendVerificationOTP({
				body: { email, type: 'sign-in' },
				headers: request.headers
			});
		} catch {
			// unknown email or rate limit: same neutral answer, don't reveal who has an account
		}
		redirect(303, `/entrar/codigo?email=${encodeURIComponent(email)}`);
	}
};
