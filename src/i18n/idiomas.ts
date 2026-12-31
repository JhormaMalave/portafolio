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
  borrador: string;
  experiencia: string;
  modalidad: string;
  ciudad: string;
  explorar: string;
  verProyectos: string;
  verTrabajo: string;
  trayectoria: string;
  entradaProyectos: string;
  problema: string;
  aporte: string;
  resultado: string;
  tecnica: string;
  verCodigo: string;
  entradaContacto: string;
  descargarCv: string;
  noExiste: string;
  noExisteDetalle: string;
  volver: string;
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
    borrador: '[BORRADOR]',
    experiencia: 'Experiencia',
    modalidad: 'Modalidad',
    ciudad: 'Estoy en',
    explorar: 'Sigue por aquí',
    verProyectos: 'Ver los proyectos',
    verTrabajo: 'Ver cómo trabajo',
    trayectoria: 'Trayectoria',
    entradaProyectos: 'Casos reales, con el problema, lo que hice y el resultado.',
    problema: 'Problema',
    aporte: 'Qué hice',
    resultado: 'Resultado',
    tecnica: 'Con qué',
    verCodigo: 'Ver el código y todo el proceso',
    entradaContacto: '¿Quieres comentarme algo? Escríbeme.',
    descargarCv: 'Descargar CV (PDF)',
    noExiste: 'Esta página no existe',
    noExisteDetalle:
      'Puede que la dirección esté mal escrita o que la página haya cambiado de sitio.',
    volver: 'Volver al inicio',
  },
  en: {
    nombre: 'English',
    saltar: 'Skip to content',
    menu: 'Main',
    paginas: { inicio: 'Home', proyectos: 'Projects', trabajo: 'How I work', contacto: 'Contact' },
    cv: 'CV',
    modoDia: 'Day mode',
    modoNoche: 'Night mode',
    borrador: '[DRAFT]',
    experiencia: 'Experience',
    modalidad: 'Work mode',
    ciudad: 'Based in',
    explorar: 'Where to next',
    verProyectos: 'See the projects',
    verTrabajo: 'See how I work',
    trayectoria: 'Career',
    entradaProyectos: 'Real cases, with the problem, what I did and the result.',
    problema: 'Problem',
    aporte: 'What I did',
    resultado: 'Result',
    tecnica: 'Built with',
    verCodigo: 'See the code and the whole process',
    entradaContacto: 'Want to get in touch? Write to me.',
    descargarCv: 'Download CV (PDF)',
    noExiste: 'This page does not exist',
    noExisteDetalle: 'The address may be misspelled, or the page may have moved.',
    volver: 'Back to the home page',
  },
};
