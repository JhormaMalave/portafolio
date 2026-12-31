import { join } from 'node:path';
import { getCollection, getEntry } from 'astro:content';
import { comprobarArchivos, comprobarCv, comprobarEmpleos, comprobarOrden } from './comprobar';

/** Todas las páginas leen el perfil, así que aquí se comprueba también lo que Astro ignoraría. */
export async function leerPerfil() {
  comprobarArchivos(join(process.cwd(), 'src/contenido'));
  const entrada = await getEntry('perfil', 'perfil');
  if (!entrada) throw new Error('Falta src/contenido/perfil.yaml');
  comprobarCv(join(process.cwd(), 'public'), entrada.data.cv);
  return entrada.data;
}

export async function leerTrabajo() {
  const entrada = await getEntry('trabajo', 'trabajo');
  if (!entrada) throw new Error('Falta src/contenido/trabajo.yaml');
  return entrada.data;
}

export async function leerProyectos() {
  const proyectos = (await getCollection('proyectos')).map(({ id, data }) => ({ id, ...data }));
  comprobarOrden(proyectos);
  return proyectos.sort((a, b) => a.orden - b.orden);
}

/** Del empleo más reciente al más antiguo. */
export async function leerTrayectoria() {
  const empleos = (await getCollection('trayectoria')).map(({ data }) => data);
  comprobarEmpleos(empleos);
  return empleos.sort((a, b) => b.desde.localeCompare(a.desde));
}
