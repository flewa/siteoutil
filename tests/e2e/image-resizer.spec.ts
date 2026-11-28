import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/social-media-image-resizer/';
const FR = '/fr/redimensionner-image-reseaux-sociaux/';

/** PNG RGBA fabriqué à la main ; `pixel(x, y)` donne [r, g, b, a]. */
function makePng(width: number, height: number, pixel: (x: number, y: number) => number[]): Buffer {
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
  ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((width * 4 + 1) * height);
  let o = 0;
  for (let y = 0; y < height; y++) {
    raw[o++] = 0;
    for (let x = 0; x < width; x++) for (const v of pixel(x, y)) raw[o++] = v;
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** 2000 × 1000 : moitié gauche rouge, moitié droite bleue. */
const RED_BLUE = makePng(2000, 1000, (x) => (x < 1000 ? [255, 0, 0, 255] : [0, 0, 255, 255]));
/** Petite image (agrandie dans tous les formats). */
const SMALL = makePng(300, 200, () => [0, 160, 0, 255]);

const CSP = /Content-Security-Policy: (.+)/.exec(readFileSync('public/_headers', 'utf8'))![1]!.trim();

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
  await page.route('**/*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': CSP } });
  });
});

async function open(page: Page, buffer: Buffer, name = 'photo.png', mimeType = 'image/png') {
  await page.locator('input[type="file"]').setInputFiles({ name, mimeType, buffer });
  await expect(page.locator('[data-rsz-stage]')).toBeVisible();
}

async function choose(page: Page, network: string, format?: string) {
  await page.selectOption('#rsz-network', network);
  if (format) await page.selectOption('#rsz-format', format);
}

/** Télécharge le fichier et le relit dans la page : taille, et couleur des points demandés (en fractions de l'image). */
async function download(page: Page, points: [number, number][] = []) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-rsz-download]').click()]);
  const bytes = readFileSync((await file.path())!);
  const decoded = await page.evaluate(
    async ([b64, pts]) => {
      const bin = atob(b64);
      const arr = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([arr]));
      const c = document.createElement('canvas');
      c.width = bmp.width;
      c.height = bmp.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const colors = pts.map(([fx, fy]) => [...ctx.getImageData(Math.min(c.width - 1, Math.floor(fx * c.width)), Math.min(c.height - 1, Math.floor(fy * c.height)), 1, 1).data]);
      return { width: bmp.width, height: bmp.height, colors };
    },
    [bytes.toString('base64'), points] as const,
  );
  return { name: file.suggestedFilename(), size: bytes.length, head: [...bytes.subarray(0, 4)], ...decoded };
}

const near = (actual: number[], expected: number[], tolerance = 24) =>
  expected.every((v, i) => Math.abs(actual[i]! - v) <= tolerance);

test('crops a photo to the default Instagram portrait size', async ({ page }) => {
  await page.goto(EN);
  await expect(page.locator('[data-rsz-size]')).toHaveText('1080 × 1350 px · 4:5');
  await open(page, RED_BLUE);
  await expect(page.locator('[data-rsz-download]')).toHaveText('Download 1080 × 1350 JPG');
  await expect(page.locator('[data-rsz-used]')).toHaveText('Uses 800 × 1000 px of your 2000 × 1000 px image.');
  // Centré : le bord entre le rouge et le bleu passe au milieu du cadre.
  const out = await download(page, [[0.1, 0.5], [0.9, 0.5]]);
  expect(out.name).toBe('photo-instagram-portrait-1080x1350.jpg');
  expect(out.head.slice(0, 3)).toEqual([0xff, 0xd8, 0xff]);
  expect([out.width, out.height]).toEqual([1080, 1350]);
  expect(near(out.colors[0]!, [255, 0, 0])).toBe(true);
  expect(near(out.colors[1]!, [0, 0, 255])).toBe(true);
  await expect(page.locator('[data-rsz-result]')).toContainText('Downloaded photo-instagram-portrait-1080x1350.jpg');
});

test('position slider moves the crop, and each format keeps its own crop', async ({ page }) => {
  await page.goto(EN);
  await choose(page, 'instagram', 'ig-square');
  await open(page, RED_BLUE);
  await expect(page.locator('#rsz-pos-y')).toBeDisabled(); // aucune marge verticale
  await page.locator('#rsz-pos-x').fill('0');
  await expect(page.locator('[data-rsz-pos-out="x"]')).toHaveText('0%');
  let out = await download(page, [[0.05, 0.5], [0.95, 0.5]]);
  expect(out.colors.every((c) => near(c, [255, 0, 0]))).toBe(true);

  await choose(page, 'youtube', 'yt-thumb');
  await expect(page.locator('#rsz-pos-x')).toHaveValue('50');
  await choose(page, 'instagram', 'ig-square');
  await expect(page.locator('#rsz-pos-x')).toHaveValue('0');
  out = await download(page, [[0.95, 0.5]]);
  expect(near(out.colors[0]!, [255, 0, 0])).toBe(true);
});

