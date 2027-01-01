// Lo que las páginas deben mostrar, leído directamente de los archivos de contenido.
import { readdirSync, readFileSync } from 'node:fs';
import type { Language } from '../src/i18n/languages.ts';

const FOLDER = 'src/content';
const read = (file: string) => readFileSync(`${FOLDER}/${file}`, 'utf8');
export const singleLine = (text: string) => text.replace(/\s+/g, ' ').trim();

const profile = read('profile.yaml');
/** Ruta del CV en cada idioma, o `undefined` mientras no haya. */
const cvPaths = /^cv:\n {2}es: (\S+)\n {2}en: (\S+)/m.exec(profile);
export const CV: Record<Language, string> | undefined = cvPaths
  ? { es: cvPaths[1] ?? '', en: cvPaths[2] ?? '' }
  : undefined;
export const EMAIL = /^email: (\S+)/m.exec(profile)?.[1] ?? '';

export const COMPANIES = readdirSync(`${FOLDER}/career`).map((file) => {
  return /^company: (.+)/m.exec(read(`career/${file}`))?.[1] ?? file;
});

/** Texto de un campo de un proyecto, sin comillas ni saltos. No es un lector de YAML completo. */
export function readField(project: string, name: string, language: Language): string {
  const block =
    new RegExp(`^${name}:\\n((?: .*\\n?)+)`, 'm').exec(read(`projects/${project}.yaml`))?.[1] ?? '';
  const value =
    new RegExp(`^ {2}${language}: ((?:.*\\n?)(?: {4}.*\\n?)*)`, 'm').exec(block)?.[1] ?? '';
  return singleLine(value.replace(/^>-/, '')).replace(/^'(.*)'$/, '$1');
}

/** Rutas de este repositorio a las que enlaza «Cómo trabajo». */
export const EVIDENCE = [
  ...read('work.yaml').matchAll(
    /link: https:\/\/github\.com\/[^/]+\/[^/]+\/(?:blob|tree)\/main\/(\S+)/g,
  ),
].map(([, path = '']) => path);

/** Teléfono del CV, que no debe salir en la web. */
export const PHONE = /^phone: (.+)/m.exec(read('cv.yaml'))?.[1] ?? '';

export const LINKEDIN = /^linkedin: (\S+)/m.exec(profile)?.[1] ?? '';

/** Título de cada trabajo anterior, en un idioma. */
export function earlierTitles(language: Language): string[] {
  const block =
    read('cv.yaml')
      .split(/^earlier:\n/m)[1]
      ?.split(/^\S/m)[0] ?? '';
  const titles = block.matchAll(/- title:\n {6}es: (.+)\n {6}en: (.+)/g);
  return [...titles].map(([, es = '', en = '']) => ({ es, en })[language]);
}
