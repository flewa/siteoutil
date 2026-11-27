import { expect, test } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

for (const lang of ['en', 'fr'] as const) {
  test(`accueil ${lang} : accessible, sans débordement, cibles ≥ 24 px`, async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(`/${lang}/`);
      await expect(page.locator('h1')).toHaveCount(1);
      await expectNoA11yViolations(page);
    }
    await page.setViewportSize({ width: 320, height: 640 });
    await expectNoHorizontalOverflow(page);
    await expectTargetSizes(page);
  });
}

test('le sélecteur de langue mène à la même page dans l’autre langue', async ({ page }) => {
  await page.goto('/en/qr-code-generator/');
  await page.getByRole('link', { name: 'FR – Français' }).click();
  await expect(page).toHaveURL(/\/fr\/generateur-qr-code\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});

test('la suggestion de langue apparaît pour un navigateur en français, et se ferme', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'fr-FR' });
  const page = await context.newPage();
  await page.goto('/en/');
  const banner = page.locator('[data-lang-suggest="fr"]');
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Fermer' }).click();
  await expect(banner).toBeHidden();
  await page.reload();
  await expect(banner).toBeHidden();
  await context.close();
});

test('page 404 en deux langues, non indexée', async ({ page }) => {
  const res = await page.goto('/en/does-not-exist/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('link', { name: 'Voir tous les outils' })).toBeVisible();
});
