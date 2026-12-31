import { getCollection, getEntry } from 'astro:content';
import type { Idioma } from '../i18n/idiomas';

export async function leerPerfil() {
  const entrada = await getEntry('perfil', 'perfil');
  if (!entrada) throw new Error('Falta src/contenido/perfil.yaml');
  return entrada.data;
}

export async function leerTrabajo() {
  const entrada = await getEntry('trabajo', 'trabajo');
  if (!entrada) throw new Error('Falta src/contenido/trabajo.yaml');
  return entrada.data;
}

export async function leerProyectos() {
  const proyectos = (await getCollection('proyectos')).sort((a, b) => a.data.orden - b.data.orden);
  if (proyectos.length === 0) throw new Error('No hay ningún proyecto en src/contenido/proyectos');
  const ordenes = proyectos.map(({ data }) => data.orden);
  if (new Set(ordenes).size < ordenes.length)
    throw new Error('Hay dos proyectos con el mismo «orden»');
  return proyectos.map(({ id, data }) => ({ id, ...data }));
}

/** Del empleo más reciente al más antiguo. */
export async function leerTrayectoria() {
  const empleos = await getCollection('trayectoria');
  if (empleos.length === 0) throw new Error('No hay ningún empleo en src/contenido/trayectoria');
  return empleos.map(({ data }) => data).sort((a, b) => b.desde.localeCompare(a.desde));
}

/** «Abril de 2023 – hoy» o «April 2023 – present». */
export function periodo(idioma: Idioma, desde: string, hasta?: string): string {
  const formato = new Intl.DateTimeFormat(idioma, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const mes = (valor: string) => formato.format(new Date(`${valor}-01T00:00:00Z`));
  const actual = { es: 'hoy', en: 'present' }[idioma];
  const completo = `${mes(desde)} – ${hasta ? mes(hasta) : actual}`;
  return completo.charAt(0).toLocaleUpperCase(idioma) + completo.slice(1);
}

/** «Ruby y React» o «Ruby and React». */
export const enumerar = (idioma: Idioma, elementos: string[]) =>
  new Intl.ListFormat(idioma, { type: 'conjunction' }).format(elementos);
