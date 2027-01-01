import { existsSync, readFileSync } from 'node:fs';

import { expect, test, type Page } from '@playwright/test';
import { loadGlyphs } from '../font/generate.ts';
import { LANGUAGES, PAGES, PATHS, TEXTS } from '../src/i18n/languages.ts';
import {
  earlierTitles,
  LINKEDIN,
  readField,
  EMAIL,
  CV,
  COMPANIES,
  EVIDENCE,
  singleLine,
} from './content.ts';
import { openPage } from './open-page.ts';

const MODES = [
  { mode: 'día', colorScheme: 'light' },
  { mode: 'noche', colorScheme: 'dark' },
] as const;
const MISSING = '/no-existe/';
const ALL = [
  ...PAGES.flatMap((pageId) => LANGUAGES.map((language) => PATHS[pageId][language])),
  MISSING,
];

/** Contraste de cada texto visible con el fondo que tiene detrás, según WCAG. */
const measureTexts = (page: Page) =>
  page.evaluate(() => {
    const read = (color: string) => (color.match(/[\d.]+/g) ?? []).map(Number);
    const luminance = (rgb: number[]) => {
      const [r = 0, g = 0, b = 0] = rgb.slice(0, 3).map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const backgroundBehind = (element: Element | null): number[] | null => {
      for (let e = element; e && e !== document.body; e = e.parentElement) {
        const color = read(getComputedStyle(e).backgroundColor);
        if ((color[3] ?? 1) === 1) return color;
      }
      return null; // Texto directamente sobre la trama del escritorio.
    };
    const seen = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const parent = walker.currentNode.parentElement;
      const text = walker.currentNode.textContent?.trim();
      if (!parent || !text || parent.closest('script, style')) continue;
      const background = backgroundBehind(parent);
      const color = read(getComputedStyle(parent).color);
      // La transparencia, propia o heredada, acerca el texto a su fondo.
      let alpha = color[3] ?? 1;
      for (let e: Element | null = parent; e; e = e.parentElement)
        alpha *= Number(getComputedStyle(e).opacity);
      const rendered = color
        .slice(0, 3)
        .map((v, i) => v * alpha + (background?.[i] ?? 0) * (1 - alpha));
      const [a, b] = [luminance(rendered), background ? luminance(background) : NaN];
      seen.push({
        text: text.slice(0, 40),
        contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      });
    }
    return seen;
  });

