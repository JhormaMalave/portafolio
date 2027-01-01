import { expect, test, type Page } from '@playwright/test';
import { LANGUAGES, MENU, otherLanguage, PAGES, PATHS, TEXTS } from '../src/i18n/languages.ts';
import { CV } from './content.ts';
import { openPage } from './open-page.ts';

const ALL = PAGES.flatMap((pageId) =>
  LANGUAGES.map((language) => ({ pageId, language, path: PATHS[pageId][language] })),
);
const taskbar = (page: Page) => page.getByRole('banner');
const backgroundOf = (page: Page) =>
  page
    .locator('.window')
    .first()
    .evaluate((e) => getComputedStyle(e).backgroundColor);

test.describe('menú', () => {
  for (const { pageId, language, path } of ALL) {
    test(`${path} muestra el menú completo y marca la página actual`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const { pages, menu, cv } = TEXTS[language];
      const links = taskbar(page).getByRole('navigation', { name: menu }).getByRole('link');
      // El CV solo se ofrece cuando existe.
      await expect(links).toHaveText([...MENU.map((p) => pages[p]), ...(CV ? [cv] : [])]);
      await expect(taskbar(page).locator('[aria-current="page"]')).toHaveText(
        MENU.filter((p) => p === pageId).map((p) => pages[p]),
      );
      await expect(links.filter({ hasText: pages.contact })).toBeInViewport({ ratio: 1 });
      if (CV) {
        await expect(links.last()).toBeInViewport({ ratio: 1 });
        await expect(links.last()).toHaveAttribute('href', CV[language]);
      }
    });
  }

  for (const language of LANGUAGES) {
    test(`se recorre con un clic en cada enlace (${language})`, async ({ page }) => {
      await page.goto(PATHS.home[language]);
      for (const pageId of [...MENU].reverse()) {
        await taskbar(page)
          .getByRole('link', { name: TEXTS[language].pages[pageId], exact: true })
          .click();
        await expect(page).toHaveURL(PATHS[pageId][language]);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      }
    });
  }
});

test.describe('idioma', () => {
  for (const { pageId, language, path } of ALL) {
    test(`desde ${path} se llega a la misma página en el otro idioma, y se vuelve`, async ({
      page,
    }) => {
      const other = otherLanguage(language);
      await openPage(page, path);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      for (const target of [other, language]) {
        const selector = taskbar(page).getByRole('link', {
          name: TEXTS[target].name,
          exact: true,
        });
        await expect(selector).toHaveAttribute('lang', target);
        await expect(selector).toHaveAttribute('hreflang', target);
        await selector.click();
        await expect(page).toHaveURL(PATHS[pageId][target]);
        await expect(page.locator('html')).toHaveAttribute('lang', target);
      }
      for (const [hreflang, target] of [
        ['es', 'es'],
        ['en', 'en'],
        ['x-default', 'es'],
      ] as const) {
        const alternate = page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`);
        await expect(alternate).toHaveAttribute(
          'href',
          new RegExp(`^https://[^/]+${PATHS[pageId][target]}$`),
        );
      }
    });
  }

  test('ningún texto de la interfaz se quedó sin traducir', () => {
    const flat = ({ pages, descriptions, ...rest }: (typeof TEXTS)['es']) => [
      ...Object.entries({ ...rest, ...pages }),
      ...Object.entries(descriptions).map(([key, text]) => [`description ${key}`, text] as const),
    ];
    const english = Object.fromEntries(flat(TEXTS.en));
    const identical = flat(TEXTS.es)
      .filter(([key, text]) => english[key] === text)
      .map(([key]) => key);
    expect(identical).toEqual(['cv', 'terminal']); // Se escriben igual en los dos idiomas.
  });
});

