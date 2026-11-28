import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/image-converter/';
const FR = '/fr/convertisseur-image/';

/** PNG RGBA minimal fabriqué à la main (pixels donnés ligne par ligne). */
function makePng(width: number, height: number, rgba: number[]): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8 bits, RGBA
  const rows: number[] = [];
  for (let y = 0; y < height; y++) rows.push(0, ...rgba.slice(y * width * 4, (y + 1) * width * 4));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.from(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** 16 × 16 : moitié gauche rouge opaque, moitié droite totalement transparente. */
const PNG = makePng(16, 16, Array.from({ length: 16 * 16 }, (_, i) => (i % 16 < 8 ? [255, 0, 0, 255] : [0, 0, 0, 0])).flat());

/** La politique de sécurité du site en production (public/_headers), rejouée sur le serveur de test. */
const CSP = /Content-Security-Policy: (.+)/.exec(readFileSync('public/_headers', 'utf8'))![1]!.trim();

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
  await page.route('**/*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': CSP } });
  });
});

const input = (page: Page) => page.locator('input[type="file"]');
const items = (page: Page) => page.locator('[data-conv-list] li');

/**
 * Fichier produit : octets lus sur le fichier réellement téléchargé, pixels lus sur l'aperçu affiché
 * (la CSP de production interdit fetch(blob:), et la page n'en a pas besoin).
 */
async function output(page: Page, index = 0) {
  const item = page.locator('[data-conv-list] li').nth(index);
  const [download] = await Promise.all([page.waitForEvent('download'), item.locator('[data-download]').click()]);
  const bytes = readFileSync((await download.path())!);
  await expect(item.locator('.thumb')).toHaveJSProperty('complete', true);
  const view = await item.locator('.thumb').evaluate((img: HTMLImageElement) => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    // Pixel du coin en bas à droite : loin du rouge, que la compression JPG fait déborder sur ses voisins.
    return { width: img.naturalWidth, height: img.naturalHeight, corner: [...ctx.getImageData(c.width - 1, c.height - 1, 1, 1).data] };
  });
  return { name: download.suggestedFilename(), head: [...bytes.subarray(0, 4)], bytes, ...view };
}

test('PNG → JPG : fond blanc à la place de la transparence, tailles, téléchargement', async ({ page }) => {
  await page.goto(EN);
  await input(page).setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await expect(items(page)).toHaveCount(1);
  await expect(items(page).first().locator('.status')).toHaveText(/kB → .*kB \(.*%\)/);
  const out = await output(page);
  expect(out.head.slice(0, 3)).toEqual([0xff, 0xd8, 0xff]);
  expect(out.name).toBe('logo.jpg');
  expect([out.width, out.height]).toEqual([16, 16]);
  // Zone transparente → blanc (et pas noir) ; tolérance pour la compression JPG.
  for (const channel of out.corner.slice(0, 3)) expect(channel).toBeGreaterThan(240);
  await expect(items(page).first().getByRole('link', { name: 'Download logo.jpg' })).toBeVisible();
  await expect(page.locator('#announcer')).toHaveText('logo.png converted.');
});

test('PNG garde la transparence ; changer de format reconvertit la liste ; réglages mémorisés', async ({ page }) => {
  await page.goto(EN);
  await input(page).setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await expect(items(page).first().locator('[data-download]')).toBeVisible();
  await page.getByRole('radio', { name: 'PNG' }).check({ force: true });
  await expect(page.getByLabel('JPG quality')).toBeHidden();
  await expect(items(page).first().locator('[data-download]')).toHaveAttribute('download', 'logo.png');
  const out = await output(page);
  expect(out.head).toEqual([0x89, 0x50, 0x4e, 0x47]);
  expect(out.corner).toEqual([0, 0, 0, 0]);

  await page.reload();
  await expect(page.getByRole('radio', { name: 'PNG' })).toBeChecked();
});

