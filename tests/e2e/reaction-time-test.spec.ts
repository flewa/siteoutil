import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes, frozenClock } from './helpers';

const EN = '/en/reaction-time-test/';
const FR = '/fr/test-temps-de-reaction/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    // Attente toujours au minimum (2 s) : le test reste déterministe.
    Math.random = () => 0;
  });
});

const stage = (page: Page) => page.locator('[data-rt-stage]');
const root = (page: Page) => page.locator('[data-rt]');
const stat = (page: Page, name: string) => page.locator(`[data-stat="${name}"]`);

/** Un essai complet : départ, attente de 2 s, signal, réponse après `reaction` ms. */
async function attempt(page: Page, reaction: number) {
  await stage(page).click();
  await page.clock.runFor(2000);
  await expect(root(page)).toHaveAttribute('data-state', 'go');
  await page.clock.runFor(reaction);
  await stage(page).click();
}

/** Valeur en ms d'un texte « 1,234 ms ». */
const msOf = async (page: Page, name: string) => Number((await stat(page, name).textContent())!.replace(/[^\d]/g, ''));

test('série de 5 essais : résultat, verrou, puis nouvelle série', async ({ page }) => {
  await frozenClock(page, EN);
  await expect(stage(page)).toContainText('Click here to start');
  await expect(stat(page, 'attempt')).toHaveText('1 / 5');

  await attempt(page, 250);
  await expect(root(page)).toHaveAttribute('data-state', 'recorded');
  await expect(stat(page, 'attempt')).toHaveText('1 / 5');
  const first = await msOf(page, 'last');
  // Le chrono part de l'image où le vert s'affiche : au plus une image (≈ 16 ms) de moins.
  expect(first).toBeGreaterThanOrEqual(230);
  expect(first).toBeLessThanOrEqual(250);

  for (const r of [350, 400, 350, 400]) await attempt(page, r);
  await expect(root(page)).toHaveAttribute('data-state', 'locked');
  await expect(page.locator('[data-rt-attempts] li')).toHaveCount(5);
  await expect(page.locator('[data-rt-score]')).toHaveText(/^Average: \d+ ms$/);
  await expect(page.locator('[data-rt-rating]')).toContainText('Slower than most people');
  await expect(page.locator('[data-rt-best]')).toHaveText('First result, saved as your best average.');
  await page.clock.runFor(50);
  await expect(page.locator('#announcer')).toContainText('Average:');

  // Verrou : un clic juste après la série ne relance rien.
  await stage(page).click();
  await expect(root(page)).toHaveAttribute('data-state', 'locked');
  await page.clock.runFor(800);
  await expect(stage(page)).toContainText('Click to start again');

  // Nouvelle série plus rapide → nouvelle meilleure moyenne.
  for (let i = 0; i < 5; i++) await attempt(page, 180);
  await expect(page.locator('[data-rt-rating]')).toContainText('Faster than most people');
  await expect(page.locator('[data-rt-best]')).toHaveText('New best average!');
});

test('clic trop tôt : signalé, annoncé, l’essai est repris', async ({ page }) => {
  await frozenClock(page, EN);
  await stage(page).click();
  await page.clock.runFor(1000);
  await stage(page).click();
  await expect(root(page)).toHaveAttribute('data-state', 'tooSoon');
  await expect(stage(page)).toContainText('Too soon!');
  await page.clock.runFor(50);
  await expect(page.locator('#announcer')).toHaveText('Too soon. Click to try again.');
  // Le signal prévu ne s'affiche plus.
  await page.clock.runFor(3000);
  await expect(root(page)).toHaveAttribute('data-state', 'tooSoon');
  await attempt(page, 300);
  await expect(stat(page, 'attempt')).toHaveText('1 / 5');
  await expect(stat(page, 'last')).not.toHaveText('—');
});

test('clavier : Espace et Entrée ; Échap arrête la série', async ({ page }) => {
  await frozenClock(page, EN);
  await stage(page).focus();
  await page.keyboard.press('Space');
  await page.clock.runFor(2000);
  await expect(root(page)).toHaveAttribute('data-state', 'go');
  await page.clock.runFor(220);
  await page.keyboard.press('Enter');
  await expect(root(page)).toHaveAttribute('data-state', 'recorded');
  await page.keyboard.press('Escape');
  await expect(root(page)).toHaveAttribute('data-state', 'idle');
  await expect(stat(page, 'last')).toHaveText('—');
  await page.clock.runFor(50);
  await expect(page.locator('#announcer')).toHaveText('Test stopped.');
});

