import { expect, test, type Page } from '@playwright/test';
import { generate, hashSeed, seeded, type Level } from '../../src/tools/sudoku/logic';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes, frozenClock } from './helpers';

const EN = '/en/sudoku/';
const FR = '/fr/sudoku/';

/** Graine des grilles « au hasard » : 1000, puis 1001, 1002… à chaque nouvelle grille. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    let next = 1000;
    crypto.getRandomValues = (<T extends ArrayBufferView | null>(arr: T): T => {
      (arr as unknown as Uint32Array)[0] = next++;
      return arr;
    }) as typeof crypto.getRandomValues;
  });
});

/** La même grille que la page, recalculée avec le même moteur. */
const expected = (level: Level, seed = 1000) => generate(level, seeded(seed));
const cell = (page: Page, i: number) => page.locator(`.sdk__cell[data-i="${i}"]`);

async function fill(page: Page, i: number, d: number) {
  await cell(page, i).click();
  await page.keyboard.press(String(d));
}

test('grille moyenne : chiffres donnés, saisie, effacement, case donnée intouchable', async ({ page }) => {
  await page.goto(EN);
  const { puzzle, solution } = expected('medium');
  await expect(page.locator('.sdk__cell.is-given')).toHaveCount(puzzle.filter(Boolean).length);
  const given = puzzle.findIndex(Boolean);
  const empty = puzzle.findIndex((v) => !v);
  await expect(cell(page, given)).toHaveText(String(puzzle[given]));

  await fill(page, empty, solution[empty]!);
  await expect(cell(page, empty)).toHaveText(String(solution[empty]));
  await expect(cell(page, empty)).toHaveAttribute('aria-label', new RegExp(`, ${solution[empty]}$`));
  await expect(cell(page, empty)).toBeFocused();
  // Le même chiffre une 2e fois vide la case ; Suppr aussi.
  await page.keyboard.press(String(solution[empty]));
  await expect(cell(page, empty)).toHaveText('');
  await page.keyboard.press('7');
  await page.keyboard.press('Delete');
  await expect(cell(page, empty)).toHaveText('');

  await cell(page, given).click();
  await page.keyboard.press('1');
  await expect(cell(page, given)).toHaveText(String(puzzle[given]));
  await expect(cell(page, given)).toHaveAttribute('aria-readonly', 'true');
});

