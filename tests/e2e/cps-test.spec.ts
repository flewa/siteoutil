import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/cps-test/';
const FR = '/fr/test-cps/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

/** Horloge simulée et arrêtée : seul runFor fait avancer le temps (sinon le temps réel des clics s'ajoute). */
async function frozenClock(page: Page, url: string) {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.goto(url);
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
}

const area = (page: Page) => page.locator('[data-cps-area]');
const stat = (page: Page, name: string) => page.locator(`[data-stat="${name}"]`);

async function clicks(page: Page, n: number, gap = 100) {
  for (let i = 0; i < n; i++) {
    await area(page).click();
    if (gap) await page.clock.runFor(gap);
  }
}

test('5 s : départ au premier clic, résultat, verrou puis relance', async ({ page }) => {
  await frozenClock(page, EN);
  await expect(stat(page, 'time')).toHaveText('5.0 s');
  await expect(area(page)).toContainText('Click here to start');

  await clicks(page, 20, 200); // 20 clics en 4 s
  await expect(stat(page, 'clicks')).toHaveText('20');
  await expect(page.locator('[data-cps]')).toHaveAttribute('data-state', 'running');

  await page.clock.runFor(1100);
  await expect(page.locator('[data-cps]')).toHaveAttribute('data-state', 'locked');
  await expect(stat(page, 'time')).toHaveText('0.0 s');
  await expect(page.locator('[data-cps-score]')).toHaveText('4 clicks per second');
  await expect(page.locator('[data-cps-line]')).toHaveText('20 clicks in 5 seconds.');
  await expect(page.locator('[data-cps-rating]')).toHaveText('Below the usual range for 5 seconds (4.5 to 6.5 CPS).');
  await expect(page.locator('[data-cps-best]')).toHaveText('First result, saved as your best for 5 seconds.');
  await expect(page.locator('#announcer')).toContainText('4 clicks per second');
  await expect(page.locator('[data-cps-bars] span')).toHaveCount(5);
  await expect(page.locator('[data-cps-spread]')).toHaveText('Fastest second: 5 clicks. Slowest: 0 clicks.');

  // Pendant le verrou, un clic ne relance rien.
  await area(page).click();
  await expect(page.locator('[data-cps]')).toHaveAttribute('data-state', 'locked');
  await page.clock.runFor(1000);
  await expect(area(page)).toContainText('Click to start again');

  // Relance : 35 clics → nouveau record.
  await clicks(page, 35, 120);
  await page.clock.runFor(1000);
  await expect(page.locator('[data-cps-score]')).toHaveText('7 clicks per second');
  await expect(page.locator('[data-cps-rating]')).toContainText('Above the usual range');
  await expect(page.locator('[data-cps-best]')).toHaveText('New personal best for 5 seconds!');
});

test('clic droit, clic du milieu, Espace et Entrée comptent ; une touche maintenue compte une fois', async ({ page }) => {
  await page.goto(EN);
  await area(page).click({ button: 'right' });
  await area(page).click({ button: 'right' });
  await area(page).click({ button: 'middle' });
  await area(page).click();
  await expect(stat(page, 'clicks')).toHaveText('4');
  await area(page).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(stat(page, 'clicks')).toHaveText('6');
  // Maintien : keydown répétés sans keyup.
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(stat(page, 'clicks')).toHaveText('7');
});

test('activation sans souris ni clavier (lecteur d’écran) compte un clic', async ({ page }) => {
  await page.goto(EN);
  await area(page).dispatchEvent('click', { detail: 0 });
  await expect(stat(page, 'clicks')).toHaveText('1');
});

test('Échap arrête le test ; changer de durée remet à zéro et est mémorisé', async ({ page }) => {
  await page.goto(EN);
  await clicks(page, 3, 0);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-cps]')).toHaveAttribute('data-state', 'idle');
  await expect(stat(page, 'clicks')).toHaveText('0');
  await expect(page.locator('#announcer')).toHaveText('Test stopped.');

  await page.getByRole('radio', { name: '10 seconds' }).check({ force: true });
  await expect(stat(page, 'time')).toHaveText('10.0 s');
  await page.reload();
  await expect(page.getByRole('radio', { name: '10 seconds' })).toBeChecked();
  await expect(stat(page, 'time')).toHaveText('10.0 s');
});

