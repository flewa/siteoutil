import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/2048/';
const FR = '/fr/2048/';

/** Partie enregistrée à l'avance (grille ligne par ligne, 0 = vide) et hasard fixe : 0,5 → un « 2 » sur la première case vide. */
async function setup(page: Page, rows?: number[][], score = 0) {
  await page.addInitScript(
    ([rows, score]) => {
      localStorage.setItem('lang-suggest-dismissed', '1');
      Math.random = () => 0.5;
      if (!rows || sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      const tiles: { id: number; value: number; row: number; col: number }[] = [];
      let id = 1;
      rows.forEach((r, row) => r.forEach((value, col) => value && tiles.push({ id: id++, value, row, col })));
      localStorage.setItem('game-2048:game', JSON.stringify({ size: rows.length, tiles, score, nextId: id, won: false, keepPlaying: false }));
    },
    [rows ?? null, score] as const,
  );
}

const tiles = (page: Page) => page.locator('[data-g48-tiles] .tile');
const values = async (page: Page) => (await page.locator('[data-g48-table] td').allTextContents()).map((t) => (/^\d+$/.test(t) ? Number(t) : 0));

test('a new game has two tiles and an accessible table of the board', async ({ page }) => {
  await setup(page);
  await page.goto(EN);
  await expect(tiles(page)).toHaveCount(2);
  await expect(page.locator('[data-g48-table] td')).toHaveCount(16);
  expect((await values(page)).filter(Boolean)).toHaveLength(2);
  await expect(page.locator('[data-g48-score]')).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('arrow keys slide and merge, with the score and an announcement', async ({ page }) => {
  await setup(page, [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [4, 0, 0, 4]]);
  await page.goto(EN);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('[data-g48-score]')).toHaveText('12');
  await expect(page.locator('#announcer')).toHaveText('Left: plus 12. Score 12.');
  const after = await values(page);
  expect([after[0], after[12]]).toEqual([4, 8]);
  expect(after.filter(Boolean)).toHaveLength(3); // les deux fusions + la nouvelle tuile
  // Un coup qui ne change rien n'ajoute pas de tuile.
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#announcer')).toHaveText('Nothing can move that way.');
  // W A S D par position physique.
  await page.keyboard.press('KeyS');
  await expect(page.locator('#announcer')).toContainText('Down');
});

test('undo takes back the last move only', async ({ page }) => {
  await setup(page, [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  await page.goto(EN);
  const before = await values(page);
  await page.getByRole('button', { name: 'Right' }).click();
  await expect(page.locator('[data-g48-score]')).toHaveText('4');
  const undo = page.getByRole('button', { name: 'Undo' });
  await undo.click();
  expect(await values(page)).toEqual(before);
  await expect(page.locator('[data-g48-score]')).toHaveText('0');
  await expect(undo).toBeDisabled();
});

test('a swipe moves the tiles', async ({ page }) => {
  await setup(page, [[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  await page.goto(EN);
  const box = (await page.locator('[data-g48-board]').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.55, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('#announcer')).toHaveText('Left. Score 0.');
  expect((await values(page))[0]).toBe(2);
});

test('2048 shows a win message, then the game goes on', async ({ page }) => {
  await setup(page, [[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  await page.goto(EN);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('[data-g48-overlay]')).toBeVisible();
  await expect(page.locator('[data-g48-overlay-text]')).toHaveText('You made 2048!');
  const keep = page.getByRole('button', { name: 'Keep playing' });
  await expect(keep).toBeFocused();
  await keep.click();
  await expect(page.locator('[data-g48-overlay]')).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#announcer')).toContainText('Right');
  // Le record est gardé.
  await expect(page.locator('[data-g48-best]')).toHaveText('2,048');
});

test('no move left: game over, then try again', async ({ page }) => {
  await setup(page, [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [0, 8, 16, 8]]);
  await page.goto(EN);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('[data-g48-overlay-text]')).toHaveText('No more moves. Score: 0.');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(tiles(page)).toHaveCount(2);
});

test('the game is saved, and each board size keeps its own', async ({ page }) => {
  await setup(page, [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  await page.goto(EN);
  await page.keyboard.press('ArrowLeft');
  await page.reload();
  await expect(page.locator('[data-g48-score]')).toHaveText('4');
  await page.selectOption('#g48-size', '6');
  await expect(page.locator('[data-g48-table] td')).toHaveCount(36);
  await expect(page.locator('[data-g48-score]')).toHaveText('0');
});

test('French page and phone layout', async ({ page, isMobile }) => {
  await setup(page, [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  await page.goto(FR);
  await page.getByRole('button', { name: 'Gauche' }).click();
  await expect(page.locator('#announcer')).toHaveText(/^Gauche\s: plus 4\. Score 4\.$/);
  await expect(page.locator('[data-g48-table] caption')).toHaveText('Tuiles, ligne par ligne');
  if (isMobile) {
    await expect(page.locator('[data-g48-board]')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-g48-dir="up"]')).toBeInViewport({ ratio: 1 });
  }
});

test('accessibility: axe in both themes, targets, 320 px', async ({ page }) => {
  await setup(page, [[2, 4, 8, 16], [32, 64, 128, 256], [512, 1024, 0, 0], [0, 0, 0, 0]]);
  await page.goto(EN);
  await expectNoA11yViolations(page);
  await expectTargetSizes(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalOverflow(page);
});