test('shows the whole image on a plain background, and keeps transparency-free PNG', async ({ page }) => {
  await page.goto(EN);
  await choose(page, 'instagram', 'ig-square');
  await open(page, RED_BLUE);
  await page.locator('#rsz-bg').selectOption('color');
  await page.locator('#rsz-color').fill('#00ff00');
  await page.getByRole('button', { name: 'Show whole image' }).click();
  await expect(page.locator('#rsz-zoom')).toHaveValue('50');
  await page.getByText('PNG', { exact: true }).click();
  const out = await download(page, [[0.5, 0.1], [0.25, 0.5], [0.75, 0.5], [0.5, 0.9]]);
  expect(out.name).toBe('photo-instagram-square-1080x1080.png');
  expect(out.head).toEqual([0x89, 0x50, 0x4e, 0x47]);
  expect(out.colors.map((c) => c.slice(0, 4))).toEqual([
    [0, 255, 0, 255],
    [255, 0, 0, 255],
    [0, 0, 255, 255],
    [0, 255, 0, 255],
  ]);
  // Le fond flouté remplit aussi les bandes (pas de vert, ni de transparence).
  await page.locator('#rsz-bg').selectOption('blur');
  const blurred = await download(page, [[0.5, 0.05]]);
  expect(blurred.colors[0]![3]).toBe(255);
  expect(blurred.colors[0]![1]).toBeLessThan(80);
});

test('keyboard moves and zooms the preview', async ({ page }) => {
  await page.goto(EN);
  await choose(page, 'instagram', 'ig-square');
  await open(page, RED_BLUE);
  const stage = page.locator('[data-rsz-stage]');
  await stage.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(page.locator('#rsz-pos-x')).not.toHaveValue('50');
  await page.keyboard.press('+');
  await expect(page.locator('#rsz-zoom')).toHaveValue('110');
  await page.keyboard.press('-');
  await page.keyboard.press('-');
  await expect(page.locator('#rsz-zoom')).toHaveValue('91');
  await page.keyboard.press('0');
  await expect(page.locator('#rsz-zoom')).toHaveValue('100');
  await expect(page.locator('#rsz-pos-x')).toHaveValue('50');
});

test('drag and mouse wheel move and zoom the photo', async ({ page, isMobile }) => {
  test.skip(isMobile, 'souris uniquement');
  await page.goto(EN);
  await choose(page, 'instagram', 'ig-square');
  await open(page, RED_BLUE);
  const box = (await page.locator('[data-rsz-stage]').boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 400, cy, { steps: 5 });
  await page.mouse.up();
  // Glissé vers la droite : on voit le bord gauche (rouge) de l'image.
  await expect(page.locator('#rsz-pos-x')).toHaveValue('0');
  await page.mouse.move(cx, cy);
  await page.mouse.wheel(0, -300);
  await expect.poll(async () => Number(await page.locator('#rsz-zoom').inputValue())).toBeGreaterThan(100);
});

test('warns when the photo has to be enlarged', async ({ page }) => {
  await page.goto(EN);
  await open(page, SMALL, 'small.png');
  await expect(page.locator('[data-rsz-warn]')).toHaveText(
    'The image will be enlarged to 1080 × 1350 px and may look blurry. Use a larger image if you can.',
  );
  await choose(page, CUSTOM_NETWORK);
  await page.locator('#rsz-w').fill('150');
  await page.locator('#rsz-h').fill('100');
  await page.locator('#rsz-h').press('Enter');
  await expect(page.locator('[data-rsz-warn]')).toBeEmpty();
});

const CUSTOM_NETWORK = 'custom';

test('custom size is clamped and downloaded exactly', async ({ page }) => {
  await page.goto(EN);
  await open(page, RED_BLUE);
  await choose(page, CUSTOM_NETWORK);
  await expect(page.locator('#rsz-format')).toBeHidden();
  await page.locator('#rsz-w').fill('99999');
  await page.locator('#rsz-w').press('Tab');
  await expect(page.locator('#rsz-w')).toHaveValue('6000');
  await page.locator('#rsz-w').fill('300');
  await page.locator('#rsz-h').fill('5');
  await page.locator('#rsz-h').press('Enter');
  await expect(page.locator('#rsz-h')).toHaveValue('16');
  await page.locator('#rsz-h').fill('200');
  await page.locator('#rsz-h').press('Enter');
  await expect(page.locator('[data-rsz-size]')).toHaveText('300 × 200 px · 3:2');
  const out = await download(page);
  expect(out.name).toBe('photo-300x200.jpg');
  expect([out.width, out.height]).toEqual([300, 200]);
});

