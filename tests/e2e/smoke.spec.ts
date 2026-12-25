import { expect, test } from '@playwright/test';

test('homepage renders the heading', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Grupos de Conexión' })).toBeVisible();
});