test('HEIC d’iPhone → JPG avec la politique de sécurité de production (décodeur WebAssembly)', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(FR);
  await input(page).setInputFiles('tests/fixtures/example.heic');
  await expect(items(page).first().locator('[data-download]')).toBeVisible({ timeout: 30000 });
  await expect(items(page).first().locator('.status')).toContainText('→');
  const out = await output(page);
  expect(out.head.slice(0, 3)).toEqual([0xff, 0xd8, 0xff]);
  expect([out.width, out.height]).toEqual([1280, 854]);
  expect(out.name).toBe('example.jpg');
  expect(errors.filter((e) => /Content Security Policy|wasm/i.test(e))).toEqual([]);

});

test('AVIF → JPG', async ({ page }) => {
  await page.goto(EN);
  await input(page).setInputFiles('tests/fixtures/example.avif');
  await expect(items(page).first().locator('[data-download]')).toBeVisible({ timeout: 30000 });
  const out = await output(page);
  expect(out.head.slice(0, 3)).toEqual([0xff, 0xd8, 0xff]);
  expect(out.width).toBeGreaterThan(100);
});

test('fichier qui n’est pas une image : erreur claire, annoncée', async ({ page }) => {
  await page.goto(EN);
  await input(page).setInputFiles({ name: 'notes.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('this is not an image at all, just text') });
  await expect(items(page).first().locator('.status')).toHaveText('Not converted: this file isn’t an image format the converter can read.');
  await expect(items(page).first()).toHaveClass(/is-error/);
  await expect(items(page).first().locator('[data-download]')).toBeHidden();
  await expect(page.locator('#announcer')).toHaveText('notes.jpg could not be converted.');
});

test('plusieurs images : ZIP aux noms uniques, retirer, tout effacer', async ({ page }) => {
  await page.goto(EN);
  await input(page).setInputFiles([
    { name: 'photo.png', mimeType: 'image/png', buffer: PNG },
    { name: 'Photo.webp', mimeType: 'image/png', buffer: PNG },
    { name: 'other.png', mimeType: 'image/png', buffer: PNG },
  ]);
  await expect(page.locator('[data-download]:visible')).toHaveCount(3);
  await expect(page.locator('#announcer')).toHaveText('All images converted.');
  const zipBtn = page.getByRole('button', { name: 'Download all (3) as ZIP' });
  const [download] = await Promise.all([page.waitForEvent('download'), zipBtn.click()]);
  expect(download.suggestedFilename()).toBe('converted-images.zip');
  const entries = unzipSync(new Uint8Array(readFileSync((await download.path())!)));
  expect(Object.keys(entries).sort()).toEqual(['Photo (2).jpg', 'other.jpg', 'photo.jpg']);
  expect([...entries['photo.jpg']!.slice(0, 3)]).toEqual([0xff, 0xd8, 0xff]);

  await page.getByRole('button', { name: 'Remove Photo.webp' }).click();
  await expect(items(page)).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Remove other.png' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Download all (2) as ZIP' })).toBeVisible();

  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(items(page)).toHaveCount(0);
  await expect(page.locator('[data-conv-bulk]')).toBeHidden();
  await expect(input(page)).toBeFocused();
});

test('version française : textes et tailles', async ({ page }) => {
  await page.goto(FR);
  await input(page).setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await expect(items(page).first().locator('.status')).toHaveText(/ko → .*ko \(.*%\)/);
  await expect(items(page).first().getByRole('link', { name: 'Télécharger logo.jpg' })).toBeVisible();
  await expect(page.getByText('la position GPS et les informations de l’appareil sont retirées')).toBeVisible();
});

