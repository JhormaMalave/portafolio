import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { LANGUAGES, PAGES, PATHS, TEXTS } from '../src/i18n/languages.ts';
import { CV, PHONE } from './content.ts';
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
        // Sin esto, axe no mide el texto que queda fuera de la pantalla o bajo la barra fija.
        await page.addStyleTag({
          content: '.screen { height: auto !important; } .taskbar { position: static !important; }',
        });
        const { violations, passes, incomplete } = await new AxeBuilder({ page }).analyze();
        expect(passes.length).toBeGreaterThan(10);
        expect(
          violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
        ).toEqual([]);
        expect(incomplete.map(({ id }) => id)).toEqual([]);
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
    expect(await read('meta[property="og:type"]')).toBe('website');
    expect(await read('meta[property="og:image:width"]')).toBe('1200');
    expect(await read('meta[property="og:image:height"]')).toBe('630');
    expect(await read('meta[name="twitter:card"]')).toBe('summary_large_image');
    expect(await read('link[rel="sitemap"]', 'href')).toBe('/sitemap.xml');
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

test('el CV está en los dos idiomas, ocupa dos páginas como mucho y no se publica su plantilla', async ({
  request,
}) => {
  const files = [];
  for (const language of LANGUAGES) {
    const response = await request.get(CV?.[language] ?? '/sin-cv/');
    expect(response.headers()['content-type']).toContain('application/pdf');
    const pdf = (await response.body()).toString('latin1');
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pdf).toContain(`/Lang (${language})`);
    expect(Number(/\/Count (\d+)/.exec(pdf)?.[1])).toBeLessThanOrEqual(2);
    files.push(pdf);
    expect((await request.get(`/print-cv/${language}/`)).status()).toBe(404);
  }
  expect(new Set(files).size).toBe(LANGUAGES.length);
});

test('el teléfono del CV no sale en ninguna página', async ({ request }) => {
  const digits = PHONE.replace(/\D/g, '').slice(-7);
  expect(digits).toMatch(/^\d{7}$/);
  for (const { path } of ALL) {
    const html = await (await request.get(path)).text();
    expect(html.replace(/[\s-]/g, ''), path).not.toContain(digits);
  }
});

test('el mapa del sitio tiene todas las páginas en los dos idiomas, y todas existen', async ({
  page,
  request,
}) => {
  const response = await request.get('/sitemap.xml');
  expect(response.headers()['content-type']).toMatch(/^(application|text)\/xml/);
  await page.goto(PATHS.home.es);
  const entries = await page.evaluate(
    (xml) => {
      const sitemap = new DOMParser().parseFromString(xml, 'application/xml');
      if (sitemap.querySelector('parsererror')) return 'XML no válido';
      return [...sitemap.querySelectorAll('url')].map((url) => ({
        location: url.querySelector('loc')?.textContent,
        alternates: [...url.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link')].map(
          (link) => [link.getAttribute('hreflang'), link.getAttribute('href')],
        ),
      }));
    },
    await response.text(),
  );
  expect(entries).toEqual(
    ALL.map(({ pageId, path }) => ({
      location: `${SITE}${path}`,
      alternates: LANGUAGES.map((language) => [language, `${SITE}${PATHS[pageId][language]}`]),
    })),
  );
  for (const { path } of ALL) expect((await request.get(path)).status(), path).toBe(200);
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
  expect(readFileSync('README.md', 'utf8')).toMatch(
    /src\/content\/.* no: tienen todos los derechos reservados/,
  );
  expect(readFileSync('src/content/LICENSE', 'utf8')).toContain('All rights reserved');
});
