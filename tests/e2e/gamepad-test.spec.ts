import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, expectNoHorizontalOverflow, expectTargetSizes } from './helpers';

const EN = '/en/gamepad-test/';

/** Manette simulée : l'API Gamepad est remplacée par un objet que le test pilote. */
async function fakePad(page: Page, id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)') {
  await page.addInitScript((padId) => {
    localStorage.setItem('lang-suggest-dismissed', '1');
    const pad = {
      id: padId,
      index: 0,
      mapping: 'standard',
      connected: true,
      timestamp: 0,
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
      axes: [0, 0, 0, 0],
      vibrationActuator: { playEffect: async () => ((window as any).__vibrated = true, 'complete') },
    };
    let connected = false;
    (window as any).__pad = pad;
    (window as any).__connect = () => {
      connected = true;
      const e = new Event('gamepadconnected');
      Object.defineProperty(e, 'gamepad', { value: pad });
      window.dispatchEvent(e);
    };
    (window as any).__disconnect = () => {
      connected = false;
      const e = new Event('gamepaddisconnected');
      Object.defineProperty(e, 'gamepad', { value: pad });
      window.dispatchEvent(e);
    };
    navigator.getGamepads = () => (connected ? [pad as unknown as Gamepad] : []);
  }, id);
}

const press = (page: Page, i: number, value = 1) =>
  page.evaluate(([i, v]) => Object.assign((window as any).__pad.buttons[i], { pressed: v > 0.5, value: v }), [i, value] as const);
const axes = (page: Page, a: number[]) => page.evaluate((a) => ((window as any).__pad.axes = a), a);

test('attente, connexion, boutons testés, gâchette et joystick', async ({ page }) => {
  await fakePad(page);
  await page.goto(EN);
  await expect(page.getByRole('status')).toContainText('press any button');
  await page.evaluate(() => (window as any).__connect());
  await expect(page.getByRole('status')).toHaveText('Xbox Wireless Controller connected.');
  await press(page, 0);
  await expect(page.locator('[data-stat="buttons"]')).toHaveText('1 / 17');
  await press(page, 0, 0);
  await press(page, 7, 0.5);
  await expect(page.locator('[data-stat="rt"]')).toHaveText('50%');
  await axes(page, [0.5, -0.25, 0, 0]);
  await expect(page.locator('[data-stat="left"]')).toHaveText('x 0.50, y -0.25');
  await expect(page.locator('g[data-btn="0"]')).toHaveClass(/is-tested/);
});

test('libellés PlayStation pour une DualSense', async ({ page }) => {
  await fakePad(page, 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)');
  await page.goto(EN);
  await page.evaluate(() => (window as any).__connect());
  await expect(page.locator('g[data-btn="0"] text')).toHaveText('✕');
  await expect(page.locator('g[data-btn="4"] text')).toHaveText('L1');
});

test('dérive : compte à rebours, enregistrement, verdict et zone morte', async ({ page }) => {
  await fakePad(page);
  await page.clock.install();
  await page.goto(EN);
  await page.evaluate(() => (window as any).__connect());
  await axes(page, [0.12, 0, 0.01, 0]);
  await page.getByRole('button', { name: 'Measure stick drift' }).click();
  await expect(page.getByText(/Let go of the sticks/)).toBeVisible();
  await page.clock.runFor(3500);
  await expect(page.getByText(/Recording, don’t touch the sticks/)).toBeVisible();
  await page.clock.runFor(5500);
  await expect(page.getByText('Left stick: noticeable drift (12%). Suggested dead zone: 14%.')).toBeVisible();
  await expect(page.getByText('Right stick: no drift (1%). Suggested dead zone: 3%.')).toBeVisible();
});

test('vibration et déconnexion', async ({ page }) => {
  await fakePad(page);
  await page.goto(EN);
  await page.evaluate(() => (window as any).__connect());
  await page.getByRole('button', { name: 'Test vibration' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__vibrated)).toBe(true);
  await page.evaluate(() => (window as any).__disconnect());
  await expect(page.getByRole('status')).toHaveText('Controller disconnected. Reconnect it and press a button.');
  await expect(page.getByRole('button', { name: 'Measure stick drift' })).toHaveAttribute('aria-disabled', 'true');
});

test('navigateur sans API Gamepad', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: undefined }));
  await page.goto(EN);
  await expect(page.getByRole('status')).toContainText('This browser can’t read game controllers.');
});

for (const path of [EN, '/fr/test-manette/']) {
  test(`${path} : premier écran, accessibilité clair/sombre, 320 px`, async ({ page }) => {
    await fakePad(page);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await page.evaluate(() => (window as any).__connect());
      await expect(page.locator('[data-pad-svg]')).toBeInViewport();
      await page.locator('.pad__raw summary').click();
      await expectNoA11yViolations(page);
    }
    await page.setViewportSize({ width: 320, height: 640 });
    await expectNoHorizontalOverflow(page);
    await expectTargetSizes(page);
  });
}

test('chaque nouveau bouton est annoncé aux lecteurs d’écran', async ({ page }) => {
  await fakePad(page);
  await page.goto(EN);
  await page.evaluate(() => (window as any).__connect());
  await press(page, 3);
  await expect(page.locator('#announcer')).toHaveText('Y works. 1 of 17 buttons tested.');
});

test('manette non standard : prévenue, valeurs brutes disponibles', async ({ page }) => {
  await fakePad(page, 'Generic USB Joystick (Vendor: 0079 Product: 0006)');
  await page.goto(EN);
  await page.evaluate(() => {
    (window as any).__pad.mapping = '';
    (window as any).__connect();
  });
  await expect(page.getByRole('status')).toContainText('doesn’t use the standard layout');
  await page.locator('.pad__raw summary').click();
  await expect(page.locator('[data-pad-raw-axes] li').first()).toHaveText('Axis 0: 0.000');
});

test('déconnexion pendant la mesure de dérive : mesure annulée', async ({ page }) => {
  await fakePad(page);
  await page.clock.install();
  await page.goto(EN);
  await page.evaluate(() => (window as any).__connect());
  await page.getByRole('button', { name: 'Measure stick drift' }).click();
  await page.clock.runFor(4000);
  await page.evaluate(() => (window as any).__disconnect());
  await expect(page.locator('[data-pad-drift-out]')).toBeEmpty();
  await expect(page.getByRole('button', { name: 'Measure stick drift' })).toHaveAttribute('aria-disabled', 'true');
});
