import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { empleo, perfil, proyecto, trabajo } from './contenido/esquema';

const desde = (carpeta: string, pattern = '*.yaml') =>
  glob({ base: `./src/contenido${carpeta}`, pattern });

export const collections = {
  proyectos: defineCollection({ loader: desde('/proyectos'), schema: proyecto }),
  trayectoria: defineCollection({ loader: desde('/trayectoria'), schema: empleo }),
  perfil: defineCollection({ loader: desde('', 'perfil.yaml'), schema: perfil }),
  trabajo: defineCollection({ loader: desde('', 'trabajo.yaml'), schema: trabajo }),
};