for (const { mode, colorScheme } of MODES) {
  for (const path of ALL) {
    test.describe(`${path} de ${mode}`, () => {
      test.use({ colorScheme });
      test.beforeEach(async ({ page }) => {
        await openPage(page, path);
        await page.evaluate(() => document.fonts.ready);
      });

      test('todos los textos tienen contraste AA', async ({ page }) => {
        const texts = await measureTexts(page);
        expect(texts.length).toBeGreaterThan(8);
        expect(texts.filter(({ contrast }) => !(contrast >= 4.5))).toEqual([]);
      });

      test('no hay desplazamiento horizontal, texto cortado ni ventanas superpuestas', async ({
        page,
      }) => {
        const failures = await page.evaluate(() => {
          const width = document.documentElement.clientWidth;
          return [...document.querySelectorAll('body *:not(script, .skip-link)')]
            .filter((e) => {
              const box = e.getBoundingClientRect();
              if (box.right > width + 0.5 || box.left < -0.5) return true;
              const { display, overflowY } = getComputedStyle(e);
              if (!(e instanceof HTMLElement) || display === 'inline') return false;
              return (
                e.scrollWidth > e.clientWidth + 1 ||
                (overflowY !== 'visible' && e.scrollHeight > e.clientHeight + 1)
              );
            })
            .map((e) => `${e.tagName}.${e.getAttribute('class') ?? ''}`);
        });
        expect(failures).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
          page.viewportSize()?.width,
        );

        const boxes = await page
          .locator('.window')
          .evaluateAll((v) => v.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
        const covered = boxes.flatMap((a, i) =>
          boxes
            .slice(i + 1)
            .filter(
              (b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
            ),
        );
        expect(covered).toEqual([]);
      });

      test('la fuente pixelada carga y tiene todos los caracteres que se usan', async ({
        page,
      }) => {
        const texts = await page.evaluate(() =>
          [...document.querySelectorAll('h1, h2, h3, p')]
            .filter((e) => getComputedStyle(e).fontFamily.startsWith('Fosforo'))
            .map((e) => e.textContent),
        );
        const glyphs = loadGlyphs();
        expect(texts.length).toBeGreaterThan(0);
        expect([...texts.join('').replace(/\s/g, ' ')].filter((c) => !glyphs.has(c))).toEqual([]);
        // `load()` falla si el archivo no es una fuente válida.
        const loaded = await page.evaluate(async () => {
          const fonts = [...document.fonts].filter(({ family }) => family === 'Fosforo');
          await Promise.all(fonts.map((font) => font.load()));
          return fonts.map(({ weight, status }) => `${weight} ${status}`).sort();
        });
        expect(loaded).toEqual(['700 loaded', 'normal loaded']);
      });
    });
  }
}

test.describe('portada', () => {
  for (const [language, role, experience] of [
    ['es', 'Desarrollador full stack', 'Desde 2021, casi siempre en remoto'],
    ['en', 'Full stack developer', 'Since 2021, mostly remote'],
  ] as const) {
    test(`dice quién es, qué hace y cómo contactarlo sin desplazarse (${language})`, async ({
      page,
    }) => {
      await page.goto(PATHS.home[language]);
      for (const locator of [
        page.getByRole('heading', { level: 1, name: 'Jhorma Malave', exact: true }),
        page.getByText(role, { exact: true }),
        page.getByText(experience),
        page.getByText(/Ruby on Rails, React/),
        page.getByRole('banner').getByRole('link', { name: TEXTS[language].pages.contact }),
      ]) {
        await expect(locator).toBeInViewport({ ratio: 1 });
      }
      await expect(page.getByRole('heading').first()).toHaveAccessibleName('Jhorma Malave');
    });
  }

  for (const language of LANGUAGES) {
    test(`da el contacto, enlaza al resto y muestra toda la trayectoria (${language})`, async ({
      page,
    }) => {
      await page.goto(PATHS.home[language]);
      const { pages, seeProjects, seeWork, openTerminal, downloadCv, career } = TEXTS[language];
      const contact = page.getByRole('region', { name: pages.contact });
      await expect(contact.getByRole('link', { name: EMAIL })).toHaveAttribute(
        'href',
        `mailto:${EMAIL}`,
      );
      await expect(contact.getByRole('link', { name: 'GitHub' })).toBeVisible();
      await expect(contact.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
        'href',
        LINKEDIN,
      );
      await expect(contact.getByRole('link', { name: downloadCv })).toHaveCount(CV ? 1 : 0);
      if (CV)
        await expect(contact.getByRole('link', { name: downloadCv })).toHaveAttribute(
          'href',
          CV[language],
        );

      const main = page.getByRole('main');
      await expect(main.getByRole('link', { name: seeProjects })).toHaveAttribute(
        'href',
        PATHS.projects[language],
      );
      await expect(main.getByRole('link', { name: seeWork })).toHaveAttribute(
        'href',
        PATHS.work[language],
      );
      await expect(main.getByRole('link', { name: openTerminal })).toHaveAttribute(
        'href',
        PATHS.terminal[language],
      );

      const companies = await page
        .getByRole('region', { name: career })
        .getByRole('heading', { level: 3 })
        .allInnerTexts();
      expect(companies.toSorted()).toEqual(COMPANIES.toSorted());
    });
  }

  test('muestra la hora de Caracas', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-04T18:05:00Z'));
    await page.goto(PATHS.home.es);
    await expect(page.getByText('Caracas (14:05, UTC−4)')).toBeVisible();
  });
});

test.describe('proyectos', () => {
  for (const language of LANGUAGES) {
    test(`el índice lleva a cada caso, y cada caso está completo (${language})`, async ({
      page,
    }) => {
      await page.goto(PATHS.projects[language]);
      const { problem, contribution, result, stack } = TEXTS[language];
      const links = page.locator('#projects').getByRole('link');
      const cases = page.locator('.case:has(dl)');
      expect(await links.count()).toBeGreaterThan(1);
      expect(await cases.count()).toBe(await links.count());
      for (const link of await links.all()) {
        const name = await link.innerText();
        await link.click();
        const id = ((await link.getAttribute('href')) ?? '').slice(1);
        const caseItem = page.locator(`#${id}`);
        await expect(caseItem).toHaveAccessibleName(name);
        await expect(caseItem.getByRole('heading', { name })).toBeInViewport({ ratio: 1 });
        await expect(caseItem.locator('dt')).toHaveText([problem, contribution, result, stack]);
        // Cada parte muestra su propio texto, y no el de otra ni el de otro idioma.
        const expected = ['problem', 'contribution', 'result', 'stack'].map((part) =>
          readField(id, part, language),
        );
        expect(expected.every(Boolean)).toBe(true);
        expect((await caseItem.locator('dd').allInnerTexts()).map(singleLine)).toEqual(expected);
        expect(name).toBe(readField(id, 'title', language));
      }
      const earlier = page.getByRole('region', { name: TEXTS[language].earlier });
      const titles = earlierTitles(language);
      expect(titles.length).toBeGreaterThan(1);
      await expect(earlier.getByRole('heading', { level: 3 })).toHaveText(titles);
    });
  }
});

test('«Cómo trabajo» enlaza cada paso a este repositorio', async ({ page }) => {
  for (const language of LANGUAGES) {
    await page.goto(PATHS.work[language]);
    const steps = page.getByRole('main').getByRole('listitem');
    await expect(steps).toHaveCount(4);
    for (const step of await steps.all()) {
      await expect(step.getByRole('link')).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/JhormaMalave\/portafolio\/./,
      );
    }
  }
});

