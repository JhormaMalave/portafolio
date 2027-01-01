import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { LANGUAGES, PAGES, PATHS, TEXTS } from '../src/i18n/languages.ts';
import { openPage } from './open-page.ts';

const SITE = 'https://portafolio.jhormamalave.workers.dev';
const MISSING = '/no-existe/';
const ALL = PAGES.flatMap((pageId) =>
  LANGUAGES.map((language) => ({ pageId, language, path: PATHS[pageId][language] })),
);

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`axe no encuentra fallos de accesibilidad (${colorScheme})`, () => {
    test.use({ colorScheme });
    for (const path of [...ALL.map((page) => page.path), MISSING]) {
      test(path, async ({ page }) => {
        await openPage(page, path);
        if (path.includes('terminal')) {
          // Con respuestas en pantalla, que es como se usa.
          const buttons = page.locator('.shortcuts button');
          for (const button of (await buttons.all()).slice(0, -1)) await button.click();
        }
        const { violations, passes } = await new AxeBuilder({ page }).analyze();
        expect(passes.length).toBeGreaterThan(10);
        expect(
          violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
        ).toEqual([]);
      });
    }
  });
}

test('cada página tiene su propia descripción y lo necesario para compartirla', async ({
  page,
}) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const { language, path } of ALL) {
    await page.goto(path);
    const read = async (selector: string, name = 'content') =>
      (await page.locator(`head ${selector}`).getAttribute(name)) ?? '';
    const title = await page.title();
    const description = await read('meta[name="description"]');
    titles.add(`${language} ${title}`); // «Terminal» se escribe igual en los dos idiomas.
    descriptions.add(description);
    // Los buscadores cortan las descripciones más largas.
    expect(description.length, path).toBeLessThanOrEqual(160);
    expect(await read('link[rel="canonical"]', 'href')).toBe(`${SITE}${path}`);
    expect(await read('meta[property="og:url"]')).toBe(`${SITE}${path}`);
    expect(await read('meta[property="og:title"]')).toBe(title);
    expect(await read('meta[property="og:description"]')).toBe(description);
    expect(await read('meta[property="og:image:alt"]')).toBe(TEXTS[language].shareAlt);
    expect(await read('meta[property="og:image"]')).toBe(`${SITE}/share-${language}.png`);
  }
  expect(titles.size).toBe(ALL.length);
  expect(descriptions.size).toBe(ALL.length);
});

test('la imagen para compartir y el icono existen', async ({ request }) => {
  for (const language of LANGUAGES) {
    const image = await (await request.get(`/share-${language}.png`)).body();
    expect(image.subarray(1, 4).toString()).toBe('PNG');
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1200, 630]);
  }
  const icon = await request.get('/favicon.svg');
  expect(icon.headers()['content-type']).toContain('image/svg+xml');
});

test('el mapa del sitio tiene todas las páginas, y todas existen', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url = '']) => url);
  expect(locations).toEqual(ALL.map(({ path }) => `${SITE}${path}`));
  for (const url of locations)
    expect((await request.get(new URL(url).pathname)).status(), url).toBe(200);
});

test('ninguna página pide aparecer en los buscadores', async ({ page }) => {
  // Si se decide que aparezca (decisión 0018), esta prueba debe cambiar en el mismo PR.
  for (const path of [...ALL.map(({ path }) => path), MISSING]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  }
});

test('la licencia excluye el contenido personal', () => {
  expect(readFileSync('LICENSE', 'utf8')).toContain('MIT License');
  expect(readFileSync('README.md', 'utf8')).toMatch(/src\/content\/.*derechos reservados/);
});