test.describe('modo', () => {
  test('se conserva al cambiar de página y de idioma', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PATHS.home.es);
    const day = await backgroundOf(page);
    await page.getByRole('button', { name: TEXTS.es.nightMode }).click();
    const night = await backgroundOf(page);
    expect(night).not.toBe(day);

    await taskbar(page).getByRole('link', { name: TEXTS.es.pages.projects }).click();
    await expect(page).toHaveURL(PATHS.projects.es);
    expect(await backgroundOf(page)).toBe(night);
    await taskbar(page).getByRole('link', { name: TEXTS.en.name }).click();
    await expect(page.getByRole('button', { name: TEXTS.en.dayMode })).toBeVisible();
    expect(await backgroundOf(page)).toBe(night);
  });

  for (const [mode, colorScheme] of [
    ['night', 'light'],
    ['day', 'dark'],
  ] as const) {
    test(`el modo ${mode} guardado se aplica antes de pintar, con el sistema en ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.addInitScript((saved) => {
        localStorage.setItem('mode', saved);
        // Anota el modo en el instante en que aparece <body>, antes de que se pueda pintar nada.
        new MutationObserver((_, observer) => {
          if (!document.body) return;
          document.documentElement.dataset['atPaint'] =
            document.documentElement.dataset['mode'] ?? 'ninguno';
          observer.disconnect();
        }).observe(document, { childList: true, subtree: true });
      }, mode);
      await page.goto(PATHS.home.es);
      await expect(page.locator('html')).toHaveAttribute('data-at-paint', mode);
    });
  }
});

test.describe('teclado', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`el foco se ve en cada parada y nada lo tapa (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      for (const { path } of ALL) {
        await openPage(page, path);
        const total = await page.locator('a[href], button:visible').count();
        const stops: string[] = [];
        for (let i = 0; i < total; i++) {
          await page.keyboard.press('Tab');
          const stop = await page.evaluate(() => {
            const e = document.activeElement;
            if (!e || e === document.body) return null;
            const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(e);
            const luminance = (color: string) => {
              const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
                const c = Number(v) / 255;
                return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            // El contorno se dibuja fuera del elemento: contrasta con el fondo de lo que lo rodea.
            let backdrop = e.parentElement;
            while (
              backdrop &&
              /, 0\)$|transparent/.test(getComputedStyle(backdrop).backgroundColor)
            )
              backdrop = backdrop.parentElement;
            const [a, b] = [
              luminance(outlineColor),
              luminance(getComputedStyle(backdrop ?? document.body).backgroundColor),
            ];
            // Un enlace puede ocupar varias líneas: ninguna debe quedar tapada.
            const lines = [...e.getClientRects()];
            const visible = lines.every((l) =>
              e.contains(document.elementFromPoint(l.left + l.width / 2, l.top + l.height / 2)),
            );
            return {
              name: `${e.textContent.trim()} ${e.getAttribute('href') ?? ''}`,
              outlined: outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2,
              contrasts: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3,
              visible,
            };
          });
          expect(stop, `${path}, parada ${i + 1}`).toMatchObject({
            outlined: true,
            contrasts: true,
            visible: true,
          });
          stops.push(stop?.name ?? '');
        }
        expect(new Set(stops).size, `${path}: ${stops.join(', ')}`).toBe(total);
      }
    });
  }

  test('«Saltar al contenido» evita recorrer el menú', async ({ page }) => {
    await page.goto(PATHS.contact.es);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: TEXTS.es.skip })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('main').getByRole('link').first()).toBeFocused();
  });
});

test('con movimiento reducido no hay animaciones', async ({ page }) => {
  const animate =
    '@keyframes prueba { to { opacity: 0 } } .home { animation: prueba 9s; transition: color 9s; }';
  const animations = async (reducedMotion: 'reduce' | 'no-preference') => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(PATHS.home.es);
    const own = await page.evaluate(() => document.getAnimations().length);
    await page.addStyleTag({ content: animate });
    const added = await page.locator('.home').evaluate((frame: HTMLElement) => {
      void getComputedStyle(frame).color; // Fija el color de partida para que la transición empiece.
      frame.style.color = 'red';
      return document
        .getAnimations()
        .map((a) => a.constructor.name)
        .sort();
    });
    return { own, added };
  };
  expect(await animations('reduce')).toEqual({ own: 0, added: [] });
  // Sin esa preferencia, lo añadido sí se mueve: la prueba no pasa por casualidad.
  expect((await animations('no-preference')).added).toEqual(['CSSAnimation', 'CSSTransition']);
});

test('en móvil hay una sola columna', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  for (const { path } of ALL) {
    await openPage(page, path);
    expect(
      await page.locator('.desktop').evaluate((e) => getComputedStyle(e).gridTemplateColumns),
    ).toMatch(/^[\d.]+px$/);
    const widths = await page
      .locator('.window')
      .evaluateAll((v) => v.map((e) => Math.round(e.getBoundingClientRect().width)));
    expect(new Set(widths), `${path}: todas las ventanas ocupan el ancho disponible`).toEqual(
      new Set([390 - 16]),
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
      page.viewportSize()?.width,
    );
  }
});

