// Lo que el esquema no puede ver, porque mira cada archivo por separado. Si algo falla, no se compila.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Language } from '../i18n/languages.ts';

const KNOWN = /^((profile|work|cv)\.yaml|(projects|career)\/[^/]+\.yaml|[^/]+\.ts|LICENSE)$/;

/** Astro ignora sin avisar lo que no encaja en su patrón, por ejemplo un `.yml`. */
export function checkFiles(folder: string): void {
  const unknownFiles = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(folder.length + 1)
        .replaceAll('\\', '/'),
    )
    .filter((path) => !KNOWN.test(path));
  if (unknownFiles.length > 0) {
    throw new Error(
      `Astro ignoraría estos archivos de contenido: ${unknownFiles.join(', ')}. Usa .yaml y sin subcarpetas`,
    );
  }
}

export function checkOrder(projects: { order: number }[]): void {
  if (projects.length === 0) throw new Error('No hay ningún proyecto');
  if (new Set(projects.map(({ order }) => order)).size < projects.length) {
    throw new Error('Hay dos proyectos con el mismo «order»');
  }
}

interface Job {
  company: string;
  start: string;
  end?: string | undefined;
}

export function checkJobs(jobs: Job[], today = new Date()): void {
  if (jobs.length === 0) throw new Error('No hay ningún empleo');
  const ongoing = jobs.filter(({ end }) => !end).map(({ company }) => company);
  if (ongoing.length > 1)
    throw new Error(`Hay más de un empleo sin fecha de fin: ${ongoing.join(', ')}`);
  const currentMonth = today.toISOString().slice(0, 7);
  const future = jobs.find(({ start, end }) => (end ?? start) > currentMonth);
  if (future) throw new Error(`«${future.company}» tiene una fecha futura`);
}

export function checkCv(publicFolder: string, cv?: Record<Language, string>): void {
  for (const path of Object.values(cv ?? {})) {
    if (!existsSync(join(publicFolder, path))) throw new Error(`El CV no existe: public${path}`);
  }
}

/** «Abril de 2023 – hoy» o «April 2023 – present». */
export function period(language: Language, start: string, end?: string): string {
  const format = new Intl.DateTimeFormat(language, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const month = (value: string) => format.format(new Date(`${value}-01T00:00:00Z`));
  const current = { es: 'hoy', en: 'present' }[language];
  const complete = `${month(start)} – ${end ? month(end) : current}`;
  return complete.charAt(0).toLocaleUpperCase(language) + complete.slice(1);
}
