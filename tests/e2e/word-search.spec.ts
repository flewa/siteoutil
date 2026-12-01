import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/word-search/';
const FR = '/fr/mots-meles/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    // L'impression ouvre une boîte de dialogue : on la remplace par un témoin.
    window.print = () => {
      (window as unknown as { printed: number }).printed = ((window as unknown as { printed?: number }).printed ?? 0) + 1;
    };
  });
});

const cellsOf = (page: Page) => page.locator('[data-ws-grid] [role="gridcell"]');
const words = (page: Page) => page.locator('[data-ws-words] li');

/** Première et dernière case d'un mot de la liste, retrouvé dans la grille comme le ferait un joueur. */
async function locate(page: Page, word: string): Promise<[number, number]> {
  return page.evaluate((w) => {
    const target = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/[^A-Z]/g, '');
    const grid = [...document.querySelectorAll('[data-ws-grid] [role="gridcell"]')].map((c) => c.textContent);
    const n = Math.round(Math.sqrt(grid.length));
    const dirs = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
    for (let i = 0; i < grid.length; i++) {
      for (const [dr, dc] of dirs) {
        const r = Math.floor(i / n);
        const c = i % n;
        let k = 0;
        for (; k < target.length; k++) {
          const rr = r + dr! * k;
          const cc = c + dc! * k;
          if (rr < 0 || cc < 0 || rr >= n || cc >= n || grid[rr * n + cc] !== target[k]) break;
        }
        if (k === target.length) return [i, (r + dr! * (k - 1)) * n + c + dc! * (k - 1)] as [number, number];
      }
    }
    throw new Error(`introuvable : ${w}`);
  }, word);
}

async function center(page: Page, index: number) {
  const box = (await cellsOf(page).nth(index).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function tapWord(page: Page, word: string) {
  const [a, b] = await locate(page, word);
  await cellsOf(page).nth(a).click();
  await cellsOf(page).nth(b).click();
}

async function firstWord(page: Page) {
  return (await words(page).first().textContent())!.trim();
}

test('a grid is ready on arrival, with its word list', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-06-15T10:00:00'));
  await page.goto(EN);
  await expect(page.locator('#ws-theme')).toHaveValue('animals');
  await expect(page.locator('#ws-level')).toHaveValue('medium');
  await expect(cellsOf(page)).toHaveCount(144);
  await expect(words(page)).toHaveCount(12);
  await expect(page.locator('[data-ws-progress]')).toHaveText('0 of 12 found');
  // Chaque mot de la liste est bien dans la grille.
  for (const w of await words(page).allTextContents()) await locate(page, w);
});

test('December starts with the Christmas theme', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
  await page.goto(EN);
  await expect(page.locator('#ws-theme')).toHaveValue('christmas');
});

test('drag from the first letter to the last finds a word', async ({ page, isMobile }) => {
  test.skip(isMobile, 'souris');
  await page.goto(EN);
  const word = await firstWord(page);
  const [a, b] = await locate(page, word);
  const from = await center(page, a);
  const to = await center(page, b);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await expect(words(page).first()).toHaveClass(/is-found/);
  await expect(words(page).first()).toContainText('found');
  await expect(page.locator('[data-ws-progress]')).toHaveText('1 of 12 found');
  await expect(cellsOf(page).nth(a)).toHaveClass(/is-found/);
  await expect(cellsOf(page).nth(a)).toHaveAttribute('aria-label', /, found$/);
  await expect(page.locator('#announcer')).toHaveText(`Found: ${word}. 1 of 12.`);
});

test('tapping the first then the last letter works too, backwards included', async ({ page }) => {
  await page.goto(EN);
  const word = await firstWord(page);
  const [a, b] = await locate(page, word);
  await cellsOf(page).nth(b).click();
  await expect(cellsOf(page).nth(b)).toHaveAttribute('aria-selected', 'true');
  await cellsOf(page).nth(a).click();
  await expect(words(page).first()).toHaveClass(/is-found/);
  await expect(cellsOf(page).nth(b)).not.toHaveAttribute('aria-selected', 'true');
});

test('tapping the start again cancels; a wrong line finds nothing', async ({ page }) => {
  await page.goto(EN);
  await cellsOf(page).nth(0).click();
  await cellsOf(page).nth(0).click();
  await expect(page.locator('#announcer')).toHaveText('Selection cancelled.');
  // Une ligne qui n'est aucun mot : de la case 0 à la case 1, sauf si c'est le début d'un mot de 2 lettres (impossible : 3 lettres minimum).
  await cellsOf(page).nth(0).click();
  await cellsOf(page).nth(1).click();
  await expect(page.locator('#announcer')).toHaveText('No word there.');
  await expect(page.locator('[data-ws-progress]')).toHaveText('0 of 12 found');
});

