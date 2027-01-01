// Abre el sitio compilado en un navegador, sin servidor: responde cada petición con su archivo.
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import type { Page } from '@playwright/test';

export const ORIGIN = 'http://print.localhost';
export const PUBLIC = join(import.meta.dirname, '../public');

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
};

export async function serveFrom(page: Page, folder: string): Promise<void> {
  await page.route(`${ORIGIN}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    const file = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    const contentType = TYPES[extname(file)] ?? 'application/octet-stream';
    await route.fulfill({ body: await readFile(join(folder, file)), contentType });
  });
}