test('1 s : pas de graphique de régularité ; effacer les records', async ({ page }) => {
  await frozenClock(page, EN);
  await page.getByRole('radio', { name: '1 second', exact: true }).check({ force: true });
  await clicks(page, 6, 100);
  await page.clock.runFor(1000);
  await expect(page.locator('[data-cps-score]')).toHaveText('6 clicks per second');
  await expect(page.locator('[data-cps-line]')).toHaveText('6 clicks in 1 second.');
  await expect(page.locator('[data-cps-regularity]')).toBeHidden();

  const clear = page.getByRole('button', { name: 'Clear personal bests' });
  await clear.click();
  await page.clock.runFor(50); // l'annonce est écrite à l'image suivante
  await expect(clear).toBeHidden();
  await expect(area(page)).toBeFocused();
  await expect(page.locator('#announcer')).toHaveText('Personal bests cleared.');
  expect(await page.evaluate(() => localStorage.getItem('cps-test:bests'))).toBeNull();
});

test('record gardé entre deux visites ; données stockées invalides ignorées', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('cps-test:bests', '{"5":9,"2":50}');
      localStorage.setItem('cps-test:duration', '7');
      sessionStorage.setItem('seeded', '1');
    }
  });
  await frozenClock(page, EN);
  await expect(page.getByRole('radio', { name: '5 seconds' })).toBeChecked();
  await clicks(page, 25, 150);
  await page.clock.runFor(2000);
  await expect(page.locator('[data-cps-best]')).toHaveText('Your best for 5 seconds: 9 CPS.');
});

test('version française : nombres et pluriels', async ({ page }) => {
  await frozenClock(page, FR);
  await expect(stat(page, 'time')).toHaveText('5,0 s');
  await page.getByRole('radio', { name: '1 seconde', exact: true }).check({ force: true });
  await clicks(page, 1, 0);
  await page.clock.runFor(1100);
  await expect(page.locator('[data-cps-score]')).toHaveText('1 clic par seconde');
  await expect(page.locator('[data-cps-line]')).toHaveText('1 clic en 1 seconde.');
  await expect(page.locator('[data-cps-rating]')).toHaveText('Sous la plage habituelle sur 1 seconde (5 à 8 CPS).');
});

for (const [url, scheme] of [[EN, 'light'], [FR, 'dark']] as const) {
  test(`accessibilité (axe) au repos et après un résultat : ${url} ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    // Horloge réelle : axe a besoin de ses minuteries. Test d'une seconde.
    await page.goto(url);
    await expectNoA11yViolations(page);
    await page.locator('input[value="1"]').check({ force: true });
    for (let i = 0; i < 4; i++) await area(page).click();
    await expect(page.locator('[data-cps-result]')).toBeVisible();
    // Le résultat est aussi lu aux lecteurs d'écran.
    await expect(page.locator('#announcer')).toContainText('CPS');
    await expectNoA11yViolations(page);
    await expectTargetSizes(page);
  });
}

test('zone de clic visible sans défiler, pas de débordement à 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(EN);
  await expectNoHorizontalOverflow(page);
  const box = await area(page).boundingBox();
  expect(box).not.toBeNull();
  // Au moins la moitié haute de la zone est visible au chargement.
  expect(box!.y + box!.height / 2).toBeLessThanOrEqual(640);
});

test('clavier seul : Tab jusqu’aux durées, flèches, puis la zone de clic', async ({ page }) => {
  await page.goto(EN);
  await page.locator('input[value="5"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('input[value="10"]')).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(area(page)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(stat(page, 'clicks')).toHaveText('1');
  const outline = await area(page).evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe('solid');
});

test('changer de durée pendant un test l’annule', async ({ page }) => {
  await page.goto(EN);
  await clicks(page, 3, 0);
  await page.getByRole('radio', { name: '30 seconds' }).check({ force: true });
  await expect(page.locator('[data-cps]')).toHaveAttribute('data-state', 'idle');
  await expect(stat(page, 'clicks')).toHaveText('0');
  await expect(stat(page, 'time')).toHaveText('30.0 s');
});

test('stockage bloqué : le test fonctionne quand même', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error('blocked');
    };
    Storage.prototype.setItem = () => {
      throw new Error('blocked');
    };
  });
  await frozenClock(page, EN);
  await clicks(page, 5, 100);
  await page.clock.runFor(5000);
  await expect(page.locator('[data-cps-score]')).toHaveText('1 click per second');
});

test.describe('écran tactile', () => {
  test.use({ hasTouch: true });

  test('un appui compte une seule fois', async ({ page }) => {
    await page.goto(EN);
    const box = (await area(page).boundingBox())!;
    for (let i = 0; i < 3; i++) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(stat(page, 'clicks')).toHaveText('3');
  });
});
