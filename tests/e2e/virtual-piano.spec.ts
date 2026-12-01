import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/virtual-piano/';
const FR = '/fr/piano-virtuel/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    // Témoin : chaque note jouée crée un oscillateur dont on relève la fréquence.
    const played: number[] = [];
    (window as unknown as { played: number[] }).played = played;
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      const osc = original.call(this);
      queueMicrotask(() => played.push(Math.round(osc.frequency.value * 100) / 100));
      return osc;
    };
  });
});

const played = (page: Page) => page.evaluate(() => (window as unknown as { played: number[] }).played);
const key = (page: Page, midi: number) => page.locator(`[data-pn-keys] [data-midi="${midi}"]`);

test('a click plays the key at the right pitch', async ({ page }) => {
  await page.goto(EN);
  await key(page, 60).click();
  await expect.poll(() => played(page)).toEqual([261.63]);
  await key(page, 69).click();
  await expect.poll(() => played(page)).toEqual([261.63, 440]);
});

test('the computer keyboard plays white and black keys from middle C', async ({ page, isMobile }) => {
  test.skip(isMobile, 'clavier physique');
  await page.goto(EN);
  await expect(page.locator('[data-pn-range]')).toHaveText('C3 to B5');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.down('KeyA');
  await expect(key(page, 60)).toHaveClass(/is-down/);
  await page.keyboard.up('KeyA');
  await expect(key(page, 60)).not.toHaveClass(/is-down/);
  await page.keyboard.press('KeyW');
  await page.keyboard.press('Quote');
  await expect.poll(() => played(page)).toEqual([261.63, 277.18, 698.46]); // l'apostrophe joue le fa de l'octave suivante
  // Pas de note quand on écrit dans un champ.
  await page.locator('#pn-song').focus();
  await page.keyboard.press('KeyS');
  await expect.poll(() => played(page)).toHaveLength(3);
});

test('octave buttons move the keyboard', async ({ page }) => {
  await page.goto(EN);
  const range = page.locator('[data-pn-range]');
  const before = await range.textContent();
  await page.getByRole('button', { name: 'Higher octave' }).click();
  await expect(range).not.toHaveText(before!);
  await page.getByRole('button', { name: 'Lower octave' }).click();
  await expect(range).toHaveText(before!);
});

test('sustain button and Space toggle the pedal', async ({ page }) => {
  await page.goto(EN);
  const sustain = page.getByRole('button', { name: 'Sustain' });
  await sustain.click();
  await expect(sustain).toHaveAttribute('aria-pressed', 'true');
  await sustain.click();
  await expect(sustain).toHaveAttribute('aria-pressed', 'false');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.down('Space');
  await expect(sustain).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.up('Space');
  await expect(sustain).toHaveAttribute('aria-pressed', 'false');
});

test('song mode lights the next key and follows the tune to the end', async ({ page }) => {
  await page.goto(EN);
  await page.selectOption('#pn-song', 'happyBirthday');
  const next = page.locator('[data-pn-next]');
  await expect(next).toContainText('Next note: G3');
  await expect(key(page, 55)).toHaveClass(/is-next/);
  await key(page, 60).click(); // mauvaise note : on attend toujours sol
  await expect(page.locator('[data-pn-progress]')).toHaveText('1 of 25');
  const tune = [55, 55, 57, 55, 60, 59, 55, 55, 57, 55, 62, 60, 55, 55, 67, 64, 60, 59, 57, 65, 65, 64, 60, 62, 60];
  for (const midi of tune) await key(page, midi).click();
  await expect(next).toHaveText('Well done! You played all of Happy Birthday.');
  await page.getByRole('button', { name: 'Play it again' }).click();
  await expect(next).toContainText('Next note: G3');
});

test('keyboard focus: one tab stop, arrows move, Enter plays', async ({ page }) => {
  await page.goto(EN);
  await expect(page.locator('[data-pn-keys] [tabindex="0"]')).toHaveCount(1);
  const first = page.locator('[data-pn-keys] [tabindex="0"]');
  await first.focus();
  await page.keyboard.press('ArrowRight');
  const focused = page.locator('[data-pn-keys] :focus');
  await expect(focused).toHaveAttribute('aria-label', /sharp/);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await played(page)).length).toBe(1);
});

test('French: do ré mi names, French octave numbers and AZERTY letters', async ({ page }) => {
  await page.goto(FR);
  await expect(key(page, 60)).toHaveAttribute('aria-label', 'do 3');
  await expect(key(page, 60)).toHaveText('do');
  await page.selectOption('#pn-labels', 'keys');
  await expect(page.locator('[data-pn-range]')).toContainText('do');
  await page.selectOption('#pn-song', 'frereJacques');
  await expect(page.locator('[data-pn-next]')).toHaveText(/^Note suivante\s:\sdo 3/);
  await page.reload();
  await expect(page.locator('#pn-labels')).toHaveValue('keys');
});

test('phone: whole keyboard visible, keys wide enough', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'téléphone');
  await page.goto(EN);
  await expect(page.locator('[data-pn-keys]')).toBeInViewport({ ratio: 1 });
  const box = (await key(page, 60).boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(36);
  await page.selectOption('#pn-song', 'auClair');
  await expect(key(page, 55)).toBeVisible();
  // Le titre le plus long (français) ne doit pas faire déborder l'outil.
  await page.goto(FR);
  await page.selectOption('#pn-song', 'twinkle');
  const tool = (await page.locator('#tool').boundingBox())!;
  for (const sel of ['#pn-song', '[data-pn-lesson]', '[data-pn-keys]']) {
    const box = (await page.locator(sel).boundingBox())!;
    expect(box.x + box.width, sel).toBeLessThanOrEqual(tool.x + tool.width);
  }
});

test('accessibility: axe in both themes, targets, 320 px', async ({ page }) => {
  await page.goto(EN);
  await page.selectOption('#pn-song', 'twinkle');
  await expectNoA11yViolations(page);
  await expectTargetSizes(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalOverflow(page);
});
