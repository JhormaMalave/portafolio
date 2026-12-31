import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { cargar } from '../fuente/generar.ts';

const MODOS = [
  { modo: 'día', colorScheme: 'light' },
  { modo: 'noche', colorScheme: 'dark' },
] as const;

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
  test.describe(`prototipo de ${modo}`, () => {
    test.use({ colorScheme });
    test.beforeEach(async ({ page }) => {
      await page.goto('/prototipo/');
      await page.evaluate(() => document.fonts.ready);
    });

    test('todos los textos tienen contraste AA', async ({ page }) => {
      const textos = await medirTextos(page);
      expect(textos.length).toBeGreaterThan(30);
      expect(textos.filter(({ contraste }) => !(contraste >= 4.5))).toEqual([]);
    });

    test('no hay desplazamiento horizontal ni texto cortado', async ({ page }) => {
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
    });

    test('las ventanas no se tapan entre sí', async ({ page }) => {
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

    test('la fuente pixelada tiene todos los caracteres que se usan', async ({ page }) => {
      const textos = await page.evaluate(() =>
        [...document.querySelectorAll('h1, h2, h3, .cargo')]
          .filter((e) => getComputedStyle(e).fontFamily.startsWith('Fosforo'))
          .map((e) => e.textContent ?? ''),
      );
      const glifos = cargar();
      expect(textos.length).toBeGreaterThan(5);
      expect([...textos.join('').replace(/\s/g, ' ')].filter((c) => !glifos.has(c))).toEqual([]);
      // `load()` falla si el archivo no es una fuente válida.
      const cargadas = await page.evaluate(async () => {
        const fuentes = [...document.fonts].filter(({ family }) => family === 'Fosforo');
        await Promise.all(fuentes.map((fuente) => fuente.load()));
        return fuentes.map(({ weight, status }) => `${weight} ${status}`).sort();
      });
      expect(cargadas).toEqual(['700 loaded', 'normal loaded']);
    });

    test('nombre, cargo, experiencia y contacto se ven sin desplazarse', async ({ page }) => {
      for (const localizador of [
        page.getByRole('heading', { level: 1, name: 'Jhorma Malave', exact: true }),
        page.getByText('Desarrollador full stack', { exact: true }),
        page.getByText('Desde 2021, casi siempre en remoto'),
        page.getByRole('banner').getByRole('link', { name: 'Contacto' }),
        page.getByRole('banner').getByRole('link', { name: 'CV' }),
      ]) {
        await expect(localizador).toBeInViewport({ ratio: 1 });
      }
    });
  });
}

test('el modo cambia el aspecto, no el contenido, y se recuerda', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.clock.setFixedTime(new Date('2027-01-04T14:00:00Z')); // La hora de Caracas forma parte del contenido.
  await page.goto('/prototipo/');
  const principal = page.getByRole('main');
  const boton = page.getByRole('button', { name: 'Modo noche' });
  const fondo = () =>
    page
      .locator('.ventana')
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundColor);
  const [html, dia] = [await principal.innerHTML(), await fondo()];

  await boton.focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('button', { name: 'Modo día' })).toBeVisible();
  expect(await principal.innerHTML()).toBe(html);
  const noche = await fondo();
  expect(noche).not.toBe(dia);

  await page.reload();
  expect(await fondo()).toBe(noche);
});

test('el correo abre un mensaje a la dirección que se muestra', async ({ page }) => {
  await page.goto('/prototipo/');
  const correo = page.getByRole('main').getByRole('link', { name: /@/ });
  await expect(correo).toHaveAttribute('href', `mailto:${(await correo.innerText()).trim()}`);
});

const fondoDeVentana = (page: Page) =>
  page
    .locator('.ventana')
    .first()
    .evaluate((e) => getComputedStyle(e).backgroundColor);

test('se puede elegir el día con el sistema en oscuro', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/prototipo/');
  const dia = await fondoDeVentana(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  // El botón sigue al sistema aunque cambie con la página abierta.
  await page.getByRole('button', { name: 'Modo día' }).click();
  expect(await fondoDeVentana(page)).toBe(dia);
  await page.reload();
  expect(await fondoDeVentana(page)).toBe(dia);
});

test('el nombre es el primer encabezado', async ({ page }) => {
  await page.goto('/prototipo/');
  await expect(page.getByRole('heading').first()).toHaveAccessibleName('Jhorma Malave');
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('no se ofrece un botón que no funciona', async ({ page }) => {
    await page.goto('/prototipo/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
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
  await page.goto('/prototipo/');
  const enlace = page.getByRole('link', { name: 'Proyectos', exact: true });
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

/** Comprueba que nada se desborda y que la barra no tapa el destino de cada enlace del menú. */
const comprobarAjuste = async (page: Page) => {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
  for (const id of ['inicio', 'proyectos', 'trabajo', 'contacto']) {
    await page.goto(`/prototipo/#${id}`);
    const tapado = await page.evaluate((destino) => {
      const barra = document.querySelector('.barra')?.getBoundingClientRect();
      const titulo = document.getElementById(`${destino}-titulo`)?.getBoundingClientRect();
      if (!barra || !titulo) return 'falta un elemento';
      return barra.top < titulo.bottom && titulo.top < barra.bottom ? `${destino} tapado` : null;
    }, id);
    expect(tapado).toBeNull();
  }
};

test('se adapta a cualquier ancho desde 320 px', async ({ page }) => {
  for (const width of [320, 360, 375, 412, 600, 768, 1023, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/prototipo/');
    await test.step(`${width} px`, () => comprobarAjuste(page));
  }
});

test('con la letra del navegador al 200 % no se desborda y deja leer', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  await page.goto('/prototipo/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
    '32px',
  );
  await comprobarAjuste(page);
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
