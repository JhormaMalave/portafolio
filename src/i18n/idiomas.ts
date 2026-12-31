// Idiomas, direcciones y textos de la interfaz. Los tipos obligan a que cada texto y cada
// dirección existan en los dos idiomas: si falta uno, `npm run check` falla.
export const IDIOMAS = ['es', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];

export const PAGINAS = ['inicio', 'proyectos', 'trabajo', 'contacto'] as const;
export type Pagina = (typeof PAGINAS)[number];

/** El español, idioma por defecto, no lleva prefijo (decisión 0011). */
export const RUTAS: Record<Pagina, Record<Idioma, string>> = {
  inicio: { es: '/', en: '/en/' },
  proyectos: { es: '/proyectos/', en: '/en/projects/' },
  trabajo: { es: '/como-trabajo/', en: '/en/how-i-work/' },
  contacto: { es: '/contacto/', en: '/en/contact/' },
};

export const otroIdioma = (idioma: Idioma): Idioma => (idioma === 'es' ? 'en' : 'es');

interface Textos {
  /** Nombre del idioma, escrito en ese mismo idioma. */
  nombre: string;
  saltar: string;
  menu: string;
  paginas: Record<Pagina, string>;
  cv: string;
  modoDia: string;
  modoNoche: string;
  cargo: string;
  descripcion: string;
  ejemplo: string;
  enConstruccion: string;
  comoSeConstruye: string;
  verPrototipo: string;
  descargarCv: string;
  cvPendiente: string;
}

export const TEXTOS: Record<Idioma, Textos> = {
  es: {
    nombre: 'Español',
    saltar: 'Saltar al contenido',
    menu: 'Principal',
    paginas: {
      inicio: 'Inicio',
      proyectos: 'Proyectos',
      trabajo: 'Cómo trabajo',
      contacto: 'Contacto',
    },
    cv: 'CV',
    modoDia: 'Modo día',
    modoNoche: 'Modo noche',
    cargo: 'Desarrollador full stack',
    descripcion: 'Aplicaciones web con Ruby on Rails, JavaScript y React.',
    ejemplo: '[EJEMPLO]',
    enConstruccion: 'Esta página está en construcción. El contenido se añadirá más adelante.',
    comoSeConstruye: 'Ver cómo se construye este sitio',
    verPrototipo: 'Ver el prototipo del diseño',
    descargarCv: 'Descargar CV (PDF)',
    cvPendiente: 'El CV se añadirá más adelante.',
  },
  en: {
    nombre: 'English',
    saltar: 'Skip to content',
    menu: 'Main',
    paginas: { inicio: 'Home', proyectos: 'Projects', trabajo: 'How I work', contacto: 'Contact' },
    cv: 'CV',
    modoDia: 'Day mode',
    modoNoche: 'Night mode',
    cargo: 'Full stack developer',
    descripcion: 'Web applications with Ruby on Rails, JavaScript and React.',
    ejemplo: '[SAMPLE]',
    enConstruccion: 'This page is under construction. Content will be added later.',
    comoSeConstruye: 'See how this site is built',
    verPrototipo: 'See the design prototype (in Spanish)',
    descargarCv: 'Download CV (PDF)',
    cvPendiente: 'The CV will be added later.',
  },
};
