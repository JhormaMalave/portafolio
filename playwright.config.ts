import { defineConfig, devices } from '@playwright/test';

// Puerto distinto al de `npm run dev` para no probar por error el servidor de desarrollo.
const url = 'http://localhost:4322';
const inCI = Boolean(process.env['CI']);

export default defineConfig({
  testDir: 'tests',
  forbidOnly: inCI,
  // Sin reintentos: una prueba que falla a veces es un problema que hay que ver.
  retries: 0,
  reporter: inCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    // Sin `--ignore-lock`, Astro pasa a segundo plano cuando lo ejecuta un agente de IA
    // y Playwright interpreta que el servidor se ha caído.
    command: 'npm run preview -- --port 4322 --ignore-lock',
    url,
    reuseExistingServer: false,
  },
});