test('respects the size limit of the network', async ({ page }) => {
  test.setTimeout(60_000);
  // Bruit pseudo-aléatoire : le pire cas pour la compression.
  let seed = 7;
  const rand = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return (seed >>> 16) & 0xff;
  };
  const noise = makePng(1280, 720, () => [rand(), rand(), rand(), 255]);
  await page.goto(EN);
  await choose(page, 'youtube', 'yt-thumb');
  await open(page, noise, 'noise.png');
  await page.getByText('PNG', { exact: true }).click();
  let out = await download(page);
  expect(out.size).toBeGreaterThan(2_000_000);
  await expect(page.locator('[data-rsz-result]')).toContainText('more than the 2 MB YouTube accepts. Choose JPG');
  await page.getByText('JPG', { exact: true }).click();
  out = await download(page);
  expect(out.size).toBeLessThanOrEqual(2_000_000);
});

test('remembers the format and file type', async ({ page }) => {
  await page.goto(EN);
  await choose(page, 'linkedin', 'li-banner');
  await open(page, RED_BLUE);
  await page.getByText('PNG', { exact: true }).click();
  await page.reload();
  await expect(page.locator('#rsz-network')).toHaveValue('linkedin');
  await expect(page.locator('#rsz-format')).toHaveValue('li-banner');
  await expect(page.locator('[data-rsz-size]')).toHaveText('1584 × 396 px · 4:1');
  await open(page, RED_BLUE);
  await expect(page.locator('[data-rsz-download]')).toHaveText('Download 1584 × 396 PNG');
  await expect(page.locator('[data-rsz-legend]')).toHaveText('Your profile photo covers the bottom left.');
});

test('opens an iPhone HEIC photo under the production CSP', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(EN);
  await open(page, readFileSync('tests/fixtures/example.heic'), 'IMG_0001.HEIC', 'image/heic');
  await expect(page.locator('[data-rsz-used]')).toContainText('of your 1280 × 854 px image', { timeout: 30_000 });
  const out = await download(page);
  expect(out.name).toBe('IMG_0001-instagram-portrait-1080x1350.jpg');
});

test('explains a file that is not an image, and keeps the current photo', async ({ page }) => {
  await page.goto(EN);
  await open(page, RED_BLUE);
  await page.locator('input[type="file"]').setInputFiles({ name: 'notes.png', mimeType: 'image/png', buffer: Buffer.from('not an image at all, sorry') });
  await expect(page.locator('[data-rsz-error]')).toHaveText(
    'This file isn’t an image the tool can read. Choose a JPG, PNG, HEIC, WebP or AVIF image.',
  );
  await expect(page.locator('[data-rsz-stage]')).toBeVisible();
  await expect(page.locator('[data-rsz-used]')).toContainText('2000 × 1000');
});

test('guides and their explanation follow the format', async ({ page }) => {
  await page.goto(EN);
  await open(page, RED_BLUE);
  await expect(page.locator('[data-rsz-legend]')).toBeHidden();
  await choose(page, 'instagram', 'ig-story');
  await expect(page.locator('[data-rsz-legend]')).toContainText('Shaded bands');
  await choose(page, 'youtube', 'yt-banner');
  await expect(page.locator('[data-rsz-legend]')).toContainText('the only part shown on every device');
  await page.getByText('Show guides').click();
  await expect(page.locator('[data-rsz-legend]')).toBeHidden();
});

test('French page, download button visible without scrolling on a phone', async ({ page }) => {
  await page.goto(FR);
  await expect(page.locator('[data-rsz-size]')).toHaveText('1080 × 1350 px · 4:5');
  await open(page, RED_BLUE, 'photo.png');
  const btn = page.locator('[data-rsz-download]');
  await expect(btn).toHaveText('Télécharger 1080 × 1350 JPG');
  await expect(btn).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-rsz-stage]')).toBeInViewport({ ratio: 1 });
  await choose(page, 'facebook', 'fb-link');
  await expect(page.locator('[data-rsz-size]')).toHaveText('1200 × 630 px · 1,9:1');
  await expect(page.locator('#rsz-format option').first()).toHaveText('Publication – 1080 × 1350');
});