test('el correo se escribe sin espacios y abre un mensaje', async ({ page }) => {
  for (const language of LANGUAGES) {
    await page.goto(PATHS.contact[language]);
    const email = page.getByRole('main').getByRole('link', { name: /@/ });
    // Playwright calcula el nombre por su cuenta; aquí interesa el que da el navegador.
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const names = nodes.filter((n) => n.role?.value === 'link').map((n) => String(n.name?.value));
    expect(names.filter((name) => name.includes('@'))).toEqual([(await email.innerText()).trim()]);
    expect(await email.getAttribute('href')).toBe(`mailto:${(await email.innerText()).trim()}`);
  }
});

test('el menú sigue a la vista al bajar por una página larga', async ({ page }) => {
  await page.goto(PATHS.projects.es);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(300);
  const contact = taskbar(page).getByRole('link', { name: TEXTS.es.pages.contact, exact: true });
  await expect(contact).toBeInViewport({ ratio: 1 });
});

test('los estilos de una página ganan a los comunes', async ({ page, isMobile }) => {
  test.skip(isMobile, 'En móvil todas las ventanas van en una columna.');
  await page.goto(PATHS.home.es);
  const box = (id: string) =>
    page.locator(`#${id}`).evaluate((e) => {
      const { left, right, top, bottom } = e.getBoundingClientRect();
      return { left, right, top, bottom };
    });
  const home = await box('home');
  for (const id of ['contact', 'explore']) {
    const { left, bottom } = await box(id);
    expect(left, `${id} va a la derecha de Inicio`).toBeGreaterThan(home.right);
    expect(bottom, `${id} no baja más que Inicio`).toBeLessThan(home.bottom + 1);
  }
  expect((await box('career')).left, 'Trayectoria va escalonada').toBeGreaterThan(home.left + 150);
});

test('una página sin traducción no se presenta como otra', async ({ page }) => {
  await page.goto('/no-existe/');
  await expect(page.locator('[aria-current]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);
  await expect(taskbar(page).getByRole('link', { name: TEXTS.en.name })).toHaveJSProperty(
    'pathname',
    PATHS.home.en,
  );
});

test('con el sistema en oscuro se puede elegir el día, y el botón sigue al sistema', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(PATHS.home.es);
  const day = await backgroundOf(page);
  await expect(page.getByRole('button', { name: TEXTS.es.nightMode })).toBeVisible();
  await page.emulateMedia({ colorScheme: 'dark' }); // Cambia con la página abierta.
  await page.getByRole('button', { name: TEXTS.es.dayMode }).click();
  expect(await backgroundOf(page)).toBe(day);
  await page.reload();
  expect(await backgroundOf(page)).toBe(day);
});

test('al cambiar de idioma dentro de un caso se sigue en el mismo', async ({ page }) => {
  await page.goto(PATHS.projects.es);
  const link = page.locator('#projects').getByRole('link').last();
  const caseItem = (await link.getAttribute('href')) ?? '';
  await link.click();
  await taskbar(page).getByRole('link', { name: TEXTS.en.name }).click();
  await expect(page).toHaveURL(`${PATHS.projects.en}${caseItem}`);
  await expect(page.locator(caseItem).getByRole('heading')).toBeInViewport({ ratio: 1 });
});

test('el modo se actualiza en las demás pestañas abiertas', async ({ context, page }) => {
  await page.goto(PATHS.home.es);
  const other = await context.newPage();
  await other.goto(PATHS.contact.es);
  const before = await backgroundOf(page);
  const button = other.locator('[data-toggle-mode]');
  await button.click();
  await expect.poll(() => backgroundOf(page)).not.toBe(before);
  await expect(page.locator('[data-toggle-mode]')).toHaveText(await button.innerText());
});

test('al restaurarse desde la caché del botón atrás, la página aplica el último modo', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(PATHS.home.es);
  const day = await backgroundOf(page);
  // El Chromium de las pruebas no tiene esa caché: se imita lo que ocurre al volver, cuando el
  // modo guardado ya es otro y el navegador avisa de que la página no se ha cargado de nuevo.
  await page.evaluate(() => {
    localStorage.setItem('mode', 'night');
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  expect(await backgroundOf(page)).not.toBe(day);
  await expect(page.getByRole('button', { name: TEXTS.es.dayMode })).toBeVisible();
});
