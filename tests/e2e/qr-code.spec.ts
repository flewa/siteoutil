import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import jsQR from 'jsqr';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const PAGES = [
  { lang: 'en', path: '/en/qr-code-generator/', field: 'Web address', png: 'Download PNG' },
  { lang: 'fr', path: '/fr/generateur-qr-code/', field: 'Adresse web', png: 'Télécharger en PNG' },
] as const;

test.beforeEach(async ({ page }) => {
  // Pas de bandeau de suggestion de langue pendant les tests.
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

for (const p of PAGES) {
  test.describe(`QR code (${p.lang})`, () => {
    test('l’outil est utilisable sans défiler, jusqu’au bouton de téléchargement', async ({ page }) => {
      await page.goto(p.path);
      const input = page.getByLabel(p.field);
      await expect(input).toBeInViewport();
      await input.fill('example.com');
      const png = page.getByRole('button', { name: p.png });
      await expect(png).toBeVisible();
      // Visible en entier dans le premier écran, sans aucun défilement.
      expect(await page.evaluate(() => scrollY)).toBe(0);
      await expect(png).toBeInViewport({ ratio: 1 });
    });

    test('le PNG téléchargé se scanne et contient le lien', async ({ page }, info) => {
      await page.goto(p.path);
      await page.getByLabel(p.field).fill('example.com/menu');
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: p.png }).click()]);
      expect(download.suggestedFilename()).toBe('qr-code.png');
      const file = info.outputPath('qr.png');
      await download.saveAs(file);
      // Décodage : le navigateur lit le PNG, jsQR (côté Node) lit les pixels.
      const b64 = (await readFile(file)).toString('base64');
      const { width, height, pixels } = await page.evaluate(async (src) => {
        const img = new Image();
        img.src = `data:image/png;base64,${src}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = 300;
        c.height = 300;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0, 300, 300);
        return { width: 300, height: 300, pixels: Array.from(ctx.getImageData(0, 0, 300, 300).data) };
      }, b64);
      expect(jsQR(new Uint8ClampedArray(pixels), width, height)?.data).toBe('https://example.com/menu');
    });

    test('accessibilité WCAG 2.2 AA, clair et sombre, outil rempli', async ({ page }) => {
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        await page.goto(p.path);
        await page.getByLabel(p.field).fill('example.com');
        await page.locator('.qr__style summary').click();
        await page.locator('.faq__item summary').first().click();
        await expectNoA11yViolations(page);
      }
    });

    test('pas de débordement à 320 px et cibles d’au moins 24 px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(p.path);
      await page.locator('.qr__style summary').click();
      await expectNoHorizontalOverflow(page);
      await expectTargetSizes(page);
    });
  });
}

test.describe('QR code : comportement', () => {
  test('onglets au clavier (flèches, Début, Fin)', async ({ page }) => {
    await page.goto('/en/qr-code-generator/');
    const link = page.getByRole('tab', { name: 'Link' });
    await link.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Text' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'Text' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveAttribute('id', 'qr-panel-text');
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: 'Contact' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Link' })).toBeFocused();
  });

  test('le focus clavier est visible', async ({ page }) => {
    await page.goto('/en/qr-code-generator/');
    await page.keyboard.press('Tab'); // lien d'évitement
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
    expect(outline).not.toBe('none');
    await expect(page.locator(':focus')).toHaveText('Skip to the tool');
  });

  test('adresse invalide : message après sortie du champ, puis disparaît une fois corrigée', async ({ page }) => {
    await page.goto('/en/qr-code-generator/');
    const input = page.getByLabel('Web address');
    await input.fill('hello');
    await expect(page.getByText('Enter a web address, like example.com')).toBeHidden();
    await input.blur();
    await expect(page.getByText('Enter a web address, like example.com')).toBeVisible();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await input.fill('hello.com');
    await expect(page.getByText('Enter a web address, like example.com')).toBeHidden();
    await expect(page.getByRole('img', { name: 'QR code for: https://hello.com' })).toBeVisible();
  });

  test('texte trop long : le message dit combien retirer', async ({ page }) => {
    await page.goto('/en/qr-code-generator/');
    await page.getByRole('tab', { name: 'Text' }).click();
    await page.getByRole('textbox', { name: 'Text' }).fill('x'.repeat(2400));
    await expect(page.getByRole('alert')).toHaveText('Too much content for one QR code. Remove about 69 characters.');
    await expect(page.getByRole('button', { name: 'Download PNG' })).toBeHidden();
  });

  test('couleurs inversées : avertissement, puis « Swap colors » corrige', async ({ page }) => {
    await page.goto('/en/qr-code-generator/');
    await page.getByLabel('Web address').fill('example.com');
    await page.locator('.qr__style summary').click();
    await page.getByLabel('Code color').fill('#ffffff');
    await page.getByLabel('Background').fill('#000000');
    await expect(page.getByRole('status').filter({ hasText: 'Light code on a dark background' })).toBeVisible();
    await page.getByRole('button', { name: 'Swap colors' }).click();
    await expect(page.getByText('Light code on a dark background')).toBeHidden();
  });

  test('Wi-Fi : le mot de passe disparaît pour un réseau ouvert', async ({ page }) => {
    await page.goto('/en/qr-code-generator/');
    await page.getByRole('tab', { name: 'Wi-Fi' }).click();
    await page.getByLabel('Network name').fill('Cafe');
    await expect(page.getByLabel('Password')).toBeVisible();
    await page.getByLabel('Security').selectOption('nopass');
    await expect(page.getByLabel('Password')).toBeHidden();
    await expect(page.getByRole('img', { name: 'QR code for: Wi-Fi Cafe' })).toBeVisible();
  });

  test('logo : correction forcée sur Maximale, retrait possible', async ({ page }) => {
    await page.goto('/en/qr-code-generator/');
    await page.getByLabel('Web address').fill('example.com');
    await page.locator('.qr__style summary').click();
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'base64',
    );
    await page.locator('[data-qr-logo-input]').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: png });
    await expect(page.getByLabel('Error correction')).toBeDisabled();
    await expect(page.getByLabel('Error correction')).toHaveValue('H');
    await expect(page.locator('[data-qr-preview] image')).toHaveCount(1);
    await page.getByRole('button', { name: 'Remove logo' }).click();
    await expect(page.getByLabel('Error correction')).toBeEnabled();
    await expect(page.locator('[data-qr-preview] image')).toHaveCount(0);
  });

  test('SVG téléchargé : fichier SVG valide avec titre', async ({ page }) => {
    await page.goto('/en/qr-code-generator/');
    await page.getByLabel('Web address').fill('example.com');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download SVG' }).click()]);
    expect(download.suggestedFilename()).toBe('qr-code.svg');
    const svg = await readFile((await download.path())!, 'utf8');
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).toContain('<title>https://example.com</title>');
  });
});
