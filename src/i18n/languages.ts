// Idiomas, direcciones y textos de la interfaz. Los tipos obligan a que cada texto y cada
// dirección existan en los dos idiomas: si falta uno, `npm run check` falla.
export const LANGUAGES = ['es', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export const PAGES = ['home', 'projects', 'work', 'contact', 'terminal'] as const;
export type PageId = (typeof PAGES)[number];

/** La terminal es un extra: se llega desde la portada, no desde el menú. */
export const MENU = PAGES.filter((page) => page !== 'terminal');

/** El español, idioma por defecto, no lleva prefijo (decisión 0011). */
export const PATHS: Record<PageId, Record<Language, string>> = {
  home: { es: '/', en: '/en/' },
  projects: { es: '/proyectos/', en: '/en/projects/' },
  work: { es: '/como-trabajo/', en: '/en/how-i-work/' },
  contact: { es: '/contacto/', en: '/en/contact/' },
  terminal: { es: '/terminal/', en: '/en/terminal/' },
};

export const otherLanguage = (language: Language): Language => (language === 'es' ? 'en' : 'es');

interface Texts {
  /** Nombre del idioma, escrito en ese mismo idioma. */
  name: string;
  skip: string;
  menu: string;
  pages: Record<PageId, string>;
  /** Lo que muestran los buscadores y los enlaces compartidos. La de Inicio está en el perfil. */
  descriptions: Record<Exclude<PageId, 'home'>, string>;
  shareAlt: string;
  cv: string;
  dayMode: string;
  nightMode: string;
  draft: string;
  experience: string;
  workMode: string;
  city: string;
  explore: string;
  seeProjects: string;
  seeWork: string;
  career: string;
  projectsIntro: string;
  earlier: string;
  problem: string;
  contribution: string;
  result: string;
  stack: string;
  contactIntro: string;
  downloadCv: string;
  notFound: string;
  notFoundDetail: string;
  goHome: string;
  openTerminal: string;
  terminalIntro: string;
  terminalFallback: string;
  terminalWelcome: string;
  terminalOutput: string;
  terminalPrompt: string;
  terminalRun: string;
  terminalShortcuts: string;
}

export const TEXTS: Record<Language, Texts> = {
  es: {
    name: 'Español',
    skip: 'Saltar al contenido',
    menu: 'Principal',
    pages: {
      home: 'Inicio',
      projects: 'Proyectos',
      work: 'Cómo trabajo',
      contact: 'Contacto',
      terminal: 'Terminal',
    },
    descriptions: {
      projects: 'Casos reales contados con su problema, lo que hice y el resultado.',
      work: 'Cómo construyo con IA: qué defino, qué delego, cómo lo compruebo y quién decide. Cada paso enlaza a su prueba.',
      contact: 'Mi correo, mi CV, mi LinkedIn, mi GitHub y la hora que es donde estoy.',
      terminal:
        'Un extra para curiosear: lo mismo que cuentan las demás páginas, con comandos o botones.',
    },
    shareAlt:
      'Ventana de un escritorio antiguo con el nombre y el cargo del autor, y el dibujo de un ordenador.',
    cv: 'CV',
    dayMode: 'Modo día',
    nightMode: 'Modo noche',
    draft: '[BORRADOR]',
    experience: 'Experiencia',
    workMode: 'Modalidad',
    city: 'Estoy en',
    explore: 'Sigue por aquí',
    seeProjects: 'Ver los proyectos',
    seeWork: 'Ver cómo trabajo',
    career: 'Trayectoria',
    projectsIntro: 'Casos reales, con el problema, lo que hice y el resultado.',
    earlier: 'Antes también hice',
    problem: 'Problema',
    contribution: 'Qué hice',
    result: 'Resultado',
    stack: 'Con qué',
    contactIntro: '¿Quieres comentarme algo? Escríbeme.',
    downloadCv: 'Descargar CV (PDF)',
    notFound: 'Esta página no existe',
    notFoundDetail:
      'Puede que la dirección esté mal escrita o que la página haya cambiado de sitio.',
    goHome: 'Volver al inicio',
    openTerminal: 'Abrir la terminal',
    terminalIntro:
      'Un extra para curiosear. Todo lo que cuenta está también en las páginas del menú.',
    terminalFallback:
      'La terminal se está cargando. Si no aparece, usa el menú: no te pierdes nada.',
    terminalWelcome: 'Listo. Escribe «ayuda» o pulsa un botón.',
    terminalOutput: 'Respuestas de la terminal',
    terminalPrompt: 'Comando',
    terminalRun: 'Ejecutar',
    terminalShortcuts: 'Comandos frecuentes',
  },
  en: {
    name: 'English',
    skip: 'Skip to content',
    menu: 'Main',
    pages: {
      home: 'Home',
      projects: 'Projects',
      work: 'How I work',
      contact: 'Contact',
      terminal: 'Terminal',
    },
    descriptions: {
      projects: 'Real cases, each with its problem, what I did and the result.',
      work: 'How I build with AI: what I define, what I delegate, how I verify it and who decides. Each step links to its evidence.',
      contact: 'My email, CV, LinkedIn and GitHub, and the time where I am.',
      terminal:
        'An extra for the curious: the same as the other pages, through commands or buttons.',
    },
    shareAlt:
      'A window on an old desktop with the author’s name and role, and a drawing of a computer.',
    cv: 'CV',
    dayMode: 'Day mode',
    nightMode: 'Night mode',
    draft: '[DRAFT]',
    experience: 'Experience',
    workMode: 'Work mode',
    city: 'Based in',
    explore: 'Where to next?',
    seeProjects: 'See the projects',
    seeWork: 'See how I work',
    career: 'Career',
    projectsIntro: 'Real cases, with the problem, what I did and the result.',
    earlier: 'Earlier work',
    problem: 'Problem',
    contribution: 'What I did',
    result: 'Result',
    stack: 'Built with',
    contactIntro: 'Want to get in touch? Write to me.',
    downloadCv: 'Download CV (PDF)',
    notFound: 'This page does not exist',
    notFoundDetail: 'The address may be misspelled, or the page may have moved.',
    goHome: 'Back to the home page',
    openTerminal: 'Open the terminal',
    terminalIntro:
      'An extra for the curious. Everything it tells you is also on the pages in the menu.',
    terminalFallback:
      'The terminal is loading. If it does not appear, use the menu: you are not missing anything.',
    terminalWelcome: 'Ready. Type "help" or press a button.',
    terminalOutput: 'Terminal responses',
    terminalPrompt: 'Command',
    terminalRun: 'Run',
    terminalShortcuts: 'Common commands',
  },
};
