// Mapa del sitio, generado a partir de PATHS: una página nueva entra sola, en los dos idiomas.
import type { APIRoute } from 'astro';
import { LANGUAGES, PAGES, PATHS } from '../i18n/languages';

export const GET: APIRoute = ({ site }) => {
  const entries = PAGES.flatMap((pageId) => {
    const links = LANGUAGES.map(
      (language) =>
        `<xhtml:link rel="alternate" hreflang="${language}" href="${new URL(PATHS[pageId][language], site).href}"/>`,
    ).join('');
    return LANGUAGES.map(
      (language) => `<url><loc>${new URL(PATHS[pageId][language], site).href}</loc>${links}</url>`,
    );
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
