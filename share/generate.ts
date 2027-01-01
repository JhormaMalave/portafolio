// Genera la imagen que se ve al compartir un enlace: la ventana de Inicio, sin el resto.
// Se usa con `npm run share`, que compila antes el sitio. Repítelo si cambian el nombre o el cargo.
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from '@playwright/test';
import { LANGUAGES, PATHS } from '../src/i18n/languages.ts';

const DIST = join(import.meta.dirname, '../dist');
const OUTPUT = join(import.meta.dirname, '../public');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
};
const LAYOUT = `
  .taskbar, .skip-link, .window:not(.home), .facts, .bio { display: none !important; }
  .home { position: fixed; inset: 0; width: 620px; height: fit-content; margin: auto !important; zoom: 1.7; }
`;

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  colorScheme: 'light',
});
// Sirve los archivos compilados sin abrir ningún puerto.
await page.route('http://share.localhost/**', async (route) => {
  const { pathname } = new URL(route.request().url());
  const file = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  const contentType = TYPES[extname(file)] ?? 'application/octet-stream';
  await route.fulfill({ body: await readFile(join(DIST, file)), contentType });
});
for (const language of LANGUAGES) {
  await page.goto(`http://share.localhost${PATHS.home[language]}`);
  await page.addStyleTag({ content: LAYOUT });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(OUTPUT, `share-${language}.png`) });
}
await browser.close();
