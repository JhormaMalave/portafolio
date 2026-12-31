import { existsSync, readFileSync } from 'node:fs';

import { expect, test, type Page } from '@playwright/test';
import { cargar } from '../fuente/generar.ts';
import { IDIOMAS, PAGINAS, RUTAS, TEXTOS } from '../src/i18n/idiomas.ts';
import { campo, CORREO, CV, EMPRESAS, PRUEBAS, unaLinea } from './contenido.ts';

const MODOS = [
  { modo: 'día', colorScheme: 'light' },
  { modo: 'noche', colorScheme: 'dark' },
] as const;
const INEXISTENTE = '/no-existe/';
const TODAS = [
  ...PAGINAS.flatMap((pagina) => IDIOMAS.map((idioma) => RUTAS[pagina][idioma])),
  INEXISTENTE,
];

/** Contraste de cada texto visible con el fondo que tiene detrás, según WCAG. */
const medirTextos = (page: Page) =>
  page.evaluate(() => {
    const leer = (color: string) => (color.match(/[\d.]+/g) ?? []).map(Number);
    const luz = (rgb: number[]) => {
      const [r = 0, g = 0, b = 0] = rgb.slice(0, 3).map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const fondoDe = (elemento: Element | null): number[] | null => {
      for (let e = elemento; e && e !== document.body; e = e.parentElement) {
        const color = leer(getComputedStyle(e).backgroundColor);
        if ((color[3] ?? 1) === 1) return color;
      }
      return null; // Texto directamente sobre la trama del escritorio.
    };
    const vistos = [];
    const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (recorrido.nextNode()) {
      const padre = recorrido.currentNode.parentElement;
      const texto = recorrido.currentNode.textContent?.trim();
      if (!padre || !texto || padre.closest('script, style')) continue;
      const fondo = fondoDe(padre);
      const color = leer(getComputedStyle(padre).color);
      // La transparencia, propia o heredada, acerca el texto a su fondo.
      let alfa = color[3] ?? 1;
      for (let e: Element | null = padre; e; e = e.parentElement)
        alfa *= Number(getComputedStyle(e).opacity);
      const visto = color.slice(0, 3).map((v, i) => v * alfa + (fondo?.[i] ?? 0) * (1 - alfa));
      const [a, b] = [luz(visto), fondo ? luz(fondo) : NaN];
      vistos.push({
        texto: texto.slice(0, 40),
        contraste: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      });
    }
    return vistos;
  });

for (const { modo, colorScheme } of MODOS) {
  for (const ruta of TODAS) {
    test.describe(`${ruta} de ${modo}`, () => {
      test.use({ colorScheme });
      test.beforeEach(async ({ page }) => {
        await page.goto(ruta);
        await page.evaluate(() => document.fonts.ready);
      });

      test('todos los textos tienen contraste AA', async ({ page }) => {
        const textos = await medirTextos(page);
        expect(textos.length).toBeGreaterThan(8);
        expect(textos.filter(({ contraste }) => !(contraste >= 4.5))).toEqual([]);
      });

      test('no hay desplazamiento horizontal, texto cortado ni ventanas superpuestas', async ({
        page,
      }) => {
        const fallos = await page.evaluate(() => {
          const ancho = document.documentElement.clientWidth;
          return [...document.querySelectorAll('body *:not(script, .saltar)')]
            .filter((e) => {
              const caja = e.getBoundingClientRect();
              if (caja.right > ancho + 0.5 || caja.left < -0.5) return true;
              const { display, overflowY } = getComputedStyle(e);
              if (!(e instanceof HTMLElement) || display === 'inline') return false;
              return (
                e.scrollWidth > e.clientWidth + 1 ||
                (overflowY !== 'visible' && e.scrollHeight > e.clientHeight + 1)
              );
            })
            .map((e) => `${e.tagName}.${e.getAttribute('class') ?? ''}`);
        });
        expect(fallos).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
          page.viewportSize()?.width,
        );

        const cajas = await page
          .locator('.ventana')
          .evaluateAll((v) => v.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
        const tapadas = cajas.flatMap((a, i) =>
          cajas
            .slice(i + 1)
            .filter(
              (b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
            ),
        );
        expect(tapadas).toEqual([]);
      });

      test('la fuente pixelada carga y tiene todos los caracteres que se usan', async ({
        page,
      }) => {
        const textos = await page.evaluate(() =>
          [...document.querySelectorAll('h1, h2, h3, p')]
            .filter((e) => getComputedStyle(e).fontFamily.startsWith('Fosforo'))
            .map((e) => e.textContent),
        );
        const glifos = cargar();
        expect(textos.length).toBeGreaterThan(0);
        expect([...textos.join('').replace(/\s/g, ' ')].filter((c) => !glifos.has(c))).toEqual([]);
        // `load()` falla si el archivo no es una fuente válida.
        const cargadas = await page.evaluate(async () => {
          const fuentes = [...document.fonts].filter(({ family }) => family === 'Fosforo');
          await Promise.all(fuentes.map((fuente) => fuente.load()));
          return fuentes.map(({ weight, status }) => `${weight} ${status}`).sort();
        });
        expect(cargadas).toEqual(['700 loaded', 'normal loaded']);
      });
    });
  }
}

test.describe('portada', () => {
  for (const [idioma, cargo, experiencia] of [
    ['es', 'Desarrollador full stack', 'Desde 2021, casi siempre en remoto'],
    ['en', 'Full stack developer', 'Since 2021, mostly remote'],
  ] as const) {
    test(`dice quién es, qué hace y cómo contactarlo sin desplazarse (${idioma})`, async ({
      page,
    }) => {
      await page.goto(RUTAS.inicio[idioma]);
      for (const localizador of [
        page.getByRole('heading', { level: 1, name: 'Jhorma Malave', exact: true }),
        page.getByText(cargo, { exact: true }),
        page.getByText(experiencia),
        page.getByText(/Ruby on Rails, JavaScript/),
        page.getByRole('banner').getByRole('link', { name: TEXTOS[idioma].paginas.contacto }),
      ]) {
        await expect(localizador).toBeInViewport({ ratio: 1 });
      }
      await expect(page.getByRole('heading').first()).toHaveAccessibleName('Jhorma Malave');
    });
  }

  for (const idioma of IDIOMAS) {
    test(`da el contacto, enlaza al resto y muestra toda la trayectoria (${idioma})`, async ({
      page,
    }) => {
      await page.goto(RUTAS.inicio[idioma]);
      const { paginas, verProyectos, verTrabajo, descargarCv, trayectoria } = TEXTOS[idioma];
      const contacto = page.getByRole('region', { name: paginas.contacto });
      await expect(contacto.getByRole('link', { name: CORREO })).toHaveAttribute(
        'href',
        `mailto:${CORREO}`,
      );
      await expect(contacto.getByRole('link', { name: 'GitHub' })).toBeVisible();
      await expect(contacto.getByRole('link', { name: descargarCv })).toHaveCount(CV ? 1 : 0);

      const principal = page.getByRole('main');
      await expect(principal.getByRole('link', { name: verProyectos })).toHaveAttribute(
        'href',
        RUTAS.proyectos[idioma],
      );
      await expect(principal.getByRole('link', { name: verTrabajo })).toHaveAttribute(
        'href',
        RUTAS.trabajo[idioma],
      );

      const empresas = await page
        .getByRole('region', { name: trayectoria })
        .getByRole('heading', { level: 3 })
        .allInnerTexts();
      expect(empresas.toSorted()).toEqual(EMPRESAS.toSorted());
    });
  }

  test('muestra la hora de Caracas', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-04T18:05:00Z'));
    await page.goto(RUTAS.inicio.es);
    await expect(page.getByText('Caracas (14:05, UTC−4)')).toBeVisible();
  });
});

test.describe('proyectos', () => {
  for (const idioma of IDIOMAS) {
    test(`el índice lleva a cada caso, y cada caso está completo (${idioma})`, async ({ page }) => {
      await page.goto(RUTAS.proyectos[idioma]);
      const { problema, aporte, resultado, tecnica } = TEXTOS[idioma];
      const enlaces = page.locator('#proyectos').getByRole('link');
      const casos = page.locator('.caso');
      expect(await enlaces.count()).toBeGreaterThan(1);
      expect(await casos.count()).toBe(await enlaces.count());
      for (const enlace of await enlaces.all()) {
        const nombre = await enlace.innerText();
        await enlace.click();
        const id = ((await enlace.getAttribute('href')) ?? '').slice(1);
        const caso = page.locator(`#${id}`);
        await expect(caso).toHaveAccessibleName(nombre);
        await expect(caso.getByRole('heading', { name: nombre })).toBeInViewport({ ratio: 1 });
        await expect(caso.locator('dt')).toHaveText([problema, aporte, resultado, tecnica]);
        // Cada parte muestra su propio texto, y no el de otra ni el de otro idioma.
        const esperado = ['problema', 'aporte', 'resultado', 'tecnica'].map((parte) =>
          campo(id, parte, idioma),
        );
        expect(esperado.every(Boolean)).toBe(true);
        expect((await caso.locator('dd').allInnerTexts()).map(unaLinea)).toEqual(esperado);
        expect(nombre).toBe(campo(id, 'titulo', idioma));
      }
    });
  }
});

test('«Cómo trabajo» enlaza cada paso a este repositorio', async ({ page }) => {
  for (const idioma of IDIOMAS) {
    await page.goto(RUTAS.trabajo[idioma]);
    const pasos = page.getByRole('main').getByRole('listitem');
    await expect(pasos).toHaveCount(4);
    for (const paso of await pasos.all()) {
      await expect(paso.getByRole('link')).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/JhormaMalave\/portafolio\/./,
      );
    }
  }
});

