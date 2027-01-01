import { expect, test, type Page } from '@playwright/test';
import { LANGUAGES, PAGES, PATHS, TEXTS } from '../src/i18n/languages.ts';
import { COMPANIES, CV, EMAIL, LINKEDIN } from './content.ts';
import { openPage } from './open-page.ts';

const texts = TEXTS.es;
const command = (page: Page) => page.getByRole('textbox', { name: texts.terminalPrompt });
const output = (page: Page) => page.getByRole('log', { name: texts.terminalOutput });

async function run(page: Page, text: string) {
  await command(page).fill(text);
  await command(page).press('Enter');
}

test('solo la página de la terminal carga archivos de JavaScript', async ({ page }) => {
  let scripts = 0;
  page.on('request', (request) => (scripts += Number(request.resourceType() === 'script')));
  for (const pageId of PAGES.filter((id) => id !== 'terminal'))
    for (const language of LANGUAGES) await page.goto(PATHS[pageId][language]);
  expect(scripts).toBe(0);
  await openPage(page, PATHS.terminal.es);
  expect(scripts).toBeGreaterThan(0); // La prueba sí ve los archivos cuando los hay.
});

test('se usa solo con el teclado', async ({ page }) => {
  await openPage(page, PATHS.terminal.es);
  await command(page).focus();
  await page.keyboard.type('contacto');
  await page.keyboard.press('Enter');
  await expect(output(page).getByRole('link', { name: EMAIL })).toHaveAttribute(
    'href',
    `mailto:${EMAIL}`,
  );
  await expect(command(page)).toBeFocused();
  await expect(command(page)).toHaveValue('');
  // El tabulador sale de la terminal en los dos sentidos: no atrapa el foco.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: texts.terminalRun })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(command(page)).not.toBeFocused();
});

test('las flechas recorren lo ya escrito', async ({ page }) => {
  await openPage(page, PATHS.terminal.es);
  await command(page).press('ArrowUp');
  await expect(command(page)).toHaveValue('');
  await run(page, 'quien');
  await run(page, 'abrir 1');
  for (const [key, value] of [
    ['ArrowUp', 'abrir 1'],
    ['ArrowUp', 'quien'],
    ['ArrowUp', 'quien'],
    ['ArrowDown', 'abrir 1'],
    ['ArrowDown', ''],
  ] as const) {
    await command(page).press(key);
    await expect(command(page)).toHaveValue(value);
  }
});

test('los botones hacen lo mismo que escribir', async ({ page }) => {
  await openPage(page, PATHS.terminal.es);
  const buttons = page.getByRole('list', { name: texts.terminalShortcuts }).getByRole('button');
  await buttons.filter({ hasText: 'trayectoria' }).click();
  for (const company of COMPANIES) await expect(output(page)).toContainText(company);
  await buttons.filter({ hasText: 'limpiar' }).click();
  await expect(output(page).getByRole('paragraph')).toHaveText([texts.terminalWelcome]);
});

test('el lector de pantalla recibe cada respuesta sin el adorno', async ({ page }) => {
  await openPage(page, PATHS.terminal.es);
  await run(page, 'nada');
  // `log` anuncia lo que se añade. El signo «>» queda fuera de lo que se lee.
  await expect(output(page)).toMatchAriaSnapshot(`
    - log:
      - paragraph: ${texts.terminalWelcome}
      - paragraph: nada
      - paragraph: /No conozco «nada»/
  `);
});

test('una respuesta larga se lee desde su principio', async ({ page }) => {
  await openPage(page, PATHS.terminal.es);
  await run(page, 'trabajo');
  await run(page, 'abrir 1');
  const [box, echo] = await Promise.all([
    output(page).boundingBox(),
    output(page).locator('.echo').last().boundingBox(),
  ]);
  expect(echo?.y).toBeGreaterThanOrEqual(box?.y ?? Infinity);
  expect(echo?.y).toBeLessThan((box?.y ?? 0) + (box?.height ?? 0) / 2);
});

test('«modo» hace lo mismo que el botón de la barra', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openPage(page, PATHS.terminal.es);
  await run(page, 'modo');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'night');
  await expect(page.getByRole('banner').getByRole('button')).toHaveText(texts.dayMode);
});

