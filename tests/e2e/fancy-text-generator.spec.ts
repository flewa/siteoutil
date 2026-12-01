import { expect, test } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/fancy-text-generator/';
const FR = '/fr/generateur-police-stylee/';

test.beforeEach(async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

const row = (page: import('@playwright/test').Page, style: string) => page.locator(`[data-style="${style}"]`);

test('shows a sample until you type, then every style of your text', async ({ page }) => {
  await page.goto(EN);
  await expect(page.locator('[data-ft-list] li')).toHaveCount(23);
  await expect(row(page, 'bold').locator('[data-ft-out]')).toHaveClass(/is-sample/);
  await page.locator('#ft-text').fill('Hello 2026');
  const bold = row(page, 'bold').locator('[data-ft-out]');
  await expect(bold).not.toHaveClass(/is-sample/);
  const codes = await bold.evaluate((el) => Array.from(el.textContent!, (c) => c.codePointAt(0)!.toString(16)));
  expect(codes).toEqual(['1d407', '1d41e', '1d425', '1d425', '1d428', '20', '1d7d0', '1d7ce', '1d7d0', '1d7d4']);
  await expect(row(page, 'upsideDown').locator('[data-ft-out]')).toHaveText(/^.+ollǝH$/);
});

test('copy puts the styled text in the clipboard and says so', async ({ page }) => {
  await page.goto(EN);
  await page.locator('#ft-text').fill('Hi');
  const button = row(page, 'script').getByRole('button', { name: 'Copy script text' });
  await button.click();
  await expect(button).toHaveText('Copied');
  await expect(page.locator('#announcer')).toHaveText('Script text copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ℋ𝒾');
  await expect(button).toHaveText('Copy', { timeout: 4000 });
});

test('accents are kept, and partial styles are flagged', async ({ page }) => {
  await page.goto(FR);
  await page.locator('#ft-text').fill('Été');
  await expect(row(page, 'bold').locator('[data-ft-out]')).not.toHaveClass(/is-sample/);
  const out = await row(page, 'bold').locator('[data-ft-out]').textContent();
  expect(out!.normalize('NFD').match(/\p{M}/gu)).toHaveLength(2);
  await expect(row(page, 'bold').locator('[data-ft-partial]')).toBeHidden();
  await page.locator('#ft-text').fill('quiz');
  await expect(row(page, 'superscript').locator('[data-ft-partial]')).toBeVisible();
  await expect(row(page, 'superscript').locator('[data-ft-partial]')).toHaveText('Certains caractères restent normaux dans ce style.');
  await expect(row(page, 'bold').getByRole('button')).toHaveAccessibleName('Copier le texte gras');
});

test('text is kept after a reload', async ({ page }) => {
  await page.goto(EN);
  await page.locator('#ft-text').fill('Keep me');
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.locator('#ft-text')).toHaveValue('Keep me');
  await expect(row(page, 'bold').locator('[data-ft-out]')).not.toHaveClass(/is-sample/);
});

test('accessibility: axe in both themes, targets, 320 px', async ({ page }) => {
  await page.goto(EN);
  await page.locator('#ft-text').fill('A fairly long name to test wrapping on small screens');
  await expectNoA11yViolations(page);
  await expectTargetSizes(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalOverflow(page);
});