test('keyboard: arrows, Enter on the first and last letters', async ({ page }) => {
  await page.goto(EN);
  const word = await firstWord(page);
  const [a, b] = await locate(page, word);
  const n = 12;
  const go = async (from: number, to: number) => {
    const dr = Math.floor(to / n) - Math.floor(from / n);
    const dc = (to % n) - (from % n);
    for (let k = 0; k < Math.abs(dr); k++) await page.keyboard.press(dr > 0 ? 'ArrowDown' : 'ArrowUp');
    for (let k = 0; k < Math.abs(dc); k++) await page.keyboard.press(dc > 0 ? 'ArrowRight' : 'ArrowLeft');
  };
  await cellsOf(page).nth(0).focus();
  await go(0, a);
  await expect(cellsOf(page).nth(a)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#announcer')).toContainText('Now choose the last letter.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#announcer')).toHaveText('Selection cancelled.');
  await page.keyboard.press('Enter');
  await go(a, b);
  await page.keyboard.press('Enter');
  await expect(words(page).first()).toHaveClass(/is-found/);
  // Une seule case du tableau est dans l'ordre de tabulation.
  await expect(page.locator('[data-ws-grid] [tabindex="0"]')).toHaveCount(1);
});

test('finding every word ends the game, and the game is saved', async ({ page }) => {
  await page.goto(EN);
  await page.selectOption('#ws-level', 'easy');
  await expect(words(page)).toHaveCount(8);
  const letters = await cellsOf(page).allTextContents();
  const list = await words(page).allTextContents();
  await tapWord(page, list[0]!);
  await page.reload();
  await expect(page.locator('#ws-level')).toHaveValue('easy');
  expect(await cellsOf(page).allTextContents()).toEqual(letters);
  await expect(page.locator('[data-ws-progress]')).toHaveText('1 of 8 found');
  for (const w of list.slice(1)) await tapWord(page, w);
  await expect(page.locator('[data-ws-message]')).toContainText('Well done! All 8 words found in');
  await page.reload();
  await expect(page.locator('[data-ws-message]')).toContainText('Well done!');
});

test('easy grids read only across and down; new grid and theme change give new letters', async ({ page }) => {
  await page.goto(EN);
  await page.selectOption('#ws-level', 'easy');
  await expect(cellsOf(page)).toHaveCount(100);
  for (const w of await words(page).allTextContents()) {
    const [a, b] = await locate(page, w);
    const step = b > a ? (b - a) % 10 === 0 && Math.floor(a / 10) !== Math.floor(b / 10) ? 10 : 1 : -1;
    // Lu de gauche à droite (même ligne) ou de haut en bas (même colonne), jamais à l'envers ni en diagonale.
    expect(b > a, w).toBe(true);
    expect(step === 1 ? Math.floor(a / 10) === Math.floor(b / 10) : a % 10 === b % 10, w).toBe(true);
  }
  const before = await cellsOf(page).allTextContents();
  await page.getByRole('button', { name: 'New grid' }).click();
  await expect.poll(async () => (await cellsOf(page).allTextContents()).join('')).not.toBe(before.join(''));
  await page.selectOption('#ws-theme', 'space');
  await expect(page.locator('[data-ws-progress]')).toHaveText('0 of 8 found');
  for (const w of await words(page).allTextContents()) await locate(page, w);
});

test('print: only the puzzle, answers and large print on request', async ({ page }) => {
  await page.goto(EN);
  await page.getByRole('button', { name: 'Print' }).click();
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  const sheet = page.locator('#ws-print');
  await expect(sheet.locator('section')).toHaveCount(1);
  await expect(sheet.locator('td')).toHaveCount(144);
  await expect(sheet.locator('li')).toHaveCount(12);
  await expect(sheet.locator('h1')).toHaveText(/^Word search – .+ \(Medium – 12 × 12\)$/);
  await page.locator('[data-ws-answers]').check();
  await page.locator('[data-ws-large]').check();
  await page.getByRole('button', { name: 'Print' }).click();
  await expect(page.locator('#ws-print')).toHaveCount(1);
  await expect(sheet.locator('section')).toHaveCount(2);
  await expect(sheet).toHaveClass(/is-large/);
  const answers = await sheet.locator('section').nth(1).locator('td.is-answer').count();
  expect(answers).toBeGreaterThan(30);
  // Sur papier, la page elle-même disparaît.
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#tool')).toBeHidden();
  await expect(sheet).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await expect(sheet).toBeHidden();
  // Les choix d'impression sont gardés.
  await page.reload();
  await expect(page.locator('[data-ws-answers]')).toBeChecked();
});

test('French: accented words in the list, plain capitals in the grid', async ({ page }) => {
  await page.goto(FR);
  await page.selectOption('#ws-theme', 'animals');
  await page.selectOption('#ws-level', 'hard');
  await expect(cellsOf(page)).toHaveCount(169);
  await expect(words(page)).toHaveCount(16);
  expect((await cellsOf(page).allTextContents()).every((l) => /^[A-Z]$/.test(l))).toBe(true);
  for (const w of await words(page).allTextContents()) await locate(page, w);
  await expect(page.locator('[data-ws-progress]')).toHaveText('0 sur 16 trouvés');
  await expect(page.locator('#ws-level option:checked')).toHaveText('Difficile – 13 × 13');
});

test('cells stay at least 24 px, the grid fits, axe passes in both themes', async ({ page }) => {
  await page.goto(FR);
  await page.selectOption('#ws-level', 'hard');
  const cell = async () => (await cellsOf(page).first().boundingBox())!;
  expect((await cell()).width).toBeGreaterThanOrEqual(24);
  await tapWord(page, (await words(page).first().textContent())!);
  await cellsOf(page).nth(0).click(); // une première lettre en attente
  await expectNoA11yViolations(page);
  await expectTargetSizes(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 320, height: 640 });
  expect((await cell()).width).toBeGreaterThanOrEqual(24);
  await expectNoHorizontalOverflow(page);
});
