// Minimal Better Auth config (M0-12): just enough for the CLI to introspect and generate
// auth-schema.ts (doc 03 §4.1). The real login flow (OTP sending via Resend) is issue #17/#18.
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { emailOTP } from 'better-auth/plugins';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { db } from './db';
import * as authSchema from './db/auth-schema';

export const auth = betterAuth({
	baseURL: env.ORIGIN, // e.g. https://grupos.app
	secret: env.BETTER_AUTH_SECRET, // openssl rand -base64 32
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
			async sendVerificationOTP({ email, otp, type }) {
				if (type !== 'sign-in') return; // we only use sign-in codes
				// Stub: actual sending via Resend is issue #18.
				await Promise.resolve(console.log(`[auth] OTP for ${email}: ${otp}`));
			}
		}),
		sveltekitCookies(getRequestEvent) // keep LAST: lets server-side auth.api calls set cookies
	]
});

export type Session = typeof auth.$Infer.Session;
