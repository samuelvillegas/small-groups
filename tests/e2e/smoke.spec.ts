import { expect, test } from '@playwright/test';

test('homepage renders', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveTitle('Grupos de Conexión');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
