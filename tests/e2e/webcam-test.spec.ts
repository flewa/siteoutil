import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/webcam-test/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

test.describe('avec une caméra simulée (mire de Chromium/Edge)', () => {
  test.use({ permissions: ['camera'] });

  test('démarrer : image, mesures, puis arrêter', async ({ page }) => {
    await page.goto(EN);
    await page.getByRole('button', { name: 'Test my webcam' }).click();
    // Le bouton Démarrer disparaît : le focus va sur « Take a photo ».
    await expect(page.getByRole('button', { name: 'Take a photo' })).toBeFocused();
    await expect(page.getByRole('status')).toHaveText('Your webcam works.');
    await expect(page.getByLabel('Live image from your webcam')).toBeVisible();
    await expect(page.locator('[data-stat="resolution"]')).toHaveText(/^\d+ × \d+/);
    await expect(page.locator('[data-stat="fps"]')).toHaveText(/^\d+ images\/s$/, { timeout: 8000 });
    await expect(page.locator('[data-stat="lighting"]')).not.toHaveText('Measuring…', { timeout: 8000 });
    await page.getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('button', { name: 'Test my webcam' })).toBeFocused();
    await expect(page.getByLabel('Live image from your webcam')).toBeHidden();
  });

  test('photo : PNG aux dimensions de la vidéo', async ({ page }, info) => {
    await page.goto(EN);
    await page.getByRole('button', { name: 'Test my webcam' }).click();
    await expect(page.locator('[data-stat="resolution"]')).toHaveText(/^\d+ × \d+/);
    const [w, h] = (await page.locator('[data-stat="resolution"]').innerText()).match(/\d+/g)!.map(Number);
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Take a photo' }).click()]);
    expect(download.suggestedFilename()).toBe('webcam-photo.png');
    const file = info.outputPath('photo.png');
    await download.saveAs(file);
    const png = await readFile(file);
    // Largeur et hauteur sont dans l'en-tête IHDR du PNG.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([w, h]);
  });

  test('miroir : décocher retire l’effet miroir et le choix est mémorisé', async ({ page }) => {
    await page.goto(EN);
    await page.getByRole('button', { name: 'Test my webcam' }).click();
    const video = page.getByLabel('Live image from your webcam');
    await expect(video).toHaveClass(/is-mirrored/);
    await page.getByLabel('Mirror image').uncheck();
    await expect(video).not.toHaveClass(/is-mirrored/);
    await page.reload();
    await page.getByRole('button', { name: 'Test my webcam' }).click();
    await expect(page.getByLabel('Mirror image')).not.toBeChecked();
  });

  test('accessibilité WCAG 2.2 AA en direct, clair et sombre (EN et FR)', async ({ page }) => {
    for (const [path, start] of [
      [EN, 'Test my webcam'],
      ['/fr/test-webcam/', 'Tester ma webcam'],
    ] as const) {
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await page.getByRole('button', { name: start }).click();
        await expect(page.locator('[data-cam]')).toHaveAttribute('data-state', 'live');
        await expectNoA11yViolations(page);
      }
    }
  });

  test('deux démarrages qui se chevauchent ne laissent qu’un flux ouvert', async ({ page }) => {
    await page.addInitScript(() => {
      const tracks: MediaStreamTrack[] = [];
      (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks = tracks;
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (c) => {
        await new Promise((r) => setTimeout(r, 300));
        const s = await original(c);
        tracks.push(...s.getTracks());
        return s;
      };
    });
    await page.goto(EN);
    await page.evaluate(() => {
      const btn = document.querySelector<HTMLButtonElement>('[data-cam-start]')!;
      btn.click();
      btn.removeAttribute('aria-disabled');
      btn.click();
    });
    await expect(page.locator('[data-cam]')).toHaveAttribute('data-state', 'live');
    await page.waitForTimeout(500);
    const live = await page.evaluate(() => (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks.filter((t) => t.readyState === 'live').length);
    expect(live).toBe(1);
  });
});

test('caméra refusée : explication et Réessayer', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
  await page.goto('/fr/test-webcam/');
  await page.getByRole('button', { name: 'Tester ma webcam' }).click();
  await expect(page.getByRole('status')).toContainText('L’accès à la caméra est bloqué');
  await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  await expect(page.locator('#announcer')).toBeEmpty();
});

for (const path of [EN, '/fr/test-webcam/']) {
  test(`${path} : bouton visible sans défiler, 320 px sans débordement`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('[data-cam-start]')).toBeInViewport({ ratio: 1 });
    await expectNoA11yViolations(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await expectNoHorizontalOverflow(page);
    await expectTargetSizes(page);
  });
}

test.describe('cas limites', () => {
  test.use({ permissions: ['camera'] });

  test('caméra débranchée : message et focus sur Réessayer', async ({ page }) => {
    await page.addInitScript(() => {
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (c) => {
        const s = await original(c);
        (window as unknown as { __track: MediaStreamTrack }).__track = s.getVideoTracks()[0]!;
        return s;
      };
    });
    await page.goto(EN);
    await page.getByRole('button', { name: 'Test my webcam' }).click();
    await expect(page.locator('[data-cam]')).toHaveAttribute('data-state', 'live');
    await page.evaluate(() => (window as unknown as { __track: MediaStreamTrack }).__track.dispatchEvent(new Event('ended')));
    await expect(page.getByRole('status')).toHaveText('The camera was disconnected. Plug it back in, then start again.');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused();
  });
});

test('anneau de focus lisible sur le cadre vidéo foncé (≥ 3:1)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(EN);
  await page.locator('[data-cam-start]').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-cam-start]')).toBeFocused();
  const outline = await page.locator('[data-cam-start]').evaluate((el) => getComputedStyle(el).outlineColor);
  expect(outline).toBe('rgb(143, 163, 255)');
});

test('préférences corrompues : la qualité par défaut est gardée', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('webcam-test-prefs', JSON.stringify({ quality: '999', mirror: 'oui' })));
  await page.goto(EN);
  await expect(page.locator('[data-cam-quality]')).toHaveValue('1080');
});