test('accessibility: axe in light and dark themes, target sizes, 320 px', async ({ page }) => {
  await page.goto(EN);
  await expectNoA11yViolations(page);
  await open(page, SMALL, 'small.png');
  await choose(page, 'x', 'x-profile');
  await page.locator('#rsz-bg').selectOption('color');
  await expectNoA11yViolations(page);
  await expectTargetSizes(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalOverflow(page);
});

test('keyboard focus lands on the preview after opening a photo', async ({ page }) => {
  await page.goto(EN);
  await page.locator('input[type="file"]').focus();
  await open(page, RED_BLUE);
  await expect(page.locator('[data-rsz-stage]')).toBeFocused();
});

test('"Use another image" opens the file picker and replaces the photo', async ({ page }) => {
  await page.goto(EN);
  await open(page, RED_BLUE);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-rsz-change]').click()]);
  await chooser.setFiles({ name: 'small.png', mimeType: 'image/png', buffer: SMALL });
  await expect(page.locator('[data-rsz-used]')).toContainText('of your 300 × 200 px image');
  await expect(page.locator('[data-rsz-change]')).toBeFocused();
});

test('dropping a file on the preview replaces the photo', async ({ page }) => {
  await page.goto(EN);
  await open(page, RED_BLUE);
  const data = await page.evaluateHandle((b64) => {
    const bin = atob(b64);
    const dt = new DataTransfer();
    dt.items.add(new File([Uint8Array.from(bin, (c) => c.charCodeAt(0))], 'small.png', { type: 'image/png' }));
    return dt;
  }, SMALL.toString('base64'));
  await page.locator('[data-rsz-stage]').dispatchEvent('drop', { dataTransfer: data });
  await expect(page.locator('[data-rsz-used]')).toContainText('of your 300 × 200 px image');
});

test('pinching with two fingers zooms', async ({ page }) => {
  await page.goto(EN);
  await choose(page, 'instagram', 'ig-square');
  await open(page, RED_BLUE);
  await page.locator('[data-rsz-stage]').evaluate((stage) => {
    const r = stage.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const fire = (type: string, id: number, x: number) =>
      stage.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: cy, bubbles: true, isPrimary: id === 1 }));
    fire('pointerdown', 1, cx - 40);
    fire('pointerdown', 2, cx + 40);
    for (let k = 1; k <= 5; k++) fire('pointermove', 2, cx + 40 + k * 16);
    fire('pointerup', 1, cx - 40);
    fire('pointerup', 2, cx + 120);
  });
  // Écart des doigts de 80 à 160 px : zoom ×2 environ.
  await expect.poll(async () => Number(await page.locator('#rsz-zoom').inputValue())).toBeGreaterThan(180);
});

test('transparency: kept in PNG, filled with the background in JPG', async ({ page }) => {
  // 400 × 400, moitié haute transparente, moitié basse rouge.
  const half = makePng(400, 400, (_, y) => (y < 200 ? [0, 0, 0, 0] : [255, 0, 0, 255]));
  await page.goto(EN);
  await choose(page, 'instagram', 'ig-square');
  await open(page, half);
  await page.locator('#rsz-bg').selectOption('white');
  await page.getByText('PNG', { exact: true }).click();
  let out = await download(page, [[0.5, 0.25], [0.5, 0.75]]);
  expect(out.colors[0]![3]).toBe(0);
  expect(out.colors[1]).toEqual([255, 0, 0, 255]);
  await page.getByText('JPG', { exact: true }).click();
  out = await download(page, [[0.5, 0.25]]);
  expect(near(out.colors[0]!, [255, 255, 255, 255], 6)).toBe(true);
});

test('layout before and after opening a photo: blocks stacked in order, nothing overlaps', async ({ page }) => {
  // Régression : sur bureau, avant l'ouverture d'une image, la zone de dépôt était tassée à gauche et le texte
  // de confidentialité passait par-dessus les listes.
  const boxes = () =>
    page.evaluate(() =>
      ['.rsz__presets', '.rsz__drop', '.rsz__stage', '.rsz__primary', '.rsz__privacy']
        .map((sel) => document.querySelector<HTMLElement>(sel)!)
        .filter((el) => el.offsetParent !== null)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { sel: el.className.split(' ')[0], top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width };
        }),
    );
  const overlaps = (b: Awaited<ReturnType<typeof boxes>>) =>
    b.flatMap((x, i) =>
      b.slice(i + 1).filter((y) => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1).map((y) => `${x.sel} / ${y.sel}`),
    );
  await page.goto(EN);
  const before = await boxes();
  expect(overlaps(before)).toEqual([]);
  const [presets, drop, privacy] = before;
  expect(drop!.width).toBeCloseTo(presets!.width, 0);
  expect(drop!.top).toBeGreaterThan(presets!.bottom);
  expect(privacy!.top).toBeGreaterThan(drop!.bottom);
  await open(page, RED_BLUE);
  expect(overlaps(await boxes())).toEqual([]);
});
