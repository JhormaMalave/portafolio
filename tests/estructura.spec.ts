import { expect, test, type Page } from '@playwright/test';
import { IDIOMAS, otroIdioma, PAGINAS, RUTAS, TEXTOS } from '../src/i18n/idiomas.ts';
import { CV } from './contenido.ts';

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
      const { paginas, menu, cv } = TEXTOS[idioma];
      const enlaces = barra(page).getByRole('navigation', { name: menu }).getByRole('link');
      // El CV solo se ofrece cuando existe.
      await expect(enlaces).toHaveText([...PAGINAS.map((p) => paginas[p]), ...(CV ? [cv] : [])]);
      await expect(barra(page).locator('[aria-current="page"]')).toHaveText(paginas[pagina]);
      await expect(enlaces.filter({ hasText: paginas.contacto })).toBeInViewport({ ratio: 1 });
      if (CV) {
        await expect(enlaces.last()).toBeInViewport({ ratio: 1 });
        await expect(enlaces.last()).toHaveAttribute('href', CV);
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
        const selector = barra(page).getByRole('link', {
          name: TEXTOS[destino].nombre,
          exact: true,
        });
        await expect(selector).toHaveAttribute('lang', destino);
        await expect(selector).toHaveAttribute('hreflang', destino);
        await selector.click();
        await expect(page).toHaveURL(RUTAS[pagina][destino]);
        await expect(page.locator('html')).toHaveAttribute('lang', destino);
      }
      for (const [hreflang, destino] of [
        ['es', 'es'],
        ['en', 'en'],
        ['x-default', 'es'],
      ] as const) {
        const alternativa = page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`);
        await expect(alternativa).toHaveAttribute(
          'href',
          new RegExp(`^https://[^/]+${RUTAS[pagina][destino]}$`),
        );
      }
    });
  }

  test('ningún texto de la interfaz se quedó sin traducir', () => {
    const planos = ({ paginas, ...resto }: (typeof TEXTOS)['es']) =>
      Object.entries({ ...resto, ...paginas });
    const ingles = Object.fromEntries(planos(TEXTOS.en));
    const iguales = planos(TEXTOS.es)
      .filter(([clave, texto]) => ingles[clave] === texto)
      .map(([clave]) => clave);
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
            const luz = (color: string) => {
              const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
                const c = Number(v) / 255;
                return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            // El contorno se dibuja fuera del elemento: contrasta con el fondo de lo que lo rodea.
            let detras = e.parentElement;
            while (detras && /, 0\)$|transparent/.test(getComputedStyle(detras).backgroundColor))
              detras = detras.parentElement;
            const [a, b] = [
              luz(outlineColor),
              luz(getComputedStyle(detras ?? document.body).backgroundColor),
            ];
            // Un enlace puede ocupar varias líneas: ninguna debe quedar tapada.
            const lineas = [...e.getClientRects()];
            const visible = lineas.every((l) =>
              e.contains(document.elementFromPoint(l.left + l.width / 2, l.top + l.height / 2)),
            );
            return {
              nombre: `${e.textContent.trim()} ${e.getAttribute('href') ?? ''}`,
              contorno: outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2,
              contrasta: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3,
              visible,
            };
          });
          expect(parada, `${ruta}, parada ${i + 1}`).toMatchObject({
            contorno: true,
            contrasta: true,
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
    '@keyframes prueba { to { opacity: 0 } } .inicio { animation: prueba 9s; transition: color 9s; }';
  const animaciones = async (reducedMotion: 'reduce' | 'no-preference') => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(RUTAS.inicio.es);
    const propias = await page.evaluate(() => document.getAnimations().length);
    await page.addStyleTag({ content: animar });
    const anadidas = await page.locator('.inicio').evaluate((ventana: HTMLElement) => {
      void getComputedStyle(ventana).color; // Fija el color de partida para que la transición empiece.
      ventana.style.color = 'red';
      return document
        .getAnimations()
        .map((a) => a.constructor.name)
        .sort();
    });
    return { propias, anadidas };
  };
  expect(await animaciones('reduce')).toEqual({ propias: 0, anadidas: [] });
  // Sin esa preferencia, lo añadido sí se mueve: la prueba no pasa por casualidad.
  expect((await animaciones('no-preference')).anadidas).toEqual(['CSSAnimation', 'CSSTransition']);
});

