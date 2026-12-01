import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/freecell/';
const FR = '/fr/freecell/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

const pile = (page: Page, id: string) => page.locator(`[data-pile="${id}"]`);
const bottomCard = (page: Page, id: string) => pile(page, id).locator('.ct-card').last();

async function playDeal(page: Page, n: number) {
  await page.locator('#fc-deal').fill(String(n));
  await page.getByRole('button', { name: /^(Play this game|Jouer cette donne)$/ }).click();
}

test('deal #1 is the Windows deal #1', async ({ page }) => {
  await page.goto(EN);
  await playDeal(page, 1);
  await expect(page.locator('[data-fc-title]')).toHaveText('Game #1');
  await expect(pile(page, 'c0')).toHaveAttribute('aria-label', /^Column 1, 7 cards, Jack of diamonds, King of diamonds, 2 of spades/);
  await expect(pile(page, 'c7')).toHaveAttribute('aria-label', /^Column 8, 6 cards, 5 of hearts/);
  await expect(page.locator('.ct-card')).toHaveCount(52);
});

test('tap a card, then a free cell; undo puts it back', async ({ page }) => {
  await page.goto(EN);
  await playDeal(page, 1);
  await bottomCard(page, 'c0').click();
  await expect(page.locator('#announcer')).toContainText('Holding 6 of spades');
  await pile(page, 'x0').click();
  await expect(pile(page, 'x0')).toHaveAttribute('aria-label', 'Free cell 1, 1 card, 6 of spades');
  await expect(page.locator('[data-fc-moves]')).toHaveText('1 move');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(pile(page, 'x0')).toHaveAttribute('aria-label', 'Free cell 1, empty');
  await expect(pile(page, 'c0').locator('.ct-card')).toHaveCount(7);
});

test('an illegal move is refused and explained', async ({ page }) => {
  await page.goto(EN);
  await playDeal(page, 1);
  await bottomCard(page, 'c0').click();
  await pile(page, 'c1').click({ position: { x: 10, y: 10 } });
  await expect(page.locator('#announcer')).toHaveText(/Can’t put 6 of spades on Column 2\.|Holding 9 of clubs/);
  await expect(pile(page, 'c0').locator('.ct-card')).toHaveCount(7);
});

test('drag and drop a card to a free cell', async ({ page, isMobile }) => {
  test.skip(isMobile, 'souris');
  await page.goto(EN);
  await playDeal(page, 1);
  const from = (await bottomCard(page, 'c1').boundingBox())!;
  const to = (await pile(page, 'x1').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(pile(page, 'x1')).toHaveAttribute('aria-label', 'Free cell 2, 1 card, 9 of clubs');
});

test('double-click sends a card to its best place', async ({ page }) => {
  await page.goto(EN);
  await playDeal(page, 1);
  await bottomCard(page, 'c0').dblclick();
  await expect(pile(page, 'x0')).toHaveAttribute('aria-label', /6 of spades/);
});

test('keyboard: Enter picks up, arrows choose a pile, Enter puts down', async ({ page }) => {
  await page.goto(EN);
  await playDeal(page, 1);
  await pile(page, 'c0').focus();
  await page.keyboard.press('Enter');
  await expect(pile(page, 'c0')).toHaveAttribute('aria-pressed', 'true');
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowLeft'); // c0 → f3 … → x0
  await expect(pile(page, 'x0')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#announcer')).toHaveText('Placed on Free cell 1.');
  await expect(pile(page, 'x0')).toHaveAttribute('aria-label', /6 of spades/);
  await expect(page.locator('[data-ct] [tabindex="0"]')).toHaveCount(1);
});

test('winning shows the result', async ({ page }) => {
  // Partie presque finie : il ne reste que le roi de pique sur la table.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    const suits = ['clubs', 'diamonds', 'hearts', 'spades'];
    const foundations = suits.map((suit) => Array.from({ length: suit === 'spades' ? 12 : 13 }, (_, r) => ({ rank: r + 1, suit, faceUp: true })));
    const columns = Array.from({ length: 8 }, (_, i) => (i === 0 ? [{ rank: 13, suit: 'spades', faceUp: true }] : []));
    localStorage.setItem('freecell:game', JSON.stringify({ state: { deal: 42, columns, cells: [null, null, null, null], foundations }, moves: 99, elapsed: 60000, history: [] }));
  });
  await page.goto(EN);
  await bottomCard(page, 'c0').click();
  await pile(page, 'f3').click();
  await expect(page.locator('[data-fc-message]')).toHaveText(/^You won game #42 in 100 moves and 1:0\d!$/);
});

test('invalid game numbers are refused; the game is saved', async ({ page }) => {
  await page.goto(EN);
  await page.locator('#fc-deal').fill('0');
  await page.getByRole('button', { name: 'Play this game' }).click();
  await expect(page.locator('#fc-deal')).toHaveAttribute('aria-invalid', 'true');
  await playDeal(page, 617);
  await bottomCard(page, 'c0').click();
  await pile(page, 'x0').click();
  await page.reload();
  await expect(page.locator('[data-fc-title]')).toHaveText('Game #617');
  await expect(page.locator('[data-fc-moves]')).toHaveText('1 move');
});

test('French names and phone layout', async ({ page, isMobile }) => {
  await page.goto(FR);
  await playDeal(page, 1);
  await expect(page.locator('[data-fc-title]')).toHaveText(/^Donne n°\s1$/);
  await expect(pile(page, 'c0')).toHaveAttribute('aria-label', /^Colonne 1, 7 cartes, Valet de carreau, Roi de carreau/);
  if (isMobile) {
    await expect(page.locator('[data-ct]')).toBeInViewport({ ratio: 1 });
    const t = (await page.locator('[data-ct]').boundingBox())!;
    const last = (await pile(page, 'c7').boundingBox())!;
    expect(last.x + last.width).toBeLessThanOrEqual(t.x + t.width);
  }
});

test('accessibility: axe in both themes, targets, 320 px', async ({ page }) => {
  await page.goto(EN);
  await playDeal(page, 1);
  await bottomCard(page, 'c0').click();
  await expectNoA11yViolations(page);
  await expectTargetSizes(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalOverflow(page);
});
