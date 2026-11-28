import { defineConfig, devices } from '@playwright/test';

/**
 * Tests de bout en bout sur le site construit (astro preview), avec le Microsoft Edge installé sur la machine :
 * aucun navigateur à télécharger. `npm run build` doit avoir été lancé avant.
 */
const PORT = 4322;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'msedge',
    trace: 'retain-on-failure',
    // Micro et caméra simulés (bip et mire) : les tests de matériel tournent sans vrai périphérique.
    // L'autorisation reste à accorder test par test (permissions).
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Edge'], channel: 'msedge', viewport: { width: 1280, height: 800 } } },
    {
      name: 'mobile',
      use: { channel: 'msedge', viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
  ],
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    port: PORT,
    reuseExistingServer: true,
  },
});
