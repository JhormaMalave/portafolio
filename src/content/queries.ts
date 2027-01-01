import { join } from 'node:path';
import { getCollection, getEntry } from 'astro:content';
import { checkFiles, checkCv, checkJobs, checkOrder } from './checks';

/** Todas las páginas leen el perfil, así que aquí se comprueba también lo que Astro ignoraría. */
export async function readProfile() {
  checkFiles(join(process.cwd(), 'src/content'));
  const entry = await getEntry('profile', 'profile');
  if (!entry) throw new Error('Falta src/content/profile.yaml');
  // Al generar los PDF todavía pueden faltar.
  if (process.env['PRINT_CV'] !== 'true') checkCv(join(process.cwd(), 'public'), entry.data.cv);
  return entry.data;
}

/** Lo que solo está en el CV, y los trabajos anteriores que también muestra Proyectos. */
export async function readCv() {
  const entry = await getEntry('cv', 'cv');
  if (!entry) throw new Error('Falta src/content/cv.yaml');
  return entry.data;
}

export async function readWork() {
  const entry = await getEntry('work', 'work');
  if (!entry) throw new Error('Falta src/content/work.yaml');
  return entry.data;
}

export async function readProjects() {
  const projects = (await getCollection('projects')).map(({ id, data }) => ({ id, ...data }));
  checkOrder(projects);
  return projects.sort((a, b) => a.order - b.order);
}

/** Del empleo más reciente al más antiguo. */
export async function readCareer() {
  const jobs = (await getCollection('career')).map(({ data }) => data);
  checkJobs(jobs);
  return jobs.sort((a, b) => b.start.localeCompare(a.start));
}