test('las pruebas que enlaza «Cómo trabajo» existen en el repositorio', () => {
  expect(PRUEBAS.length).toBeGreaterThan(2);
  expect(PRUEBAS.filter((ruta) => !existsSync(ruta))).toEqual([]);
});

test('no queda contenido de ejemplo ni borradores', async ({ page }) => {
  for (const ruta of TODAS) {
    await page.goto(ruta);
    await expect(page.locator('body')).not.toContainText(
      /\[(EJEMPLO|SAMPLE|BORRADOR|DRAFT)\]|en construcción|under construction/i,
    );
    await expect(page.locator('a[href="#"], a[href=""], a:not([href])')).toHaveCount(0);
  }
});

test('una dirección inexistente da error 404 y ofrece volver en los dos idiomas', async ({
  page,
}) => {
  const respuesta = await page.goto(INEXISTENTE);
  expect(respuesta?.status()).toBe(404);
  for (const idioma of IDIOMAS) {
    const ventana = page.getByRole('region', { name: TEXTOS[idioma].noExiste });
    await expect(ventana).toHaveAttribute('lang', idioma);
    await expect(ventana.getByRole('link', { name: TEXTOS[idioma].volver })).toHaveAttribute(
      'href',
      RUTAS.inicio[idioma],
    );
  }
});

