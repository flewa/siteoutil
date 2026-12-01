import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/word-counter/';
const FR = '/fr/compteur-de-mots/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

const text = (page: Page) => page.locator('#wc-text');
const stat = (page: Page, key: string) => page.locator(`[data-wc-stat="${key}"]`);
const limit = (page: Page, id: string) => page.locator(`[data-wc-limit="${id}"]`);

test('counts as you type', async ({ page }) => {
  await page.goto(EN);
  await expect(stat(page, 'words')).toHaveText('0');
  await expect(limit(page, 'x-post').locator('[data-wc-usage]')).toHaveText('0 / 280');
  await text(page).fill('Hello world. This is a test!\n\nSecond paragraph here');
  await expect(stat(page, 'words')).toHaveText('9');
  await expect(stat(page, 'characters')).toHaveText('51');
  await expect(stat(page, 'charactersNoSpaces')).toHaveText('42');
  await expect(stat(page, 'sentences')).toHaveText('3');
  await expect(stat(page, 'paragraphs')).toHaveText('2');
  await expect(stat(page, 'reading')).toHaveText('2 s');
  await expect(limit(page, 'bluesky-post').locator('[data-wc-status]')).toHaveText('249 left');
});

test('X counts links as 23 and emoji as 2', async ({ page }) => {
  await page.goto(EN);
  await text(page).fill('Look 🙂 https://example.com/a/really/long/address/that/goes/on');
  await expect(limit(page, 'x-post').locator('[data-wc-usage]')).toHaveText('31 / 280');
  // Ailleurs, le lien compte pour sa vraie longueur.
  await expect(stat(page, 'characters')).toHaveText('61');
});

test('over a limit: red status with the excess, and long numbers are grouped', async ({ page }) => {
  await page.goto(EN);
  await text(page).fill('a'.repeat(2300));
  const caption = limit(page, 'instagram-caption');
  await expect(caption).toHaveClass(/is-over/);
  await expect(caption.locator('[data-wc-status]')).toHaveText('100 too many');
  await expect(caption.locator('[data-wc-usage]')).toHaveText('2,300 / 2,200');
  await expect(limit(page, 'google-title').locator('[data-wc-status]')).toHaveText('may be cut');
  await expect(limit(page, 'tiktok-caption')).not.toHaveClass(/is-over/);
});

test('Instagram hashtags: 5 allowed', async ({ page }) => {
  await page.goto(EN);
  await text(page).fill('#one #two #three #four #five');
  await expect(limit(page, 'instagram-hashtags')).not.toHaveClass(/is-over/);
  await text(page).fill('#one #two #three #four #five #six');
  await expect(limit(page, 'instagram-hashtags').locator('[data-wc-status]')).toHaveText('1 too many');
});

test('SMS: number of messages, Unicode as soon as an emoji appears', async ({ page }) => {
  await page.goto(EN);
  await text(page).fill('a'.repeat(200));
  await expect(limit(page, 'sms').locator('[data-wc-usage]')).toHaveText('200 / 160');
  await expect(limit(page, 'sms').locator('[data-wc-status]')).toHaveText('2 SMS');
  await expect(limit(page, 'sms')).not.toHaveClass(/is-over/);
  await text(page).fill('Hi 🙂');
  await expect(limit(page, 'sms').locator('[data-wc-usage]')).toHaveText('5 / 70');
  await expect(limit(page, 'sms').locator('[data-wc-status]')).toHaveText('1 SMS · special character: 70 per SMS');
});

test('text is kept after a reload, and clearing can be undone', async ({ page }) => {
  await page.goto(EN);
  await text(page).fill('Keep this draft');
  await page.waitForTimeout(600);
  await page.reload();
  await expect(text(page)).toHaveValue('Keep this draft');
  await expect(stat(page, 'words')).toHaveText('3');
  await page.getByRole('button', { name: 'Clear text' }).click();
  await expect(text(page)).toHaveValue('');
  await expect(stat(page, 'words')).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(text(page)).toHaveValue('Keep this draft');
  await expect(text(page)).toBeFocused();
});

test('French: grouped numbers, French labels', async ({ page }) => {
  await page.goto(FR);
  await text(page).fill(`L'arbre est arc-en-ciel. ${'b'.repeat(2400)}`);
  await expect(stat(page, 'words')).toHaveText('4');
  await expect(limit(page, 'linkedin-headline').locator('[data-wc-status]')).toHaveText(/^2\s205 de trop$/);
  await expect(limit(page, 'linkedin-about').locator('[data-wc-status]')).toHaveText('encore 175');
  await expect(limit(page, 'linkedin-post').locator('[data-wc-status]')).toHaveText('encore 575');
  await expect(limit(page, 'linkedin-post').locator('[data-wc-usage]')).toHaveText(/^2\s425 \/ 3\s000$/);
});

test('accessibility: axe in both themes, targets, 320 px', async ({ page }) => {
  await page.goto(EN);
  await text(page).fill('#a '.repeat(10) + 'x'.repeat(300));
  await expectNoA11yViolations(page);
  await expectTargetSizes(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalOverflow(page);
});
