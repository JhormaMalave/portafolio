import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://portafolio.jhormamalave.workers.dev',
  output: 'static',
  integrations: [react()], // Solo para la terminal (decisión 0016).
});