test('en móvil hay una sola columna', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  for (const { ruta } of TODAS) {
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
    // Playwright calcula el nombre por su cuenta; aquí interesa el que da el navegador.
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const nombres = nodes.filter((n) => n.role?.value === 'link').map((n) => String(n.name?.value));
    expect(nombres.filter((nombre) => nombre.includes('@'))).toEqual([
      (await correo.innerText()).trim(),
    ]);
    expect(await correo.getAttribute('href')).toBe(`mailto:${(await correo.innerText()).trim()}`);
  }
});

test('el menú sigue a la vista al bajar por una página larga', async ({ page }) => {
  await page.goto(RUTAS.proyectos.es);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(300);
  const contacto = barra(page).getByRole('link', { name: TEXTOS.es.paginas.contacto, exact: true });
  await expect(contacto).toBeInViewport({ ratio: 1 });
});

test('los estilos de una página ganan a los comunes', async ({ page, isMobile }) => {
  test.skip(isMobile, 'En móvil todas las ventanas van en una columna.');
  await page.goto(RUTAS.inicio.es);
  const caja = (id: string) =>
    page.locator(`#${id}`).evaluate((e) => {
      const { left, right, top, bottom } = e.getBoundingClientRect();
      return { left, right, top, bottom };
    });
  const inicio = await caja('inicio');
  for (const id of ['contacto', 'explorar']) {
    const { left, bottom } = await caja(id);
    expect(left, `${id} va a la derecha de Inicio`).toBeGreaterThan(inicio.right);
    expect(bottom, `${id} no baja más que Inicio`).toBeLessThan(inicio.bottom);
  }
  expect((await caja('trayectoria')).left, 'Trayectoria va escalonada').toBeGreaterThan(
    inicio.left + 100,
  );
});

test('una página sin traducción no se presenta como otra', async ({ page }) => {
  await page.goto('/no-existe/');
  await expect(page.locator('[aria-current]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);
  await expect(barra(page).getByRole('link', { name: TEXTOS.en.nombre })).toHaveJSProperty(
    'pathname',
    RUTAS.inicio.en,
  );
});

test('con el sistema en oscuro se puede elegir el día, y el botón sigue al sistema', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(RUTAS.inicio.es);
  const dia = await colorDeFondo(page);
  await expect(page.getByRole('button', { name: TEXTOS.es.modoNoche })).toBeVisible();
  await page.emulateMedia({ colorScheme: 'dark' }); // Cambia con la página abierta.
  await page.getByRole('button', { name: TEXTOS.es.modoDia }).click();
  expect(await colorDeFondo(page)).toBe(dia);
  await page.reload();
  expect(await colorDeFondo(page)).toBe(dia);
});

test('al cambiar de idioma dentro de un caso se sigue en el mismo', async ({ page }) => {
  await page.goto(RUTAS.proyectos.es);
  const enlace = page.locator('#proyectos').getByRole('link').last();
  const caso = (await enlace.getAttribute('href')) ?? '';
  await enlace.click();
  await barra(page).getByRole('link', { name: TEXTOS.en.nombre }).click();
  await expect(page).toHaveURL(`${RUTAS.proyectos.en}${caso}`);
  await expect(page.locator(caso).getByRole('heading')).toBeInViewport({ ratio: 1 });
});

test('el modo se actualiza en las demás pestañas abiertas', async ({ context, page }) => {
  await page.goto(RUTAS.inicio.es);
  const otra = await context.newPage();
  await otra.goto(RUTAS.contacto.es);
  const antes = await colorDeFondo(page);
  const boton = otra.locator('[data-cambiar-modo]');
  await boton.click();
  await expect.poll(() => colorDeFondo(page)).not.toBe(antes);
  await expect(page.locator('[data-cambiar-modo]')).toHaveText(await boton.innerText());
});

test('al restaurarse desde la caché del botón atrás, la página aplica el último modo', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(RUTAS.inicio.es);
  const dia = await colorDeFondo(page);
  // El Chromium de las pruebas no tiene esa caché: se imita lo que ocurre al volver, cuando el
  // modo guardado ya es otro y el navegador avisa de que la página no se ha cargado de nuevo.
  await page.evaluate(() => {
    localStorage.setItem('modo', 'noche');
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  expect(await colorDeFondo(page)).not.toBe(dia);
  await expect(page.getByRole('button', { name: TEXTOS.es.modoDia })).toBeVisible();
});
