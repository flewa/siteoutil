import { expect, test } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/mic-test/';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lang-suggest-dismissed', '1'));
});

test.describe('avec un micro simulé (bip de Chromium/Edge)', () => {
  test.use({ permissions: ['microphone'] });

  test('démarrer : niveau mesuré, verdict, infos, puis arrêter', async ({ page }) => {
    await page.goto(EN);
    await page.getByRole('button', { name: 'Test my microphone' }).click();
    // Le bouton Démarrer disparaît : le focus passe sur Arrêter au lieu de se perdre.
    await expect(page.getByRole('button', { name: 'Stop' })).toBeFocused();
    const meter = page.getByRole('meter', { name: 'Input level' });
    await expect.poll(async () => Number(await meter.getAttribute('aria-valuenow')), { timeout: 8000 }).toBeGreaterThan(0);
    await expect(page.locator('[data-mic]')).not.toHaveAttribute('data-verdict', 'waiting', { timeout: 8000 });
    await expect(page.locator('[data-info="channels"]')).not.toBeEmpty();
    await page.getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('button', { name: 'Test my microphone' })).toBeFocused();
    await expect(page.locator('[data-mic]')).toHaveAttribute('data-state', 'idle');
  });

  test('enregistrer 5 secondes puis réécouter', async ({ page }) => {
    test.slow();
    await page.goto(EN);
    await page.getByRole('button', { name: 'Test my microphone' }).click();
    await page.getByRole('button', { name: 'Record 5 seconds' }).click();
    await expect(page.getByRole('button', { name: /Recording… \d s/ })).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByRole('button', { name: 'Record again' })).toBeVisible({ timeout: 10_000 });
    const audio = page.getByLabel('Your recording');
    await expect(audio).toBeVisible();
    await expect(audio).toHaveAttribute('src', /^blob:/);
  });

  test('accessibilité WCAG 2.2 AA en écoute, clair et sombre (EN et FR)', async ({ page }) => {
    for (const [path, start] of [
      [EN, 'Test my microphone'],
      ['/fr/test-micro/', 'Tester mon micro'],
    ] as const) {
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await page.getByRole('button', { name: start }).click();
        await expect(page.locator('[data-mic]')).toHaveAttribute('data-state', 'live');
        await expectNoA11yViolations(page);
      }
    }
  });
});

test('autorisation refusée : message clair et bouton Réessayer', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'fr-FR' });
  await context.addInitScript(() => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    // Simule le refus de l'utilisateur, quel que soit le navigateur de test.
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
  const page = await context.newPage();
  await page.goto('/fr/test-micro/');
  await page.getByRole('button', { name: 'Tester mon micro' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'L’accès au micro est bloqué' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  await context.close();
});

test('micro occupé par une autre application', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('busy', 'NotReadableError'));
  });
  await page.goto(EN);
  await page.getByRole('button', { name: 'Test my microphone' }).click();
  await expect(page.getByRole('status')).toContainText('Another app is using your microphone.');
  // Annoncé une seule fois : par la zone de statut, pas aussi par l'annonceur global.
  await expect(page.locator('#announcer')).toBeEmpty();
});

for (const path of [EN, '/fr/test-micro/']) {
  test(`${path} : bouton et niveau visibles sans défiler, 320 px sans débordement`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('[data-mic-start]')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('meter')).toBeInViewport();
    await expectNoA11yViolations(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await expectNoHorizontalOverflow(page);
    await expectTargetSizes(page);
  });
}

test.describe('cas limites', () => {
  test.use({ permissions: ['microphone'] });

  test('micro débranché pendant le test : message et retour à l’accueil de l’outil', async ({ page }) => {
    await page.addInitScript(() => {
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        const stream = await original(constraints);
        (window as unknown as { __track: MediaStreamTrack }).__track = stream.getAudioTracks()[0]!;
        return stream;
      };
    });
    await page.goto(EN);
    await page.getByRole('button', { name: 'Test my microphone' }).click();
    await expect(page.locator('[data-mic]')).toHaveAttribute('data-state', 'live');
    await page.evaluate(() => (window as unknown as { __track: MediaStreamTrack }).__track.dispatchEvent(new Event('ended')));
    await expect(page.getByRole('status')).toHaveText('The microphone was disconnected. Plug it back in, then start again.');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused();
  });
});

test.describe('ressources', () => {
  test.use({ permissions: ['microphone'] });

  test('changer de micro pendant la demande ne laisse aucun flux ouvert en trop', async ({ page }) => {
    await page.addInitScript(() => {
      const tracks: MediaStreamTrack[] = [];
      (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks = tracks;
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        // Réponse lente : laisse le temps de relancer un démarrage pendant l'attente.
        await new Promise((r) => setTimeout(r, 300));
        const stream = await original(constraints);
        tracks.push(...stream.getTracks());
        return stream;
      };
    });
    await page.goto(EN);
    const root = page.locator('[data-mic]');
    // Deux démarrages qui se chevauchent (comme un changement de micro pendant l'attente).
    await page.evaluate(() => {
      const btn = document.querySelector<HTMLButtonElement>('[data-mic-start]')!;
      btn.click();
      btn.removeAttribute('aria-disabled');
      btn.click();
    });
    await expect(root).toHaveAttribute('data-state', 'live');
    await page.waitForTimeout(500);
    const live = await page.evaluate(
      () => (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks.filter((t) => t.readyState === 'live').length,
    );
    expect(live).toBe(1);
    await page.getByRole('button', { name: 'Stop' }).click();
    const after = await page.evaluate(
      () => (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks.filter((t) => t.readyState === 'live').length,
    );
    expect(after).toBe(0);
  });
});

test('navigateur sans accès au micro : explication, pas de bouton inutile', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }));
  await page.goto(EN);
  await expect(page.getByRole('status')).toContainText('This browser can’t use the microphone.');
  await expect(page.locator('[data-mic-start]')).toBeHidden();
});
