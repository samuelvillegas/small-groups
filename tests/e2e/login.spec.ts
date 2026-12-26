// M0-27: log in with a code (doc 06 §1 — "login with a code, Resend
// mocked"). Drives the real /entrar → /entrar/codigo flow end to end
// against the real DB and Better Auth; only the outgoing email is faked
// (tests/e2e/mock-resend-server.ts, wired in via RESEND_BASE_URL in
// playwright.config.ts). See that file and global-setup.ts for how the
// admin and the OTP retrieval are set up.
//
// Run sequentially (playwright.config.ts: fullyParallel: false, workers: 1)
// because Better Auth rate-limits `/email-otp/send-verification-otp` to 1
// call per minute per IP (auth.ts): a second call within that window is
// silently swallowed by the app (`catch {}` in both +page.server.ts
// actions) and never reaches the mock, but the OTP already captured for
// this email is still the one Better Auth has stored and still valid, so
// reusing it is correct, not a workaround.
import { expect, test } from '@playwright/test';
import { E2E_ADMIN_EMAIL, MOCK_RESEND_BASE_URL } from './mock-resend.js';

async function waitForOtp(email: string): Promise<string> {
	let otp: string | null = null;
	await expect
		.poll(
			async () => {
				const res = await fetch(`${MOCK_RESEND_BASE_URL}/otp?email=${encodeURIComponent(email)}`);
				const body = (await res.json()) as { otp: string | null };
				otp = body.otp;
				return otp;
			},
			{ message: 'waiting for the mock Resend server to receive the login code', timeout: 15_000 }
		)
		.not.toBeNull();
	return otp!;
}

test.describe('log in with a code', () => {
	test('correct code logs the admin in', async ({ page }) => {
		await page.goto('/');
		await page.getByLabel('Correo').fill(E2E_ADMIN_EMAIL);
		await page.getByRole('button', { name: 'Continuar' }).click();

		await expect(page).toHaveURL(/\/entrar\/codigo\?email=/);
		await expect(page.getByText(E2E_ADMIN_EMAIL)).toBeVisible();

		const otp = await waitForOtp(E2E_ADMIN_EMAIL);
		for (let i = 0; i < otp.length; i++) {
			await page.getByLabel(`Dígito ${i + 1} del código`).fill(otp[i]!);
		}
		await page.getByRole('button', { name: 'Entrar' }).click();

		// #21 (post-login routing to admin/grupos, grupo, or Sin acceso) hasn't
		// landed yet; +page.server.ts still redirects every successful
		// verification to "/". Revisit this assertion once #21 merges.
		await expect(page).toHaveURL('/');
	});

	test('wrong code shows "Código incorrecto o vencido"', async ({ page }) => {
		await page.goto('/');
		await page.getByLabel('Correo').fill(E2E_ADMIN_EMAIL);
		await page.getByRole('button', { name: 'Continuar' }).click();

		await expect(page).toHaveURL(/\/entrar\/codigo\?email=/);

		const wrongDigits = '000000';
		for (let i = 0; i < wrongDigits.length; i++) {
			await page.getByLabel(`Dígito ${i + 1} del código`).fill(wrongDigits[i]!);
		}
		await page.getByRole('button', { name: 'Entrar' }).click();

		await expect(page.getByRole('alert')).toHaveText('Código incorrecto o vencido');
		await expect(page).toHaveURL(/\/entrar\/codigo\?email=/);
	});
});
