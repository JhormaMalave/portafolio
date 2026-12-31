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
      const [a, b] = [luz(leer(getComputedStyle(padre).color)), fondo ? luz(fondo) : NaN];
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
            return (
              caja.right > ancho + 0.5 ||
              caja.left < -0.5 ||
              (e instanceof HTMLElement &&
                e.scrollWidth > e.clientWidth + 1 &&
                getComputedStyle(e).display !== 'inline')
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
      expect(await page.evaluate(() => document.fonts.check('700 24px Fosforo'))).toBe(true);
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
