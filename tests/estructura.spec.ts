import { expect, test, type Page } from '@playwright/test';
import { IDIOMAS, otroIdioma, PAGINAS, RUTAS, TEXTOS } from '../src/i18n/idiomas.ts';

const TODAS = PAGINAS.flatMap((pagina) =>
  IDIOMAS.map((idioma) => ({ pagina, idioma, ruta: RUTAS[pagina][idioma] })),
);
const barra = (page: Page) => page.getByRole('banner');
const colorDeFondo = (page: Page) =>
  page
    .locator('.ventana')
    .first()
    .evaluate((e) => getComputedStyle(e).backgroundColor);

test.describe('menú', () => {
  for (const { pagina, idioma, ruta } of TODAS) {
    test(`${ruta} muestra el menú completo y marca la página actual`, async ({ page }) => {
      const respuesta = await page.goto(ruta);
      expect(respuesta?.status()).toBe(200);
      const { paginas, cv, menu } = TEXTOS[idioma];
      const enlaces = barra(page).getByRole('navigation', { name: menu }).getByRole('link');
      await expect(enlaces).toHaveText([...PAGINAS.map((p) => paginas[p]), cv]);
      await expect(barra(page).locator('[aria-current="page"]')).toHaveText(paginas[pagina]);
      for (const nombre of [paginas.contacto, cv]) {
        await expect(enlaces.filter({ hasText: nombre })).toBeInViewport({ ratio: 1 });
      }
    });
  }

  for (const idioma of IDIOMAS) {
    test(`se recorre con un clic en cada enlace (${idioma})`, async ({ page }) => {
      await page.goto(RUTAS.inicio[idioma]);
      for (const pagina of [...PAGINAS].reverse()) {
        await barra(page)
          .getByRole('link', { name: TEXTOS[idioma].paginas[pagina], exact: true })
          .click();
        await expect(page).toHaveURL(RUTAS[pagina][idioma]);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      }
      await barra(page).getByRole('link', { name: TEXTOS[idioma].cv, exact: true }).click();
      await expect(page).toHaveURL(`${RUTAS.contacto[idioma]}#cv`);
      await expect(page.locator('#cv')).toBeInViewport();
    });
  }
});

test.describe('idioma', () => {
  for (const { pagina, idioma, ruta } of TODAS) {
    test(`desde ${ruta} se llega a la misma página en el otro idioma, y se vuelve`, async ({
      page,
    }) => {
      const otro = otroIdioma(idioma);
      await page.goto(ruta);
      await expect(page.locator('html')).toHaveAttribute('lang', idioma);
      for (const destino of [otro, idioma]) {
        await barra(page).getByRole('link', { name: TEXTOS[destino].nombre, exact: true }).click();
        await expect(page).toHaveURL(RUTAS[pagina][destino]);
        await expect(page.locator('html')).toHaveAttribute('lang', destino);
      }
      for (const destino of IDIOMAS) {
        const alternativa = page.locator(`link[rel="alternate"][hreflang="${destino}"]`);
        await expect(alternativa).toHaveAttribute(
          'href',
          new RegExp(`^https://[^/]+${RUTAS[pagina][destino]}$`),
        );
      }
    });
  }

  test('ningún texto de la interfaz se quedó sin traducir', () => {
    const iguales = (Object.keys(TEXTOS.es) as (keyof typeof TEXTOS.es)[]).filter(
      (clave) => JSON.stringify(TEXTOS.es[clave]) === JSON.stringify(TEXTOS.en[clave]),
    );
    expect(iguales).toEqual(['cv']); // «CV» se escribe igual en los dos idiomas.
  });
});

