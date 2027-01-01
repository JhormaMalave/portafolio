// Genera la imagen que se ve al compartir un enlace: la ventana de Inicio, sin el resto.
// Se usa con `npm run share`, que compila antes el sitio. Repítelo si cambian el nombre o el cargo.
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { LANGUAGES, PATHS } from '../src/i18n/languages.ts';
import { ORIGIN, PUBLIC, serveFrom } from './site.ts';

const LAYOUT = `
  .taskbar, .skip-link, .window:not(.home), .facts, .bio { display: none !important; }
  .home { position: fixed; inset: 0; width: 620px; height: fit-content; margin: auto !important; zoom: 1.7; }
`;

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  colorScheme: 'light',
});
await serveFrom(page, join(import.meta.dirname, '../dist'));
for (const language of LANGUAGES) {
  await page.goto(`${ORIGIN}${PATHS.home[language]}`);
  await page.addStyleTag({ content: LAYOUT });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(PUBLIC, `share-${language}.png`) });
}
await browser.close();