test('no se pierde lo que se está escribiendo', async ({ page }) => {
  await openPage(page, PATHS.terminal.es);
  const press = async (key: string, value: string) => {
    await command(page).press(key);
    await expect(command(page)).toHaveValue(value);
  };
  await command(page).fill('abrir 2');
  await press('ArrowDown', 'abrir 2');
  await press('ArrowUp', 'abrir 2'); // Todavía no hay historial.
  await run(page, 'quien');
  await command(page).fill('abrir 3');
  await press('Shift+ArrowUp', 'abrir 3');
  await press('ArrowUp', 'quien');
  await press('ArrowDown', 'abrir 3');
  // Lo recuperado y cambiado también es texto nuevo.
  await press('ArrowUp', 'quien');
  await press('s', 'quiens');
  await press('ArrowDown', 'quiens');
  // Mientras se compone un carácter, las flechas son del teclado del sistema.
  await command(page).dispatchEvent('keydown', { key: 'ArrowUp', isComposing: true });
  await expect(command(page)).toHaveValue('quiens');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`el foco se ve en los enlaces de la pantalla (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await openPage(page, PATHS.terminal.es);
    await run(page, 'contacto');
    await output(page).focus();
    await page.keyboard.press('Tab');
    await expect(output(page).getByRole('link', { name: EMAIL })).toBeFocused();
    const colors = await output(page).evaluate((screen) => [
      getComputedStyle(document.activeElement ?? screen).outlineColor,
      getComputedStyle(screen).backgroundColor,
    ]);
    const [outline = 0, background = 0] = colors.map((color) => {
      const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/g) ?? []).map((value) => {
        const c = Number(value) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    });
    const contrast =
      (Math.max(outline, background) + 0.05) / (Math.min(outline, background) + 0.05);
    expect(contrast).toBeGreaterThanOrEqual(3);
  });
}

/** Solo letras y números: así «Problema: texto» coincide con una etiqueta seguida de su texto. */
const compact = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

for (const { language, commands, hints, other } of [
  {
    language: 'es',
    commands: [
      'quien',
      'proyectos',
      'abrir 1',
      'abrir 2',
      'abrir 3',
      'trabajo',
      'trayectoria',
      'contacto',
    ],
    hints: ['Para ver uno: abrir y su número.', 'Ver en la página de proyectos'],
    other: 'en',
  },
  {
    language: 'en',
    commands: ['about', 'projects', 'open 1', 'open 2', 'open 3', 'work', 'career', 'contact'],
    hints: ['To read one: open and its number.', 'See it on the projects page'],
    other: 'es',
  },
] as const) {
  test(`todo lo que responde está también en las páginas del menú (${language})`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const linksIn = (selector: string) =>
      page
        .locator(`${selector} a`)
        .evaluateAll((links: HTMLAnchorElement[]) => links.map((a) => a.href));

    let site = '';
    const siteLinks: string[] = [];
    for (const pageId of PAGES.filter((id) => id !== 'terminal')) {
      await page.goto(PATHS[pageId][language]);
      site += compact((await page.getByRole('main').textContent()) ?? '');
      siteLinks.push(...(await linksIn('main')));
    }

    await openPage(page, PATHS.terminal[language]);
    const prompt = page.getByRole('textbox', { name: TEXTS[language].terminalPrompt });
    for (const text of commands) {
      await prompt.fill(text);
      await prompt.press('Enter');
    }
    const answers = await page.locator('.screen > div > p:not(.echo)').allTextContents();
    expect(answers.length).toBeGreaterThan(25);
    // El número de la lista de proyectos es lo único que añade la terminal.
    const missing = answers.filter((text) => !site.includes(compact(text.replace(/^\d+\. /, ''))));
    expect(new Set(missing)).toEqual(new Set(hints));
    expect((await linksIn('.screen')).filter((href) => !siteLinks.includes(href))).toEqual([]);

    const log = page.getByRole('log');
    await expect(log.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', LINKEDIN);
    if (CV)
      await expect(log.getByRole('link', { name: TEXTS[language].downloadCv })).toHaveAttribute(
        'href',
        CV[language],
      );

    await prompt.fill('idioma');
    await prompt.press('Enter');
    const link = page.getByRole('log').getByRole('link', { name: TEXTS[other].name });
    await expect(link).toHaveAttribute('lang', other);
    await link.click();
    await expect(page).toHaveURL(PATHS.terminal[other]);
    await expect(page.locator('.terminal')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

/** Mientras no funcione, se explica qué hacer y no se ofrece dónde escribir. */
const expectOnlyNotice = async (page: Page) => {
  await page.goto(PATHS.terminal.es);
  await expect(page.getByText(texts.terminalFallback)).toBeVisible();
  await expect(page.getByRole('main').locator('input, button')).toHaveCount(0);
};

test('si su JavaScript no llega, queda el aviso', async ({ page }) => {
  await page.route('**/*.js', (route) => route.abort());
  await expectOnlyNotice(page);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('queda el aviso', async ({ page }) => expectOnlyNotice(page));
});
