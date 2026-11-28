import { expect, test, type Page } from '@playwright/test';
import { WORDS } from '../../src/tools/typing-test/words';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes, frozenClock } from './helpers';

const EN = '/en/typing-test/';
const FR = '/fr/test-vitesse-frappe/';

/**
 * Tirage des mots fixé : Math.random renvoie toujours `window.__r` (0 par défaut), donc pickWords alterne
 * le mot d'indice ⌊r × n⌋ et le suivant (« the be the be… » en anglais).
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    Math.random = () => (window as any).__r ?? 0;
  });
});

const field = (page: Page) => page.locator('[data-tt-input]');
const stat = (page: Page, name: string) => page.locator(`[data-stat="${name}"]`);
const word = (page: Page, i: number) => page.locator('[data-tt-words] .w').nth(i);

test('série complète : chrono au 1er caractère, mots justes/faux, résultat, champ verrouillé', async ({ page }) => {
  await frozenClock(page, EN);
  await expect(word(page, 0)).toHaveText('the');
  await expect(word(page, 1)).toHaveText('be');
  await page.clock.runFor(5000);
  await expect(stat(page, 'time')).toHaveText('60 s');
  await expect(page.locator('[data-tt]')).toHaveAttribute('data-state', 'ready');

  await field(page).click();
  await page.keyboard.type('the be the bx ');
  await expect(page.locator('[data-tt]')).toHaveAttribute('data-state', 'running');
  await expect(word(page, 0)).toHaveClass(/is-done/);
  await expect(word(page, 3)).toHaveClass(/is-wrong/);
  await expect(word(page, 4)).toHaveClass(/is-current/);

  await page.clock.runFor(60000);
  await expect(page.locator('[data-tt]')).toHaveAttribute('data-state', 'done');
  await expect(field(page)).toHaveJSProperty('readOnly', true);
  // 3 mots justes = 11 caractères avec les espaces → 2,2 mots standard en 1 min.
  await expect(page.locator('[data-tt-score]')).toHaveText('2 words per minute');
  await expect(page.locator('[data-tt-raw]')).toHaveText('3 WPM');
  await expect(page.locator('[data-tt-cpm]')).toHaveText('11');
  await expect(page.locator('[data-tt-accuracy]')).toHaveText('90%');
  await expect(page.locator('[data-tt-words-ok]')).toHaveText('3 of 4');
  await expect(page.locator('[data-tt-band]')).toContainText('Beginner level');
  await expect(page.locator('[data-tt-missed] li')).toHaveText(['be (you typed bx)']);
  await expect(page.locator('[data-tt-missed] li span').first()).toHaveAttribute('lang', 'en');
  await expect(page.locator('[data-tt-best]')).toHaveText('First result in English, 60 seconds, saved as your best.');
  await expect(page.getByRole('button', { name: 'New text' })).toBeFocused();
  await page.clock.runFor(50);
  await expect(page.locator('#announcer')).toHaveText('Time’s up. 2 words per minute, 90% accuracy.');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-tt]')).toHaveAttribute('data-state', 'ready');
  await expect(field(page)).toBeFocused();
});

test('lettres colorées, correction au retour arrière comptée dans la précision', async ({ page }) => {
  await frozenClock(page, EN);
  await field(page).click();
  await page.keyboard.type('tx');
  await expect(word(page, 0).locator('.c')).toHaveClass([/is-correct/, /is-wrong/, /^c$/]);
  await page.keyboard.press('Backspace');
  await page.keyboard.type('he ');
  await expect(word(page, 0)).not.toHaveClass(/is-wrong/);
  await page.clock.runFor(300);
  // 4 frappes (t, x, h, e) dont 1 fausse.
  await expect(stat(page, 'accuracy')).toHaveText('75%');
  // Lettres en trop.
  await page.keyboard.type('bee');
  await expect(word(page, 1).locator('.c.is-extra')).toHaveText('e');
});

test('espace en début de mot ignoré ; plusieurs mots insérés d’un coup (clavier mobile)', async ({ page }) => {
  await frozenClock(page, EN);
  await field(page).click();
  await page.keyboard.type('  ');
  await expect(field(page)).toHaveValue('');
  await expect(word(page, 0)).toHaveClass(/is-current/);
  await page.keyboard.insertText('the be ');
  await expect(word(page, 1)).toHaveClass(/is-done/);
  await expect(word(page, 2)).toHaveClass(/is-current/);
  await expect(field(page)).toHaveValue('');
});

test('collage permis mais exclu des records ; Échap relance un texte neuf', async ({ page }) => {
  await frozenClock(page, EN);
  await field(page).click();
  await page.keyboard.type('the ');
  await field(page).dispatchEvent('paste');
  await expect(page.locator('[data-tt-paste]')).toHaveText('You pasted text: this test won’t be saved as a record.');
  await page.clock.runFor(60000);
  await expect(page.locator('[data-tt-best]')).toHaveText('You pasted text: this test won’t be saved as a record.');
  expect(await page.evaluate(() => localStorage.getItem('typing:bests'))).toBeNull();
  await page.getByRole('button', { name: 'New text' }).focus();
  await page.keyboard.press('Enter');
  await expect(field(page)).toBeFocused();
  await page.keyboard.type('the');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-tt]')).toHaveAttribute('data-state', 'ready');
  await expect(field(page)).toHaveValue('');
  await expect(field(page)).toBeFocused();
  await expect(page.locator('[data-tt-paste]')).toHaveText('');
  await expect(stat(page, 'wpm')).toHaveText('0');
});

test('accents : composés ou non, facultatifs ou non (français)', async ({ page }) => {
  // Tirage fixé sur « été » : le premier mot à taper porte deux accents.
  const list = WORDS.fr;
  const r = (list.indexOf('été') + 0.5) / list.length;
  await page.addInitScript((value) => ((window as any).__r = value), r);
  await page.goto(FR);
  await expect(word(page, 0)).toHaveText('été');
  await field(page).click();
  // Lettres accentuées décomposées (e + accent combinant) : elles comptent comme les lettres composées.
  await page.keyboard.insertText(`${'été'.normalize('NFD')} `);
  await expect(word(page, 0)).toHaveClass(/is-done/);
  await expect(word(page, 0)).not.toHaveClass(/is-wrong/);

  // Sans accent, accents obligatoires : faux.
  await page.keyboard.press('Escape');
  await page.keyboard.insertText('ete ');
  await expect(word(page, 0)).toHaveClass(/is-wrong/);
  // Accents facultatifs : juste.
  await page.getByLabel('Accents facultatifs').check();
  await field(page).click();
  await page.keyboard.insertText('ete ');
  await expect(word(page, 0)).toHaveClass(/is-done/);
  await expect(word(page, 0)).not.toHaveClass(/is-wrong/);
});

test('réglages mémorisés : langue, durée, accents', async ({ page }) => {
  await page.goto(EN);
  await page.getByLabel('Text language').selectOption('de');
  await page.getByRole('radio', { name: '30 seconds' }).check({ force: true });
  await page.getByLabel('Accents optional').check();
  await expect(stat(page, 'time')).toHaveText('30 s');
  await expect(word(page, 0)).toHaveText('der');
  await expect(page.locator('[data-tt-words]')).toHaveAttribute('lang', 'de');
  await page.reload();
  await expect(page.getByLabel('Text language')).toHaveValue('de');
  await expect(page.getByRole('radio', { name: '30 seconds' })).toBeChecked();
  await expect(page.getByLabel('Accents optional')).toBeChecked();
  await expect(word(page, 0)).toHaveText('der');
});

test('record gardé, puis conservé si le résultat est moins bon', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('typing:bests', '{"en-15":90}');
      localStorage.setItem('typing:settings', '{"lang":"en","duration":15}');
      sessionStorage.setItem('seeded', '1');
    }
  });
  await frozenClock(page, EN);
  await field(page).click();
  await page.keyboard.type('the be ');
  await page.clock.runFor(15000);
  await expect(page.locator('[data-tt-best]')).toHaveText('Your best in English, 15 seconds: 90 WPM.');
  await expect(page.locator('[data-tt-missed-box]')).toBeHidden();
});

test('version française : nombres et textes', async ({ page }) => {
  await frozenClock(page, FR);
  await expect(stat(page, 'time')).toHaveText('60 s');
  await expect(stat(page, 'accuracy')).toHaveText('100 %');
  await expect(word(page, 0)).toHaveText('le');
  await field(page).click();
  await page.keyboard.type('le la ');
  await page.clock.runFor(60000);
  await expect(page.locator('[data-tt-score]')).toHaveText('1 mot par minute');
  await expect(page.locator('[data-tt-best]')).toHaveText('Premier résultat en français, sur 60 secondes, enregistré comme record.');
});

for (const [url, scheme] of [[EN, 'light'], [FR, 'dark']] as const) {
  test(`accessibilité (axe) avant, pendant et après le test : ${url} ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await frozenClock(page, url);
    await page.clock.resume();
    await expectNoA11yViolations(page);
    await field(page).click();
    await page.keyboard.type(url === EN ? 'the bx the' : 'le lx le');
    await expectNoA11yViolations(page);
    await page.getByRole('radio', { name: url === EN ? '15 seconds' : '15 secondes' }).check({ force: true });
    await field(page).click();
    await page.keyboard.type(url === EN ? 'the bx ' : 'le lx ');
    await expect(page.locator('[data-tt-result]')).toBeVisible({ timeout: 20000 });
    await expectNoA11yViolations(page);
    await expectTargetSizes(page);
  });
}

test('texte et champ visibles sans défiler, pas de débordement à 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(EN);
  await expectNoHorizontalOverflow(page);
  const box = (await field(page).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(640);
});

test('touche morte : rien n’est compté pendant la composition, la lettre finale l’est', async ({ page }) => {
  await frozenClock(page, EN);
  await field(page).click();
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>('[data-tt-input]')!;
    input.value = '^';
    input.dispatchEvent(new InputEvent('input', { isComposing: true, data: '^' }));
  });
  await expect(page.locator('[data-tt]')).toHaveAttribute('data-state', 'ready');
  await expect(word(page, 0).locator('.c.is-wrong')).toHaveCount(0);
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>('[data-tt-input]')!;
    input.value = 't';
    input.dispatchEvent(new CompositionEvent('compositionend', { data: 't' }));
  });
  await expect(page.locator('[data-tt]')).toHaveAttribute('data-state', 'running');
  await expect(word(page, 0).locator('.c').first()).toHaveClass(/is-correct/);
});

test('le texte remonte quand le mot en cours passe à la ligne suivante', async ({ page }) => {
  await frozenClock(page, EN);
  await field(page).click();
  const track = page.locator('[data-tt-words]');
  await expect(track).toHaveAttribute('style', /^$|transform: translateY\(0px\)|translateY\(-?0px\)/);
  // 80 mots courts dépassent deux lignes, même sur un écran large.
  for (let i = 0; i < 80; i++) await page.keyboard.insertText(i % 2 ? 'be ' : 'the ');
  const shift = await track.evaluate((el) => Number(/translateY\((-?[\d.]+)px\)/.exec(el.style.transform)?.[1] ?? 0));
  expect(shift).toBeLessThan(0);
  // Le mot en cours reste visible dans la zone de 3 lignes.
  const box = (await page.locator('.tt__words').boundingBox())!;
  const current = (await page.locator('[data-tt-words] .w.is-current').boundingBox())!;
  expect(current.y).toBeGreaterThanOrEqual(box.y);
  expect(current.y + current.height).toBeLessThanOrEqual(box.y + box.height);
});
