import react from '@astrojs/react';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';

/** Añade las páginas que se imprimen como CV, solo al ejecutar `npm run cv`. */
const printCv: AstroIntegration = {
  name: 'print-cv',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      if (process.env['PRINT_CV'] === 'true')
        injectRoute({ pattern: '/print-cv/[language]', entrypoint: './print/Cv.astro' });
    },
  },
};

export default defineConfig({
  site: 'https://portafolio.jhormamalave.workers.dev',
  output: 'static',
  // React es solo para la terminal (decisión 0016).
  integrations: [react(), printCv],
});