test('clavier : flèches, Début/Fin, chiffre par touche physique (AZERTY)', async ({ page }) => {
  await page.goto(EN);
  const { puzzle } = expected('medium');
  await cell(page, 40).click();
  await page.keyboard.press('ArrowUp');
  await expect(cell(page, 31)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(cell(page, 30)).toBeFocused();
  await page.keyboard.press('End');
  await expect(cell(page, 35)).toBeFocused();
  await page.keyboard.press('Home');
  await expect(cell(page, 27)).toBeFocused();
  await expect(cell(page, 27)).toHaveAttribute('aria-selected', 'true');

  // Touche « 5 » d'un clavier AZERTY sans Maj : key « ( », code « Digit5 ».
  const empty = puzzle.findIndex((v) => !v);
  await cell(page, empty).click();
  await cell(page, empty).dispatchEvent('keydown', { key: '(', code: 'Digit5', bubbles: true });
  await expect(cell(page, empty)).toHaveText('5');
});

test('conflit signalé et annoncé ; annuler', async ({ page }) => {
  await page.goto(EN);
  const { puzzle } = expected('medium');
  // Une case vide de la 1re ligne, et un chiffre déjà donné sur cette ligne.
  const empty = [0, 1, 2, 3, 4, 5, 6, 7, 8].find((i) => !puzzle[i])!;
  const givenInRow = [0, 1, 2, 3, 4, 5, 6, 7, 8].find((i) => puzzle[i])!;
  await fill(page, empty, puzzle[givenInRow]!);
  await expect(cell(page, empty)).toHaveClass(/is-conflict/);
  await expect(cell(page, givenInRow)).toHaveClass(/is-conflict/);
  await expect(cell(page, empty)).toHaveAttribute('aria-label', /conflict$/);
  await expect(page.locator('#announcer')).toContainText('is already in the same row, column or box');

  await page.keyboard.press('Control+z');
  await expect(cell(page, empty)).toHaveText('');
  await expect(cell(page, givenInRow)).not.toHaveClass(/is-conflict/);
});

test('notes : mode, affichage, libellé, effacées par un chiffre voisin', async ({ page }) => {
  await page.goto(EN);
  const { puzzle } = expected('medium');
  const row0 = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !puzzle[i]);
  const [a, b] = row0 as [number, number];
  await cell(page, a).click();
  await page.keyboard.press('n');
  await expect(page.getByRole('button', { name: 'Notes' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('2');
  await page.keyboard.press('9');
  await expect(cell(page, a).locator('.notes span')).toHaveText(['', '2', '', '', '', '', '', '', '9']);
  await expect(cell(page, a)).toHaveAttribute('aria-label', /notes 2 9$/);

  await page.getByRole('button', { name: 'Notes' }).click();
  await cell(page, b).click();
  await page.keyboard.press('9');
  await expect(cell(page, a)).toHaveAttribute('aria-label', /notes 2$/);
});

test('indice : remplit la case choisie et l’annonce', async ({ page }) => {
  await page.goto(EN);
  const { puzzle, solution } = expected('medium');
  const empty = puzzle.findIndex((v) => !v);
  await cell(page, empty).click();
  await page.getByRole('button', { name: 'Hint' }).click();
  await expect(cell(page, empty)).toHaveText(String(solution[empty]));
  await expect(page.locator('#announcer')).toContainText(`Hint: ${solution[empty]} in row`);
});

test('grille terminée : temps, record, grille figée ; pleine mais fausse avant', async ({ page }) => {
  await frozenClock(page, EN);
  // frozenClock fait sauter l'horloge d'une minute : on repart d'une grille neuve, chrono à zéro (graine 1001).
  await page.getByRole('button', { name: 'New grid' }).click();
  const { puzzle, solution } = expected('medium', 1001);
  const empties = puzzle.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  // Tout juste sauf la dernière case vide, remplie avec un mauvais chiffre.
  for (const i of empties.slice(0, -1)) await fill(page, i, solution[i]!);
  const last = empties[empties.length - 1]!;
  const wrong = solution[last] === 9 ? 1 : solution[last]! + 1;
  await fill(page, last, wrong);
  await expect(page.locator('[data-sdk-message]')).toContainText('The grid is full, but some numbers are wrong.');

  await page.clock.runFor(65000);
  await page.keyboard.press('Delete');
  await page.keyboard.press(String(solution[last]));
  await expect(page.locator('[data-sdk-message]')).toHaveText(/^Solved in 1:0\d! First grid solved at this level\.$/);
  await expect(page.locator('[data-sdk]')).toHaveAttribute('data-solved', '');
  await page.clock.runFor(50);
  await expect(page.locator('#announcer')).toContainText('Solved in');
  // Grille figée : plus de saisie.
  await page.keyboard.press('Delete');
  await expect(cell(page, last)).toHaveText(String(solution[last]));
});

test('partie sauvegardée et reprise ; chaque niveau garde la sienne', async ({ page }) => {
  await page.goto(EN);
  const med = expected('medium');
  const empty = med.puzzle.findIndex((v) => !v);
  await fill(page, empty, 4);
  await page.getByLabel('Level').selectOption('easy');
  const easy = expected('easy', 1001);
  await expect(page.locator('.sdk__cell.is-given')).toHaveCount(easy.puzzle.filter(Boolean).length);
  await page.getByLabel('Level').selectOption('medium');
  await expect(cell(page, empty)).toHaveText('4');
  await page.reload();
  await expect(page.getByLabel('Level')).toHaveValue('medium');
  await expect(cell(page, empty)).toHaveText('4');
});

test('nouvelle grille : confirmation si la partie a commencé', async ({ page }) => {
  await page.goto(EN);
  const first = expected('medium');
  await page.getByRole('button', { name: 'New grid' }).click();
  // Rien n'a été joué : nouvelle grille directe (graine 1001).
  const second = expected('medium', 1001);
  await expect(page.locator('.sdk__cell.is-given')).toHaveCount(second.puzzle.filter(Boolean).length);
  const i = second.puzzle.findIndex((v) => !v);
  await fill(page, i, 3);
  await page.getByRole('button', { name: 'New grid' }).click();
  await expect(page.getByText('Your current progress on this one will be lost.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused();
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await expect(cell(page, i)).toHaveText('3');
  await page.getByRole('button', { name: 'New grid' }).click();
  await page.getByRole('button', { name: 'Start a new grid' }).click();
  await expect(cell(page, i)).not.toHaveText('3');
  expect(first.puzzle).not.toEqual(second.puzzle);
});

test('grille du jour : même grille pour tous ce jour-là, pas de « nouvelle grille »', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 10, 28, 9, 0, 0) });
  await page.goto(EN);
  await page.getByLabel('Level').selectOption('daily');
  await expect(page.locator('[data-sdk-title]')).toHaveText('Puzzle of November 28');
  await expect(page.getByRole('button', { name: 'New grid' })).toBeHidden();
  const daily = generate('medium', seeded(hashSeed('sudoku-2026-11-28')));
  const shown = await page.locator('.sdk__cell').evaluateAll((els) => els.map((e) => (e.classList.contains('is-given') ? Number(e.textContent) : 0)));
  expect(shown).toEqual(daily.puzzle);
});

test('chrono en pause quand la page est masquée', async ({ page }) => {
  await frozenClock(page, EN);
  await page.getByRole('button', { name: 'New grid' }).click();
  await page.clock.runFor(5000);
  await expect(page.locator('[data-sdk-timer]')).toHaveText('0:05');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(60000);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(1000);
  await expect(page.locator('[data-sdk-timer]')).toHaveText('0:06');
});

test('version française', async ({ page }) => {
  await page.goto(FR);
  await expect(page.getByLabel('Niveau')).toHaveValue('medium');
  await expect(cell(page, 0)).toHaveAttribute('aria-label', /^Ligne 1, colonne 1, /);
  await expect(page.getByRole('button', { name: 'Placer 5' })).toBeVisible();
});

for (const [url, scheme] of [[EN, 'light'], [FR, 'dark']] as const) {
  test(`accessibilité (axe) : ${url} ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(url);
    await expectNoA11yViolations(page);
    const { puzzle } = expected('medium');
    const empty = puzzle.findIndex((v) => !v);
    await cell(page, empty).click();
    await page.keyboard.press('n');
    await page.keyboard.press('3');
    await expectNoA11yViolations(page);
    await expectTargetSizes(page);
  });
}

test('grille et chiffres visibles sans défiler ; pas de débordement à 320 px', async ({ page }) => {
  await page.goto(EN);
  const vp = page.viewportSize()!;
  const digit = (await page.locator('[data-sdk-digit="9"]').boundingBox())!;
  expect(digit.y + digit.height).toBeLessThanOrEqual(vp.height);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalOverflow(page);
});

test('sauvegarde corrompue ignorée ; grille du jour de la veille remplacée', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem('sudoku:game:medium', '{"p":"123","v":"oops"}');
    localStorage.setItem('sudoku:game:daily', JSON.stringify({ p: '0'.repeat(81), s: '1'.repeat(81), v: '0'.repeat(81), n: new Array(81).fill(0).join(','), e: 0, h: 0, x: false, d: '2026-11-27' }));
    sessionStorage.setItem('seeded', '1');
  });
  await page.clock.install({ time: new Date(2026, 10, 28, 9, 0, 0) });
  await page.goto(EN);
  const { puzzle } = expected('medium');
  await expect(page.locator('.sdk__cell.is-given')).toHaveCount(puzzle.filter(Boolean).length);
  await page.getByLabel('Level').selectOption('daily');
  const daily = generate('medium', seeded(hashSeed('sudoku-2026-11-28')));
  await expect(page.locator('.sdk__cell.is-given')).toHaveCount(daily.puzzle.filter(Boolean).length);
});

test('pavé tactile ; une grille finie avec indice ne devient pas un record', async ({ page }) => {
  await page.goto(EN);
  const { puzzle, solution } = expected('medium');
  const empties = puzzle.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  // Première case par l'indice, les autres par le pavé.
  await cell(page, empties[0]!).click();
  await page.getByRole('button', { name: 'Hint' }).click();
  for (const i of empties.slice(1)) {
    await cell(page, i).click();
    await page.locator(`[data-sdk-digit="${solution[i]}"]`).click();
  }
  await expect(page.locator('[data-sdk-message]')).toHaveText(/^Solved in \d+:\d\d, with 1 hint\.$/);
  expect(await page.evaluate(() => localStorage.getItem('sudoku:best'))).toBeNull();
  await expect(page.locator('[data-sdk-digit="5"]')).toHaveAccessibleName('5, all 9 placed');
});
