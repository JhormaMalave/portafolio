// Genera el CV en PDF, en los dos idiomas, a partir del contenido del sitio. Se usa con `npm run cv`.
// Repítelo si cambia algo en `src/content/`. Las páginas que imprime no se publican.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { LANGUAGES } from '../src/i18n/languages.ts';
import { ORIGIN, PUBLIC, serveFrom } from './site.ts';

const folder = mkdtempSync(join(tmpdir(), 'cv-'));
try {
  execFileSync('npx', ['astro', 'build', '--outDir', folder], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, PRINT_CV: 'true' },
  });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await serveFrom(page, folder);
  for (const language of LANGUAGES) {
    await page.goto(`${ORIGIN}/print-cv/${language}/`);
    // El nombre del archivo sale del perfil, a través de la propia página.
    const file = await page.locator('meta[name="file"]').getAttribute('content');
    if (!file) throw new Error('Falta `cv` en src/content/profile.yaml');
    await page.pdf({
      path: join(PUBLIC, file),
      format: 'Letter',
      tagged: true,
      preferCSSPageSize: true,
    });
  }
  await browser.close();
} finally {
  rmSync(folder, { recursive: true });
}
