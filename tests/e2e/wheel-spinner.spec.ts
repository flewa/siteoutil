import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes, frozenClock } from './helpers';

const EN = '/en/wheel-spinner/';
const FR = '/fr/roue-aleatoire/';

/** Tirage contrôlé : chaque appel à crypto.getRandomValues prend la valeur suivante de window.__rand (0 sinon). */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    const w = window as unknown as { __rand: number[] };
    w.__rand = [];
    crypto.getRandomValues = (<T extends ArrayBufferView | null>(arr: T): T => {
      (arr as unknown as Uint32Array)[0] = w.__rand.shift() ?? 0;
      return arr;
    }) as typeof crypto.getRandomValues;
  });
});

const rand = (page: Page, values: number[]) => page.evaluate((v) => ((window as any).__rand = v), values);
const spinBtn = (page: Page) => page.locator('[data-wheel-spin]');
const entries = (page: Page) => page.getByLabel('Entries, one per line');
const winner = (page: Page) => page.locator('[data-wheel-winner]');

/** Élément sous le pointeur d'après la rotation réellement affichée. */
async function underPointer(page: Page): Promise<string> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-wheel-canvas]')!;
    const deg = Number(/rotate\(([-\d.e]+)deg\)/.exec(canvas.style.transform)?.[1] ?? 0);
    const list = (document.querySelector<HTMLTextAreaElement>('[data-wheel-entries]')!.value).split('\n').map((s) => s.trim()).filter(Boolean);
    const seg = 360 / list.length;
    const angle = (((-deg) % 360) + 360) % 360;
    return list[Math.floor(angle / seg)]!;
  });
}

test('rotation animée : verrouillage, résultat tiré au sort, historique, annonce', async ({ page }) => {
  await frozenClock(page, EN);
  await expect(page.locator('[data-wheel-count]')).toHaveText('6 entries');
  await rand(page, [2, 0x80000000]);
  await spinBtn(page).click();
  await expect(spinBtn(page)).toHaveText('Spinning…');
  await expect(spinBtn(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(entries(page)).toHaveJSProperty('readOnly', true);
  await expect(page.getByRole('button', { name: 'Shuffle' })).toHaveAttribute('aria-disabled', 'true');
  // Un second clic pendant la rotation ne relance rien.
  await page.locator('[data-wheel-canvas]').click();

  await page.clock.runFor(4600);
  await expect(winner(page)).toHaveText('Jordan');
  await expect(page.locator('[data-wheel-flash]')).toHaveText('Jordan');
  expect(await underPointer(page)).toBe('Jordan');
  await expect(spinBtn(page)).toHaveText('Spin the wheel');
  await expect(entries(page)).toHaveJSProperty('readOnly', false);
  await expect(page.locator('[data-wheel-history-list] li')).toHaveText(['Jordan']);
  await page.clock.runFor(50);
  await expect(page.locator('#announcer')).toHaveText('Result: Jordan.');
});

test('mouvement réduit : résultat immédiat ; clic sur la roue', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(EN);
  await rand(page, [5, 0]);
  await page.locator('[data-wheel-canvas]').click();
  await expect(winner(page)).toHaveText('Casey');
  expect(await underPointer(page)).toBe('Casey');
  // Deuxième tirage : la roue repart de sa position et désigne encore le bon élément.
  await rand(page, [0, 0xffffffff]);
  await spinBtn(page).click();
  await expect(winner(page)).toHaveText('Alex');
  expect(await underPointer(page)).toBe('Alex');
  await expect(page.locator('[data-wheel-history-list] li')).toHaveText(['Alex', 'Casey']);
});

test('retirer le résultat à la main ou automatiquement (option mémorisée)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(EN);
  await rand(page, [1, 0]);
  await spinBtn(page).click();
  await page.getByRole('button', { name: 'Remove from the list' }).click();
  await expect(entries(page)).toHaveValue('Alex\nJordan\nTaylor\nMorgan\nCasey');
  await expect(page.locator('[data-wheel-count]')).toHaveText('5 entries');
  await expect(spinBtn(page)).toBeFocused();
  await expect(page.locator('#announcer')).toHaveText('“Sam” removed from the list.');

  await page.getByLabel('Remove the result from the list after each spin').check();
  await rand(page, [0, 0]);
  await spinBtn(page).click();
  await expect(winner(page)).toHaveText('Alex');
  await expect(entries(page)).toHaveValue('Jordan\nTaylor\nMorgan\nCasey');
  await expect(page.getByRole('button', { name: 'Remove from the list' })).toBeHidden();

  await page.waitForTimeout(400); // enregistrement différé de la liste
  await page.reload();
  await expect(page.getByLabel('Remove the result from the list after each spin')).toBeChecked();
  await expect(entries(page)).toHaveValue('Jordan\nTaylor\nMorgan\nCasey');
});

