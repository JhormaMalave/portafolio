import { expect, test, type Page } from '@playwright/test';
import { LANGUAGES, PAGES, PATHS, TEXTS } from '../src/i18n/languages.ts';
import { COMPANIES, EMAIL, singleLine } from './content.ts';

const texts = TEXTS.es;
const command = (page: Page) => page.getByRole('textbox', { name: texts.terminalPrompt });
const output = (page: Page) => page.getByRole('log', { name: texts.terminalOutput });

/** Espera a que React tome el control: antes, escribir no serviría de nada. */
async function openTerminal(page: Page, path: string = PATHS.terminal.es) {
  await page.goto(path);
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
}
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
  await openTerminal(page);
  expect(scripts).toBeGreaterThan(0); // La prueba sí ve los archivos cuando los hay.
});

test('se usa solo con el teclado', async ({ page }) => {
  await openTerminal(page);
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
  await openTerminal(page);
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
  await openTerminal(page);
  const buttons = page.getByRole('list', { name: texts.terminalShortcuts }).getByRole('button');
  await buttons.filter({ hasText: 'trayectoria' }).click();
  for (const company of COMPANIES) await expect(output(page)).toContainText(company);
  await buttons.filter({ hasText: 'limpiar' }).click();
  await expect(output(page).getByRole('paragraph')).toHaveText([texts.terminalWelcome]);
});

test('el lector de pantalla recibe cada respuesta sin el adorno', async ({ page }) => {
  await openTerminal(page);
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
  await openTerminal(page);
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
  await openTerminal(page);
  await run(page, 'modo');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'night');
  await expect(page.getByRole('banner').getByRole('button')).toHaveText(texts.dayMode);
});

for (const language of LANGUAGES) {
  test(`todo lo que cuenta está también en las páginas del menú (${language})`, async ({
    page,
  }) => {
    let site = '';
    for (const pageId of PAGES.filter((id) => id !== 'terminal')) {
      await page.goto(PATHS[pageId][language]);
      site += singleLine((await page.getByRole('main').textContent()) ?? '');
    }
    await openTerminal(page, PATHS.terminal[language]);
    const data = await page.locator('astro-island').getAttribute('props');
    const values: string[] = [];
    // Astro guarda los datos como pares [tipo, valor].
    JSON.stringify(JSON.parse(data ?? ''), (key, value: unknown) => {
      if (typeof value === 'string' && !['href', 'language', 'lang', 'github'].includes(key))
        values.push(value);
      return value;
    });
    const missing = values.filter(
      (value) => /\s|@/.test(value) && !site.includes(singleLine(value)),
    );
    expect(values.length).toBeGreaterThan(20);
    expect(missing).toEqual([]);
  });
}

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('no se muestra una terminal que no funciona, y se dice por qué', async ({ page }) => {
    await page.goto(PATHS.terminal.es);
    await expect(page.locator('noscript')).toBeVisible();
    await expect(page.locator('noscript')).toHaveText(texts.terminalNoScript, {
      useInnerText: true,
    });
    await expect(command(page)).toBeHidden();
  });
});