test('el modo cambia el aspecto, no el contenido', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-04T14:00:00Z')); // La hora forma parte del contenido.
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(RUTAS.inicio.es);
  const html = await page.getByRole('main').innerHTML();
  await page.getByRole('button', { name: TEXTOS.es.modoNoche }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: TEXTOS.es.modoDia })).toBeVisible();
  expect(await page.getByRole('main').innerHTML()).toBe(html);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('se lee todo y no se ofrece un botón que no funciona', async ({ page }) => {
    await page.goto(RUTAS.inicio.es);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Caracas', { exact: true })).toBeVisible();
    await expect(page.locator('[data-cambiar-modo]')).toBeHidden();
  });
});

test('sin light-dark() se conservan los colores de día y el foco', async ({ page }) => {
  await page.route('**/*.css', async (ruta) => {
    const respuesta = await ruta.fetch();
    await ruta.fulfill({
      response: respuesta,
      body: (await respuesta.text()).replaceAll('light-dark(', 'no-existe('),
    });
  });
  await page.goto(RUTAS.inicio.es);
  const enlace = page.getByRole('banner').getByRole('link', { name: 'Proyectos', exact: true });
  await page.keyboard.press('Tab');
  await enlace.focus();
  expect(await enlace.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
  expect(await page.locator('.barra').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(
    'rgb(217, 210, 195)',
  );
});

test('los colores de respaldo son los de día', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const pares = [...css.matchAll(/(--[\w-]+): light-dark\(([^,]+),/g)];
  expect(pares.length).toBeGreaterThan(15);
  for (const [, nombre, dia] of pares) expect(css).toContain(`\n  ${nombre}: ${dia};`);
});

const sinDesbordar = async (page: Page) => {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
};
/** La barra no puede tapar el título del caso al que lleva cada enlace del índice. */
const sinTapar = async (page: Page) => {
  await page.goto(RUTAS.proyectos.en);
  const destinos = await page
    .locator('#proyectos a')
    .evaluateAll((e) => e.map((a) => a.getAttribute('href') ?? ''));
  expect(destinos.length).toBeGreaterThan(1);
  for (const destino of destinos) {
    await page.goto(`${RUTAS.proyectos.en}${destino}`);
    const tapado = await page.evaluate((id) => {
      const barra = document.querySelector('.barra')?.getBoundingClientRect();
      const titulo = document.getElementById(`${id}-titulo`)?.getBoundingClientRect();
      if (!barra || !titulo) return 'falta un elemento';
      return barra.top < titulo.bottom && titulo.top < barra.bottom ? `${id} tapado` : null;
    }, destino.slice(1));
    expect(tapado).toBeNull();
  }
};

test('se adapta a cualquier ancho desde 320 px', async ({ page }) => {
  for (const width of [320, 360, 375, 412, 600, 768, 1023, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await test.step(`${width} px`, async () => {
      for (const ruta of TODAS) {
        await page.goto(ruta);
        await sinDesbordar(page);
      }
      await sinTapar(page);
    });
  }
});

test('con la letra del navegador al 200 % no se desborda y deja leer', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  const tamano = page.viewportSize() ?? { width: 0, height: 0 };
  for (const width of new Set([tamano.width, 320, 360])) {
    await page.setViewportSize({ width, height: tamano.height });
    await test.step(`${width} px`, async () => {
      for (const ruta of TODAS) {
        await page.goto(ruta);
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
          '32px',
        );
        await sinDesbordar(page);
      }
    });
  }
  await page.setViewportSize(tamano);
  await sinTapar(page);
  // Después de desplazarse, la barra no debe ocupar más de un tercio de la pantalla.
  const ocupado = await page.evaluate(() => {
    window.scrollTo(0, 1500);
    const { top, bottom } = document.querySelector('.barra')?.getBoundingClientRect() ?? {
      top: 0,
      bottom: 0,
    };
    return (Math.min(bottom, innerHeight) - Math.max(top, 0)) / innerHeight;
  });
  expect(ocupado).toBeLessThan(1 / 3);
});
