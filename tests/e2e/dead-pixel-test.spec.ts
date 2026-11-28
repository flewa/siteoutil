import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/dead-pixel-test/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

const overlay = (page: Page) => page.getByRole('dialog');
const bg = (page: Page) => overlay(page).evaluate((el) => getComputedStyle(el).backgroundColor);

test('lancer le test : noir en plein écran, couleurs au clavier et au clic, Échap rend le focus', async ({ page }) => {
  await page.goto(EN);
  const start = page.getByRole('button', { name: 'Start the test' });
  await start.click();
  await expect(overlay(page)).toBeVisible();
  await expect(overlay(page)).toHaveAccessibleName('Screen test: Black');
  expect(await bg(page)).toBe('rgb(0, 0, 0)');
  await page.keyboard.press('ArrowRight');
  expect(await bg(page)).toBe('rgb(255, 255, 255)');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(overlay(page)).toHaveAccessibleName('Screen test: Gray');
  // Clic sur la couleur (commandes visibles) → couleur suivante.
  await overlay(page).click({ position: { x: 20, y: 20 } });
  await expect(overlay(page)).toHaveAccessibleName('Screen test: Black');
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toBeHidden();
  await expect(start).toBeFocused();
});

test('ouvrir directement une couleur', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('button', { name: 'Blue', exact: true }).click();
  await expect(overlay(page)).toHaveAccessibleName('Screen test: Blue');
  expect(await bg(page)).toBe('rgb(0, 0, 255)');
  await expect(page.getByText('Blue (5 of 9)')).toBeVisible();
  // Le changement de couleur est annoncé aux lecteurs d'écran.
  await expect(page.locator('[data-pix-pos]')).toHaveAttribute('aria-live', 'polite');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-pix-pos]')).toHaveText('Cyan (6 of 9)');
});

test('commandes masquées : le premier appui les montre sans changer de couleur, Terminer ferme', async ({ page }) => {
  await page.clock.install();
  await page.goto(EN);
  await page.getByRole('button', { name: 'Start the test' }).click();
  await page.clock.runFor(3000);
  await expect(overlay(page)).toHaveClass(/is-idle/);
  // Un appui au doigt (sans mouvement de souris avant).
  await overlay(page).dispatchEvent('click');
  await expect(overlay(page)).not.toHaveClass(/is-idle/);
  await expect(overlay(page)).toHaveAccessibleName('Screen test: Black');
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(overlay(page)).toBeHidden();
});

test('la page derrière est inerte pendant le test', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('button', { name: 'Start the test' }).click();
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  // Le focus reste dans l'écran plein (boutons de la barre), jamais sur la page.
  const inOverlay = await page.evaluate(() => document.querySelector('[data-pix-overlay]')!.contains(document.activeElement));
  expect(inOverlay).toBe(true);
});

test('réparateur : avertissement, carré visible et déplaçable au clavier, Échap arrête', async ({ page }) => {
  await page.goto(EN);
  await expect(page.getByText('Warning: the square flashes.')).toBeVisible();
  const fixer = page.getByRole('button', { name: 'Start the fixer' });
  // L'avertissement est lu avec le bouton.
  await expect(fixer).toHaveAccessibleDescription(/Warning: the square flashes\./);
  await fixer.click();
  const square = page.getByRole('img', { name: 'Flashing square' });
  await expect(square).toBeVisible();
  const before = await square.boundingBox();
  expect(before!.width).toBe(64);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  const after = await square.boundingBox();
  expect(Math.round(after!.x - before!.x)).toBe(10);
  expect(Math.round(after!.y - before!.y)).toBe(1);
  // Le carré change de couleur à chaque image.
  const colors = new Set<string>();
  for (let i = 0; i < 5; i++) {
    colors.add(await square.evaluate((el) => getComputedStyle(el).backgroundColor));
    await page.waitForTimeout(30);
  }
  expect(colors.size).toBeGreaterThan(1);
  await page.keyboard.press('Escape');
  await expect(square).toBeHidden();
  await expect(fixer).toBeFocused();
});

test('réparateur : le carré se déplace au glisser', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('button', { name: 'Start the fixer' }).click();
  const square = page.getByRole('img', { name: 'Flashing square' });
  const box = (await square.boundingBox())!;
  await page.mouse.move(box.x + 32, box.y + 32);
  await page.mouse.down();
  await page.mouse.move(box.x + 32 - 100, box.y + 32 - 50, { steps: 5 });
  await page.mouse.up();
  const moved = (await square.boundingBox())!;
  expect(Math.round(box.x - moved.x)).toBe(100);
  expect(Math.round(box.y - moved.y)).toBe(50);
});

for (const path of [EN, '/fr/test-pixels-morts/']) {
  test(`${path} : accessibilité (page et plein écran), 320 px, cibles ≥ 24 px`, async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.locator('[data-pix-start]')).toBeInViewport({ ratio: 1 });
      await expectNoA11yViolations(page);
    }
    await page.locator('[data-pix-start]').click();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 320, height: 640 });
    await expectNoHorizontalOverflow(page);
    await expectTargetSizes(page);
  });
}

test('fermer ne rend actifs que les éléments que l’outil avait rendus inertes', async ({ page }) => {
  await page.goto(EN);
  await page.evaluate(() => {
    const extra = document.createElement('div');
    extra.id = 'already-inert';
    extra.inert = true;
    document.body.append(extra);
  });
  await page.getByRole('button', { name: 'Start the test' }).click();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => document.getElementById('already-inert')!.inert)).toBe(true);
  expect(await page.evaluate(() => document.querySelector('main')!.inert)).toBe(false);
});