test('liste vide ou à un élément : roue inactive et expliquée ; vider puis annuler', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('button', { name: 'Clear list' }).click();
  await expect(entries(page)).toHaveValue('');
  await expect(page.locator('[data-wheel-count]')).toHaveText('0 entries');
  await expect(page.locator('[data-wheel-canvas]')).toHaveAttribute('aria-label', 'Empty wheel');
  await expect(spinBtn(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#wheel-few')).toBeVisible();
  await expect(spinBtn(page)).toHaveAccessibleDescription('Add at least 2 entries to spin the wheel.');
  await expect(page.locator('#announcer')).toHaveText('List cleared.');
  await spinBtn(page).click({ force: true });
  await expect(page.locator('[data-wheel-result]')).toBeHidden();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('[data-wheel-count]')).toHaveText('6 entries');
  await expect(entries(page)).toBeFocused();
  await expect(spinBtn(page)).toHaveAttribute('aria-disabled', 'false');
  await expect(spinBtn(page)).not.toHaveAttribute('aria-describedby', /./);

  await entries(page).fill('Only one');
  await expect(page.locator('[data-wheel-count]')).toHaveText('1 entry');
  await expect(spinBtn(page)).toHaveAttribute('aria-disabled', 'true');
  await entries(page).fill('A\n\n  A  \nB');
  await expect(page.locator('[data-wheel-count]')).toHaveText('3 entries');
  await expect(page.locator('[data-wheel-canvas]')).toHaveAttribute('aria-label', 'Wheel with 3 entries');
});

test('trier et mélanger', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('button', { name: 'Sort A to Z' }).click();
  await expect(entries(page)).toHaveValue('Alex\nCasey\nJordan\nMorgan\nSam\nTaylor');
  await rand(page, [1, 2, 3, 4, 5]);
  await page.getByRole('button', { name: 'Shuffle' }).click();
  const shuffled = (await entries(page).inputValue()).split('\n');
  expect([...shuffled].sort()).toEqual(['Alex', 'Casey', 'Jordan', 'Morgan', 'Sam', 'Taylor']);
  expect(shuffled.join()).not.toBe('Alex,Casey,Jordan,Morgan,Sam,Taylor');
});

test('liste gardée entre deux visites', async ({ page }) => {
  await page.goto(EN);
  await entries(page).fill('Red\nGreen\nBlue');
  await page.waitForTimeout(400);
  await page.reload();
  await expect(entries(page)).toHaveValue('Red\nGreen\nBlue');
  await expect(page.locator('[data-wheel-count]')).toHaveText('3 entries');
});

test('version française', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(FR);
  await expect(page.locator('[data-wheel-count]')).toHaveText('6 éléments');
  await rand(page, [3, 0]);
  await page.getByRole('button', { name: 'Faire tourner la roue' }).click();
  await expect(winner(page)).toHaveText('Alix');
  await page.getByLabel('Éléments, un par ligne').fill('Seul');
  await expect(page.locator('[data-wheel-count]')).toHaveText('1 élément');
  await expect(page.locator('#wheel-few')).toHaveText('Ajoutez au moins 2 éléments pour faire tourner la roue.');
});

for (const [url, scheme] of [[EN, 'light'], [FR, 'dark']] as const) {
  test(`accessibilité (axe) avant et après un tirage : ${url} ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto(url);
    await expectNoA11yViolations(page);
    await spinBtn(page).click();
    await expect(page.locator('[data-wheel-result]')).toBeVisible();
    await expectNoA11yViolations(page);
    await expectTargetSizes(page);
  });
}

test('roue et bouton visibles sans défiler, pas de débordement à 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(EN);
  await expectNoHorizontalOverflow(page);
  const box = (await spinBtn(page).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(640);
});

test('cas limites : 600 lignes plafonnées à 500, nom très long, historique effacé, stockage bloqué', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('blocked');
    };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(EN);
  const long = 'A very long entry name that goes on and on well past forty characters';
  await entries(page).fill([long, ...Array.from({ length: 599 }, (_, i) => `Person ${i + 1}`)].join('\n'));
  await expect(page.locator('[data-wheel-count]')).toHaveText('500 entries');
  await rand(page, [0, 0]);
  await spinBtn(page).click();
  await expect(winner(page)).toHaveText(long);

  await page.getByRole('button', { name: 'Clear results' }).click();
  await expect(page.locator('[data-wheel-history]')).toBeHidden();
  await expect(spinBtn(page)).toBeFocused();
});