test('las pruebas que enlaza «Cómo trabajo» existen en el repositorio', () => {
  expect(EVIDENCE.length).toBeGreaterThan(2);
  expect(EVIDENCE.filter((path) => !existsSync(path))).toEqual([]);
});

test('no queda contenido de ejemplo ni borradores', async ({ page }) => {
  for (const path of ALL) {
    await openPage(page, path);
    await expect(page.locator('body')).not.toContainText(
      /\[(EJEMPLO|SAMPLE|BORRADOR|DRAFT)\]|en construcción|under construction/i,
    );
    await expect(page.locator('a[href="#"], a[href=""], a:not([href])')).toHaveCount(0);
  }
});

test('una dirección inexistente da error 404 y ofrece volver en los dos idiomas', async ({
  page,
}) => {
  const response = await page.goto(MISSING);
  expect(response?.status()).toBe(404);
  for (const language of LANGUAGES) {
    const frame = page.getByRole('region', { name: TEXTS[language].notFound });
    await expect(frame).toHaveAttribute('lang', language);
    await expect(frame.getByRole('link', { name: TEXTS[language].goHome })).toHaveAttribute(
      'href',
      PATHS.home[language],
    );
  }
});

test('el modo cambia el aspecto, no el contenido', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-04T14:00:00Z')); // La hora forma parte del contenido.
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(PATHS.home.es);
  const html = await page.getByRole('main').innerHTML();
  await page.getByRole('button', { name: TEXTS.es.nightMode }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: TEXTS.es.dayMode })).toBeVisible();
  expect(await page.getByRole('main').innerHTML()).toBe(html);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('se lee todo y no se ofrece un botón que no funciona', async ({ page }) => {
    await page.goto(PATHS.home.es);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Caracas', { exact: true })).toBeVisible();
    await expect(page.locator('[data-toggle-mode]')).toBeHidden();
  });
});

test('sin light-dark() se conservan los colores de día y el foco', async ({ page }) => {
  await page.route('**/*.css', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replaceAll('light-dark(', 'no-existe('),
    });
  });
  await page.goto(PATHS.home.es);
  const link = page.getByRole('banner').getByRole('link', { name: 'Proyectos', exact: true });
  await page.keyboard.press('Tab');
  await link.focus();
  expect(await link.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
  expect(await page.locator('.taskbar').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(
    'rgb(217, 210, 195)',
  );
});

test('los colores de respaldo son los de día', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const pairs = [...css.matchAll(/(--[\w-]+): light-dark\(([^,]+),/g)];
  expect(pairs.length).toBeGreaterThan(15);
  for (const [, name, day] of pairs) expect(css).toContain(`\n  ${name}: ${day};`);
});

const expectNoOverflow = async (page: Page) => {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
};
/** La barra no puede tapar el título del caso al que lleva cada enlace del índice. */
const expectNotCovered = async (page: Page) => {
  await page.goto(PATHS.projects.en);
  const targets = await page
    .locator('#projects a')
    .evaluateAll((e) => e.map((a) => a.getAttribute('href') ?? ''));
  expect(targets.length).toBeGreaterThan(1);
  for (const target of targets) {
    await page.goto(`${PATHS.projects.en}${target}`);
    const covered = await page.evaluate((id) => {
      const taskbar = document.querySelector('.taskbar')?.getBoundingClientRect();
      const title = document.getElementById(`${id}-title`)?.getBoundingClientRect();
      if (!taskbar || !title) return 'falta un elemento';
      return taskbar.top < title.bottom && title.top < taskbar.bottom ? `${id} tapado` : null;
    }, target.slice(1));
    expect(covered).toBeNull();
  }
};

test('se adapta a cualquier ancho desde 320 px', async ({ page }) => {
  for (const width of [320, 360, 375, 412, 600, 768, 1023, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await test.step(`${width} px`, async () => {
      for (const path of ALL) {
        await openPage(page, path);
        await expectNoOverflow(page);
      }
      await expectNotCovered(page);
    });
  }
});

test('con la letra del navegador al 200 % no se desborda y deja leer', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  const viewport = page.viewportSize() ?? { width: 0, height: 0 };
  for (const width of new Set([viewport.width, 320, 360])) {
    await page.setViewportSize({ width, height: viewport.height });
    await test.step(`${width} px`, async () => {
      for (const path of ALL) {
        await openPage(page, path);
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
          '32px',
        );
        await expectNoOverflow(page);
      }
    });
  }
  await page.setViewportSize(viewport);
  await expectNotCovered(page);
  // Después de desplazarse, la barra no debe ocupar más de un tercio de la pantalla.
  const occupied = await page.evaluate(() => {
    window.scrollTo(0, 1500);
    const { top, bottom } = document.querySelector('.taskbar')?.getBoundingClientRect() ?? {
      top: 0,
      bottom: 0,
    };
    return (Math.min(bottom, innerHeight) - Math.max(top, 0)) / innerHeight;
  });
  expect(occupied).toBeLessThan(1 / 3);
});