test.describe('modo', () => {
  test('se conserva al cambiar de página y de idioma', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(RUTAS.inicio.es);
    const dia = await colorDeFondo(page);
    await page.getByRole('button', { name: TEXTOS.es.modoNoche }).click();
    const noche = await colorDeFondo(page);
    expect(noche).not.toBe(dia);

    await barra(page).getByRole('link', { name: TEXTOS.es.paginas.proyectos }).click();
    await expect(page).toHaveURL(RUTAS.proyectos.es);
    expect(await colorDeFondo(page)).toBe(noche);
    await barra(page).getByRole('link', { name: TEXTOS.en.nombre }).click();
    await expect(page.getByRole('button', { name: TEXTOS.en.modoDia })).toBeVisible();
    expect(await colorDeFondo(page)).toBe(noche);
  });

  for (const [modo, colorScheme] of [
    ['noche', 'light'],
    ['dia', 'dark'],
  ] as const) {
    test(`el modo ${modo} guardado se aplica antes de pintar, con el sistema en ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.addInitScript((guardado) => {
        localStorage.setItem('modo', guardado);
        // Anota el modo en el instante en que aparece <body>, antes de que se pueda pintar nada.
        new MutationObserver((_, observador) => {
          if (!document.body) return;
          document.documentElement.dataset['alPintar'] =
            document.documentElement.dataset['modo'] ?? 'ninguno';
          observador.disconnect();
        }).observe(document, { childList: true, subtree: true });
      }, modo);
      await page.goto(RUTAS.inicio.es);
      await expect(page.locator('html')).toHaveAttribute('data-al-pintar', modo);
    });
  }
});

test.describe('teclado', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`el foco se ve en cada parada y nada lo tapa (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      for (const { ruta } of TODAS) {
        await page.goto(ruta);
        const total = await page.locator('a[href], button:visible').count();
        const paradas: string[] = [];
        for (let i = 0; i < total; i++) {
          await page.keyboard.press('Tab');
          const parada = await page.evaluate(() => {
            const e = document.activeElement;
            if (!e || e === document.body) return null;
            const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(e);
            const { left, top, width, height } = e.getBoundingClientRect();
            const encima = document.elementFromPoint(left + width / 2, top + height / 2);
            return {
              nombre: e.textContent.trim(),
              contorno:
                outlineStyle === 'solid' &&
                parseFloat(outlineWidth) >= 2 &&
                !outlineColor.endsWith(', 0)'),
              visible: e.contains(encima),
            };
          });
          expect(parada, `${ruta}, parada ${i + 1}`).toMatchObject({
            contorno: true,
            visible: true,
          });
          paradas.push(parada?.nombre ?? '');
        }
        expect(new Set(paradas).size, `${ruta}: ${paradas.join(', ')}`).toBe(total);
      }
    });
  }

  test('«Saltar al contenido» evita recorrer el menú', async ({ page }) => {
    await page.goto(RUTAS.contacto.es);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: TEXTOS.es.saltar })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('main').getByRole('link').first()).toBeFocused();
  });
});

test('con movimiento reducido no hay animaciones', async ({ page }) => {
  const animar =
    '@keyframes prueba { to { opacity: 0 } } .ventana { animation: prueba 9s; transition: color 9s; }';
  const animaciones = async (reducedMotion: 'reduce' | 'no-preference') => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(RUTAS.inicio.es);
    const propias = await page.evaluate(() => document.getAnimations().length);
    await page.addStyleTag({ content: animar });
    return { propias, conUnaAnadida: await page.evaluate(() => document.getAnimations().length) };
  };
  expect(await animaciones('reduce')).toEqual({ propias: 0, conUnaAnadida: 0 });
  // Sin esa preferencia la animación añadida sí funciona: la prueba no pasa por casualidad.
  expect((await animaciones('no-preference')).conUnaAnadida).toBe(1);
});

test('en móvil hay una sola columna', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  for (const ruta of [...TODAS.map((t) => t.ruta), '/prototipo/']) {
    await page.goto(ruta);
    expect(
      await page.locator('.escritorio').evaluate((e) => getComputedStyle(e).gridTemplateColumns),
    ).toMatch(/^[\d.]+px$/);
    const anchos = await page
      .locator('.ventana')
      .evaluateAll((v) => v.map((e) => Math.round(e.getBoundingClientRect().width)));
    expect(new Set(anchos), `${ruta}: todas las ventanas ocupan el ancho disponible`).toEqual(
      new Set([390 - 16]),
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
      page.viewportSize()?.width,
    );
  }
});

test('el correo se escribe sin espacios y abre un mensaje', async ({ page }) => {
  for (const idioma of IDIOMAS) {
    await page.goto(RUTAS.contacto[idioma]);
    const correo = page.getByRole('main').getByRole('link', { name: /@/ });
    await expect(correo).toHaveAccessibleName(/^\S+@\S+$/);
    expect(await correo.getAttribute('href')).toBe(`mailto:${(await correo.innerText()).trim()}`);
  }
});
