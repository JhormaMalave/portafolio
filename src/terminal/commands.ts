// Lógica de la terminal, sin React ni navegador: recibe lo que se escribe y devuelve líneas.
import type { Language } from '../i18n/languages.ts';

export interface Line {
  text: string;
  href?: string;
  /** Idioma, si no es el de la página. */
  lang?: Language;
}

export interface Output {
  lines: Line[];
  effect?: 'clear' | 'toggle-mode';
}

/** Contenido ya traducido: la página se lo pasa a la terminal, que no consulta nada más. */
export interface TerminalData {
  language: Language;
  name: string;
  role: string;
  bio: string;
  email: string;
  github: string;
  cv?: string | undefined;
  projects: {
    title: string;
    problem: string;
    contribution: string;
    result: string;
    href: string;
  }[];
  steps: { title: string; text: string; href: string }[];
  jobs: { company: string; location: string; period: string }[];
  otherLanguage: { name: string; href: string; lang: Language };
}

const NAMES = {
  help: { es: 'ayuda', en: 'help' },
  about: { es: 'quien', en: 'about' },
  projects: { es: 'proyectos', en: 'projects' },
  open: { es: 'abrir', en: 'open' },
  work: { es: 'trabajo', en: 'work' },
  career: { es: 'trayectoria', en: 'career' },
  contact: { es: 'contacto', en: 'contact' },
  language: { es: 'idioma', en: 'language' },
  mode: { es: 'modo', en: 'mode' },
  clear: { es: 'limpiar', en: 'clear' },
} as const satisfies Record<string, Record<Language, string>>;
type Command = keyof typeof NAMES;

const TEXTS = {
  es: {
    help: 'Escribe un comando o pulsa uno de los botones:',
    descriptions: {
      help: 'esta lista',
      about: 'quién soy',
      projects: 'los proyectos, numerados',
      open: 'un proyecto, por ejemplo: abrir 1',
      work: 'cómo trabajo, paso a paso',
      career: 'dónde he trabajado',
      contact: 'cómo escribirme',
      language: 'esta terminal en inglés',
      mode: 'cambia entre día y noche',
      clear: 'borra la pantalla',
    },
    openHint: 'Para ver uno: abrir y su número.',
    whichProject: (total: number) => `Dime cuál, del 1 al ${total}. Por ejemplo: abrir 1`,
    problem: 'Problema',
    contribution: 'Qué hice',
    result: 'Resultado',
    seePage: 'Ver en la página de proyectos',
    cv: 'Descargar CV (PDF)',
    modeChanged: 'Modo cambiado.',
    unknown: (input: string) => `No conozco «${input}». Prueba con: ayuda`,
  },
  en: {
    help: 'Type a command or press one of the buttons:',
    descriptions: {
      help: 'this list',
      about: 'who I am',
      projects: 'the projects, numbered',
      open: 'one project, for example: open 1',
      work: 'how I work, step by step',
      career: 'where I have worked',
      contact: 'how to reach me',
      language: 'this terminal in Spanish',
      mode: 'switches between day and night',
      clear: 'clears the screen',
    },
    openHint: 'To read one: open and its number.',
    whichProject: (total: number) => `Tell me which one, from 1 to ${total}. For example: open 1`,
    problem: 'Problem',
    contribution: 'What I did',
    result: 'Result',
    seePage: 'See it on the projects page',
    cv: 'Download CV (PDF)',
    modeChanged: 'Mode changed.',
    unknown: (input: string) => `I don't know "${input}". Try: help`,
  },
} as const;

const COMMANDS = Object.keys(NAMES) as Command[];

/** Quita tildes, mayúsculas y espacios sobrantes: «Quién » es lo mismo que «quien». */
const normalize = (input: string) =>
  input
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

/** Los comandos se entienden en los dos idiomas, sea cual sea el de la página. */
const findCommand = (word: string) =>
  COMMANDS.find((command) => Object.values<string>(NAMES[command]).includes(word));

export const commandName = (command: Command, language: Language): string =>
  NAMES[command][language];

/** Botones que evitan tener que escribir. */
export const shortcuts = (language: Language): string[] =>
  (['help', 'about', 'projects', 'work', 'career', 'contact', 'clear'] as const).map((command) =>
    commandName(command, language),
  );

export function execute(input: string, data: TerminalData): Output {
  const texts = TEXTS[data.language];
  const [word = '', argument = ''] = normalize(input).split(/\s+/);
  const lines = (...items: (string | Line)[]): Output => ({
    lines: items.map((item) => (typeof item === 'string' ? { text: item } : item)),
  });

  switch (findCommand(word)) {
    case 'help':
      return lines(
        texts.help,
        ...COMMANDS.map(
          (command) => `${commandName(command, data.language)}: ${texts.descriptions[command]}`,
        ),
      );
    case 'about':
      return lines(`${data.name}. ${data.role}.`, data.bio);
    case 'projects':
      return lines(...data.projects.map(({ title }, i) => `${i + 1}. ${title}`), texts.openHint);
    case 'open': {
      const project = /^\d+$/.test(argument) ? data.projects[Number(argument) - 1] : undefined;
      if (!project) return lines(texts.whichProject(data.projects.length));
      return lines(
        project.title,
        `${texts.problem}: ${project.problem}`,
        `${texts.contribution}: ${project.contribution}`,
        `${texts.result}: ${project.result}`,
        { text: texts.seePage, href: project.href },
      );
    }
    case 'work':
      return lines(
        ...data.steps.map(({ title, text, href }) => ({ text: `${title}. ${text}`, href })),
      );
    case 'career':
      return lines(
        ...data.jobs.map(({ company, location, period }) => `${company}. ${location}. ${period}.`),
      );
    case 'contact':
      return lines(
        { text: data.email, href: `mailto:${data.email}` },
        { text: 'GitHub', href: data.github },
        ...(data.cv ? [{ text: texts.cv, href: data.cv }] : []),
      );
    case 'language': {
      const { name, href, lang } = data.otherLanguage;
      return lines({ text: name, href, lang });
    }
    case 'mode':
      return { ...lines(texts.modeChanged), effect: 'toggle-mode' };
    case 'clear':
      return { lines: [], effect: 'clear' };
    default:
      return word ? lines(texts.unknown(input.trim())) : lines();
  }
}
