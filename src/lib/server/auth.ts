import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { emailOTP } from 'better-auth/plugins';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { Resend } from 'resend';
import { db } from './db';
import * as authSchema from './db/auth-schema';

// These fall back to `process.env` because `$env/dynamic/private` is never
// actually populated at runtime with the current @sveltejs/kit (3.7.0) +
// @sveltejs/adapter-node (6.0.8) pair — see the longer comment in
// src/lib/server/db/index.ts. Without it, Resend gets no key and Better
// Auth gets no baseURL/secret, in every real deployment, not just tests.
const resendApiKey = env.RESEND_API_KEY ?? process.env.RESEND_API_KEY;
const origin = env.ORIGIN ?? process.env.ORIGIN;
const betterAuthSecret = env.BETTER_AUTH_SECRET ?? process.env.BETTER_AUTH_SECRET;

const resend = new Resend(resendApiKey);

export const auth = betterAuth({
	baseURL: origin, // e.g. https://grupos.app
	secret: betterAuthSecret, // openssl rand -base64 32
	database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),

	emailAndPassword: { enabled: false }, // no passwords

	session: {
		expiresIn: 60 * 60 * 24 * 180, // 180 days…
		updateAge: 60 * 60 * 24 // …renewed once a day while the app is used
	},

	rateLimit: {
		enabled: true,
		storage: 'database',
		customRules: {
			'/email-otp/send-verification-otp': { window: 60, max: 1 }, // "Reenviar" at most once a minute
			'/sign-in/email-otp': { window: 15 * 60, max: 10 }
		}
	},

	plugins: [
		emailOTP({
			otpLength: 6,
			expiresIn: 10 * 60, // 10 minutes
			allowedAttempts: 5,
			disableSignUp: true, // only emails that staff added can log in
			storeOTP: 'hashed',
			// Better Auth requires a Promise-returning function here, but the send below is
			// intentionally not awaited (see comment below).
			// eslint-disable-next-line @typescript-eslint/require-await
			async sendVerificationOTP({ email, otp, type }) {
				if (type !== 'sign-in') return; // we only use sign-in codes
				// Better Auth does NOT send email itself: we do. Not awaited, as the Better Auth docs
				// recommend, so response time doesn't reveal whether the email exists.
				void resend.emails
					.send({
						from: 'Grupos de Conexión <codigos@grupos.app>',
						to: email,
						subject: `Tu código para entrar: ${otp}`,
						text: `Tu código es ${otp}. Vence en 10 minutos. Si no lo pediste, ignora este correo.`
					})
					.catch((err) => console.error('otp email failed', err)); // reported to Sentry
			}
		}),
		sveltekitCookies(getRequestEvent) // keep LAST: lets server-side auth.api calls set cookies
	]
});

export type Session = typeof auth.$Infer.Session;
