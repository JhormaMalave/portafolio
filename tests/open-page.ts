import type { Page } from '@playwright/test';

/** Abre una página y espera a que la terminal, si la hay, esté lista: antes solo hay un aviso. */
export async function openPage(page: Page, path: string): Promise<void> {
  await page.goto(path);
  if ((await page.locator('astro-island').count()) > 0)
    await page.locator('.terminal').waitFor({ state: 'visible' });
}