test('page masquée pendant l’attente : essai mis en pause', async ({ page }) => {
  await frozenClock(page, EN);
  await stage(page).click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(root(page)).toHaveAttribute('data-state', 'paused');
  await page.clock.runFor(5000);
  await expect(root(page)).toHaveAttribute('data-state', 'paused');
  await stage(page).click();
  await expect(root(page)).toHaveAttribute('data-state', 'waiting');
});

test('meilleure moyenne gardée, valeur stockée invalide ignorée, effacement', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('reaction-time:best', 'abc');
      sessionStorage.setItem('seeded', '1');
    }
  });
  await frozenClock(page, EN);
  await expect(page.getByRole('button', { name: 'Clear best average' })).toBeHidden();
  for (let i = 0; i < 5; i++) await attempt(page, 260);
  await expect(page.locator('[data-rt-best]')).toHaveText('First result, saved as your best average.');
  const clear = page.getByRole('button', { name: 'Clear best average' });
  await clear.click();
  await page.clock.runFor(50);
  await expect(clear).toBeHidden();
  await expect(stage(page)).toBeFocused();
  await expect(page.locator('#announcer')).toHaveText('Best average cleared.');
  expect(await page.evaluate(() => localStorage.getItem('reaction-time:best'))).toBeNull();
});

test('écran tactile : un appui compte une seule fois', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    Math.random = () => 0;
  });
  await frozenClock(page, EN);
  const box = (await stage(page).boundingBox())!;
  const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await tap();
  await expect(root(page)).toHaveAttribute('data-state', 'waiting');
  await page.clock.runFor(2000);
  await page.clock.runFor(240);
  await tap();
  // Un double comptage aurait relancé l'attente (état waiting) au lieu d'afficher le temps.
  await expect(root(page)).toHaveAttribute('data-state', 'recorded');
  await context.close();
});

test('version française : textes et nombres', async ({ page }) => {
  await frozenClock(page, FR);
  await expect(stage(page)).toContainText('Cliquez ici pour commencer');
  await stage(page).click();
  await expect(stage(page)).toContainText('Attendez le vert…');
  await page.clock.runFor(2000);
  await expect(stage(page)).toContainText('Cliquez !');
  for (let i = 0; i < 5; i++) {
    if (i > 0) await stage(page).click();
    if (i > 0) await page.clock.runFor(2000);
    await page.clock.runFor(300);
    await stage(page).click();
  }
  await expect(page.locator('[data-rt-score]')).toHaveText(/^Moyenne : \d+ ms$/);
  await expect(page.locator('[data-rt-attempts] li').first()).toHaveText(/^Essai 1 : \d+ ms$/);
});

for (const [url, scheme] of [[EN, 'light'], [FR, 'dark']] as const) {
  test(`accessibilité (axe) : attente, signal, résultat — ${url} ${scheme}`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme: scheme });
    // Horloge réelle : axe a besoin de ses minuteries.
    await page.goto(url);
    await expectNoA11yViolations(page);
    await stage(page).click();
    await expect(root(page)).toHaveAttribute('data-state', 'waiting');
    await expectNoA11yViolations(page);
    for (let i = 0; i < 5; i++) {
      if (i > 0) await stage(page).click();
      await expect(root(page)).toHaveAttribute('data-state', 'go', { timeout: 6000 });
      if (i === 0) await expectNoA11yViolations(page);
      await stage(page).click();
    }
    await expect(page.locator('[data-rt-result]')).toBeVisible();
    await expectNoA11yViolations(page);
    await expectTargetSizes(page);
  });
}

test('zone visible sans défiler, pas de débordement à 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(EN);
  await expectNoHorizontalOverflow(page);
  const box = (await stage(page).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(640);
});

test('signal annoncé aux lecteurs d’écran ; meilleure moyenne conservée si la série est plus lente', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('reaction-time:best', '150');
      sessionStorage.setItem('seeded', '1');
    }
  });
  await frozenClock(page, EN);
  await stage(page).click();
  await page.clock.runFor(2000);
  await page.clock.runFor(50);
  await expect(page.locator('#announcer')).toHaveText('Click!');
  await stage(page).click();
  for (let i = 0; i < 4; i++) await attempt(page, 250);
  await expect(page.locator('[data-rt-best]')).toHaveText('Your best average: 150 ms.');
});
