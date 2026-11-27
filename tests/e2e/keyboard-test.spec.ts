import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/keyboard-test/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    // Disposition fixée : le résultat ne dépend pas du clavier de la machine de test.
    localStorage.setItem('keyboard-test-prefs', JSON.stringify({ layout: 'us', numpad: true }));
  });
});

const key = (page: Page, code: string) => page.locator(`.kb-key[data-code="${code}"]`).first();
const stat = (page: Page, name: string) => page.locator(`[data-stat="${name}"]`);

for (const p of [
  { path: EN, area: 'Keyboard test area', tested: 'Keys tested' },
  { path: '/fr/test-clavier/', area: 'Zone de test du clavier', tested: 'Touches testées' },
]) {
  test(`${p.path} : clavier et compteur visibles sans défiler`, async ({ page }) => {
    await page.goto(p.path);
    await expect(page.getByRole('application', { name: p.area })).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(p.tested)).toBeInViewport();
  });

  test(`${p.path} : accessibilité WCAG 2.2 AA, clair et sombre`, async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(p.path);
      await page.getByRole('application').click();
      await page.keyboard.press('KeyA');
      await page.locator('.kbt__untested summary').click();
      await expectNoA11yViolations(page);
    }
  });

  test(`${p.path} : 320 px sans débordement, cibles ≥ 24 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(p.path);
    await expectNoHorizontalOverflow(page);
    await expectTargetSizes(page);
  });
}

test('une touche appuyée s’allume, reste testée et met à jour les compteurs', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('application').click();
  await page.keyboard.down('KeyA');
  await expect(key(page, 'KeyA')).toHaveClass(/is-down/);
  await page.keyboard.up('KeyA');
  await expect(key(page, 'KeyA')).toHaveClass(/is-tested/);
  await expect(key(page, 'KeyA')).not.toHaveClass(/is-down/);
  await expect(stat(page, 'tested')).toHaveText('1 / 104');
  await expect(page.locator('[data-last="code"]')).toHaveText('KeyA');
  await expect(page.locator('[data-last="key"]')).toHaveText('a');
});

test('dans la zone, Tab est capté ; 3 × Échap rendent le focus', async ({ page }) => {
  const area = page.getByRole('application');
  await page.goto(EN);
  await area.click();
  await page.keyboard.press('Tab');
  await expect(area).toBeFocused();
  await expect(key(page, 'Tab')).toHaveClass(/is-tested/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(area).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Reset test' })).toBeFocused();
});

test('hors de la zone, Tab navigue normalement et ne reste pas enfoncé', async ({ page }) => {
  await page.goto(EN);
  await page.locator('h1').click();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('application')).not.toBeFocused();
  await expect(key(page, 'Tab')).toHaveClass(/is-tested/);
  await expect(key(page, 'Tab')).not.toHaveClass(/is-down/);
});

test('hors de la zone, Espace fait défiler la page (clavier utilisable normalement)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto(EN);
  await page.locator('h1').click();
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(key(page, 'Space')).toHaveClass(/is-tested/);
});

test('ghosting : touches tenues en même temps', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('application').click();
  for (const k of ['KeyW', 'KeyA', 'KeyD', 'Space']) await page.keyboard.down(k);
  await expect(stat(page, 'max')).toHaveText('4');
  for (const k of ['KeyW', 'KeyA', 'KeyD', 'Space']) await page.keyboard.up(k);
});

test('double frappe : un second appui immédiat est signalé', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('application').click();
  // Appui, relâchement, nouvel appui dans la même milliseconde : impossible pour un doigt.
  await page.evaluate(() => {
    const send = (type: string) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyE', key: 'e', bubbles: true }));
    send('keydown');
    send('keyup');
    send('keydown');
    send('keyup');
  });
  await expect(stat(page, 'chatter')).toHaveText('1');
  await expect(key(page, 'KeyE')).toHaveClass(/is-chatter/);
  await expect(page.getByRole('status').filter({ hasText: 'sent two presses' })).toBeVisible();
});

test('changer de disposition et masquer le pavé numérique', async ({ page }) => {
  await page.goto(EN);
  await page.getByLabel('Layout').selectOption('de');
  await expect(key(page, 'KeyY')).toHaveText('Z');
  await expect(key(page, 'IntlBackslash')).toBeVisible();
  await page.getByLabel('Numeric keypad').uncheck();
  await expect(key(page, 'Numpad1')).toHaveCount(0);
  await expect(stat(page, 'tested')).toHaveText('0 / 88');
});

test('réinitialiser efface les résultats', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('application').click();
  await page.keyboard.press('KeyQ');
  await expect(stat(page, 'tested')).toHaveText('1 / 104');
  await page.getByRole('button', { name: 'Reset test' }).click();
  await expect(stat(page, 'tested')).toHaveText('0 / 104');
  await expect(key(page, 'KeyQ')).not.toHaveClass(/is-tested/);
});

test('liste des touches non testées', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('application').click();
  await page.keyboard.press('KeyZ');
  await page.locator('.kbt__untested summary').click();
  await expect(page.locator('.kbt__untested summary')).toHaveText('Keys not pressed yet (103)');
  await expect(page.locator('[data-kbt-untested] li').filter({ hasText: 'KeyZ' })).toHaveCount(0);
  await expect(page.locator('[data-kbt-untested] li').filter({ hasText: 'KeyX' })).toHaveCount(1);
});
