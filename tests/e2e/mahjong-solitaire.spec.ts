import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/mahjong-solitaire/';
const FR = '/fr/mahjong-solitaire/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    // Donnes reproductibles.
    let a = 12345;
    Math.random = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
});

const left = (page: Page) => page.locator('[data-mj-left]');
const freeTiles = (page: Page) => page.locator('.mj-tile:not(.is-gone):not(.is-blocked)');

/** Indices de la paire proposée par l'indice. */
async function hintPair(page: Page): Promise<number[]> {
  await page.getByRole('button', { name: /^(Hint|Indice)$/ }).click();
  return page.locator('.mj-tile.is-hint').evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.i)));
}

const tile = (page: Page, i: number) => page.locator(`.mj-tile[data-i="${i}"]`);

async function choosePyramid(page: Page) {
  await page.selectOption('#mj-layout', 'pyramid');
  await expect(left(page)).toHaveText('56 tiles left');
}

test('the classic Turtle on a computer, the Pyramid on a phone', async ({ page, isMobile }) => {
  await page.goto(EN);
  await expect(left(page)).toHaveText(isMobile ? '56 tiles left' : '144 tiles left');
  await expect(page.locator('.mj-tile')).toHaveCount(isMobile ? 56 : 144);
});

test('hint, then taking the pair removes it; undo puts it back', async ({ page }) => {
  await page.goto(EN);
  await choosePyramid(page);
  const [a, b] = await hintPair(page);
  await expect(page.locator('[data-mj-message]')).toContainText('Try ');
  await tile(page, a!).click();
  await expect(tile(page, a!)).toHaveAttribute('aria-pressed', 'true');
  await tile(page, b!).click();
  await expect(left(page)).toHaveText('54 tiles left');
  await expect(page.locator('#announcer')).toHaveText('Pair removed. 54 tiles left.');
  await expect(tile(page, a!)).toHaveClass(/is-gone/);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(left(page)).toHaveText('56 tiles left');
  await expect(tile(page, a!)).not.toHaveClass(/is-gone/);
});

test('blocked tiles say so, and different tiles do not match', async ({ page }) => {
  await page.goto(EN);
  await choosePyramid(page);
  await page.locator('.mj-tile.is-blocked').first().click({ force: true });
  await expect(page.locator('[data-mj-message]')).toHaveText('This tile isn’t free yet.');
  const names = await freeTiles(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  const first = names[0]!;
  const other = names.findIndex((n) => n !== first && !(n!.startsWith('Flower') && first.startsWith('Flower')) && !(n!.startsWith('Season') && first.startsWith('Season')));
  await freeTiles(page).nth(0).click();
  await freeTiles(page).nth(other).click();
  await expect(page.locator('[data-mj-message]')).toHaveText(`${first} and ${names[other]} don’t match.`);
  await expect(left(page)).toHaveText('56 tiles left');
});

test('a whole Pyramid can be cleared, using shuffle when stuck', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(EN);
  await choosePyramid(page);
  for (let guard = 0; guard < 80; guard++) {
    if ((await left(page).textContent()) === '0 tiles left') break;
    const pair = await hintPair(page);
    if (pair.length < 2) {
      await page.getByRole('button', { name: 'Shuffle' }).click();
      continue;
    }
    await tile(page, pair[0]!).click();
    await tile(page, pair[1]!).click();
  }
  await expect(left(page)).toHaveText('0 tiles left');
  await expect(page.locator('[data-mj-message]')).toContainText('Cleared in');
});

test('shuffle keeps every tile', async ({ page }) => {
  await page.goto(EN);
  await choosePyramid(page);
  const faces = () => page.locator('.mj-tile').evaluateAll((els) => els.map((e) => e.className.replace(/ is-\S+/g, '')).sort());
  const before = await faces();
  await page.getByRole('button', { name: 'Shuffle' }).click();
  await expect(page.locator('[data-mj-message]')).toHaveText('Tiles shuffled.');
  expect(await faces()).toEqual(before);
});

test('keyboard: one tab stop among free tiles, arrows move, Enter picks', async ({ page }) => {
  await page.goto(EN);
  await choosePyramid(page);
  await expect(page.locator('.mj-tile[tabindex="0"]')).toHaveCount(1);
  const start = page.locator('.mj-tile[tabindex="0"]');
  await start.focus();
  const firstName = await start.getAttribute('aria-label');
  await page.keyboard.press('ArrowRight');
  const focused = page.locator('.mj-tile:focus');
  await expect(focused).not.toHaveAttribute('aria-label', firstName!);
  await page.keyboard.press('Enter');
  await expect(focused).toHaveAttribute('aria-pressed', 'true');
  // Les tuiles bloquées sont cachées aux lecteurs d'écran.
  await expect(page.locator('.mj-tile.is-blocked').first()).toHaveAttribute('aria-hidden', 'true');
});

test('the game is saved', async ({ page }) => {
  await page.goto(EN);
  await choosePyramid(page);
  const [a, b] = await hintPair(page);
  await tile(page, a!).click();
  await tile(page, b!).click();
  await page.reload();
  await expect(left(page)).toHaveText('54 tiles left');
  await expect(page.locator('#mj-layout')).toHaveValue('pyramid');
});

test('French names and phone layout', async ({ page, isMobile }) => {
  await page.goto(FR);
  await page.selectOption('#mj-layout', 'pyramid');
  await expect(left(page)).toHaveText('56 tuiles restantes');
  const names = await freeTiles(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')!));
  expect(names.every((n) => /^(Cercles|Bambous|Caractères) \d$|^Vent d|^Dragon |^Fleur \d$|^Saison \d$/.test(n))).toBe(true);
  if (isMobile) {
    await expect(page.locator('[data-mj-board]')).toBeInViewport({ ratio: 1 });
    expect((await page.locator('.mj-tile').first().boundingBox())!.width).toBeGreaterThanOrEqual(24);
  }
});

test('accessibility: axe in both themes, targets, 320 px', async ({ page }) => {
  await page.goto(EN);
  await choosePyramid(page);
  await hintPair(page);
  await expectNoA11yViolations(page);
  await expectTargetSizes(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalOverflow(page);
});