for (const [url, scheme] of [[EN, 'light'], [FR, 'dark']] as const) {
  test(`accessibilité (axe) avant et après conversion : ${url} ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(url);
    await expectNoA11yViolations(page);
    await input(page).setInputFiles([
      { name: 'logo.png', mimeType: 'image/png', buffer: PNG },
      { name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('nope, not a png file at all') },
    ]);
    await expect(page.locator('[data-download]:visible')).toHaveCount(1);
    await expect(page.locator('li.is-error')).toHaveCount(1);
    await expectNoA11yViolations(page);
    await expectTargetSizes(page);
  });
}

test('sélection de fichiers visible sans défiler ; pas de débordement à 320 px', async ({ page }) => {
  await page.goto(EN);
  const vp = page.viewportSize()!;
  const choose = (await page.locator('.filedrop__cta').boundingBox())!;
  expect(choose.y + choose.height).toBeLessThanOrEqual(vp.height);
  await page.setViewportSize({ width: 320, height: 640 });
  await input(page).setInputFiles({ name: 'a-very-long-file-name-from-a-phone-camera-20261128-123456.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-download]:visible')).toHaveCount(1);
  await expectNoHorizontalOverflow(page);
});

test('décodeur HEIC indisponible : erreur claire, les autres images continuent', async ({ page }) => {
  await page.route('**/vendor/**', (route) => route.abort());
  await page.goto(EN);
  await input(page).setInputFiles([
    { name: 'example.heic', mimeType: 'image/heic', buffer: readFileSync('tests/fixtures/example.heic') },
    { name: 'logo.png', mimeType: 'image/png', buffer: PNG },
  ]);
  await expect(items(page).first().locator('.status')).toHaveText('Not converted: the HEIC decoder couldn’t load. Check your connection and try again.', { timeout: 30000 });
  await expect(items(page).nth(1).locator('[data-download]')).toBeVisible();
});

test('qualité plus basse : fichier plus léger, statut remis à jour pendant la reconversion', async ({ page }) => {
  // Image de 64 × 64 avec du bruit : la qualité JPG change nettement la taille.
  let seed = 1;
  const noise = Array.from({ length: 64 * 64 }, () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return [seed & 255, (seed >> 8) & 255, (seed >> 16) & 255, 255];
  }).flat();
  await page.goto(EN);
  await input(page).setInputFiles({ name: 'noise.png', mimeType: 'image/png', buffer: makePng(64, 64, noise) });
  await expect(items(page).first().locator('[data-download]')).toBeVisible();
  const high = (await output(page)).bytes.length;
  await page.getByLabel('JPG quality').fill('40');
  await page.getByLabel('JPG quality').dispatchEvent('change');
  await expect(page.locator('[data-conv-quality-out]')).toHaveText('40%');
  await expect(items(page).first().locator('[data-download]')).toBeVisible();
  const low = (await output(page)).bytes.length;
  expect(low).toBeLessThan(high);
});

test('métadonnées retirées : un JPG avec bloc Exif (position GPS) ressort sans', async ({ page }) => {
  await page.goto(EN);
  // 1. Un vrai JPG, produit par l'outil lui-même.
  await input(page).setInputFiles({ name: 'base.png', mimeType: 'image/png', buffer: PNG });
  await expect(items(page).first().locator('[data-download]')).toBeVisible();
  const jpg = (await output(page)).bytes;
  // 2. On y insère, juste après le marqueur de début, un bloc APP1 Exif avec une entrée GPS (balise 0x8825).
  const tiff = Buffer.from([0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8, 0, 1, 0x88, 0x25, 0, 4, 0, 0, 0, 1, 0, 0, 0, 26, 0, 0, 0, 0, 0, 0]);
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), tiff]);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, (payload.length + 2) >> 8, (payload.length + 2) & 255]), payload]);
  const withExif = Buffer.concat([jpg.subarray(0, 2), app1, jpg.subarray(2)]);
  expect(withExif.includes('Exif')).toBe(true);
  await page.getByRole('button', { name: 'Clear all' }).click();
  // 3. Converti à nouveau : plus aucune trace du bloc Exif.
  await input(page).setInputFiles({ name: 'gps.jpg', mimeType: 'image/jpeg', buffer: withExif });
  await expect(items(page).first().locator('[data-download]')).toBeVisible();
  const out = (await output(page)).bytes;
  expect(out.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
  expect(out.includes('Exif')).toBe(false);
});

test('HEIC abîmé : erreur, puis un vrai HEIC passe quand même', async ({ page }) => {
  await page.goto(EN);
  const heic = readFileSync('tests/fixtures/example.heic');
  // En-tête HEIC valide, données tronquées.
  await input(page).setInputFiles({ name: 'broken.heic', mimeType: 'image/heic', buffer: heic.subarray(0, 4000) });
  await expect(items(page).first().locator('.status')).toContainText('Not converted', { timeout: 30000 });
  await input(page).setInputFiles({ name: 'good.heic', mimeType: 'image/heic', buffer: heic });
  await expect(items(page).nth(1).locator('[data-download]')).toBeVisible({ timeout: 30000 });
});
