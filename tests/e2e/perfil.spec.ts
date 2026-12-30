// M0-22 (doc 02 §3.0b, Perfil y sesiones): account info + sessions list +
// sign-out, driven end to end against the real DB and Better Auth, reusing
// the login flow proven out by login.spec.ts (#27) and the admin seeded by
// global-setup.ts.
import { expect, test } from '@playwright/test';
import { E2E_ADMIN_EMAIL, E2E_CHURCH_SLUG, MOCK_RESEND_BASE_URL } from './mock-resend.js';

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

async function logIn(page: import('@playwright/test').Page): Promise<void> {
	await page.goto('/');
	await page.getByLabel('Correo').fill(E2E_ADMIN_EMAIL);
	await page.getByRole('button', { name: 'Continuar' }).click();
	await expect(page).toHaveURL(/\/entrar\/codigo\?email=/);

	const otp = await waitForOtp(E2E_ADMIN_EMAIL);
	for (let i = 0; i < otp.length; i++) {
		await page.getByLabel(`Dígito ${i + 1} del código`).fill(otp[i]!);
	}
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(`/c/${E2E_CHURCH_SLUG}/admin/grupos`);
}

test.describe('Perfil y sesiones', () => {
	test('shows the real account info and an active session, and signs out', async ({ page }) => {
		await logIn(page);

		await page.goto(`/c/${E2E_CHURCH_SLUG}/perfil`);

		await expect(page.getByText(E2E_ADMIN_EMAIL)).toBeVisible();
		await expect(page.getByText('Admin', { exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Sesiones activas' })).toBeVisible();
		await expect(page.getByText('este dispositivo')).toBeVisible();

		await page.getByRole('button', { name: 'Cerrar sesión en todos los dispositivos' }).click();
		await expect(page.getByText('Cerraste sesión en los demás dispositivos.')).toBeVisible();
		// The current session is untouched: still on the same page, still logged in.
		await expect(page.getByText(E2E_ADMIN_EMAIL)).toBeVisible();

		await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
		await expect(page).toHaveURL('/');
	});
});
