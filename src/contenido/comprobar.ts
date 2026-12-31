// Lo que el esquema no puede ver, porque mira cada archivo por separado. Si algo falla, no se compila.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Idioma } from '../i18n/idiomas.ts';

const CONOCIDOS = /^((perfil|trabajo)\.yaml|(proyectos|trayectoria)\/[^/]+\.yaml|[^/]+\.ts)$/;

/** Astro ignora sin avisar lo que no encaja en su patrón, por ejemplo un `.yml`. */
export function comprobarArchivos(carpeta: string): void {
  const desconocidos = readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile() && !entrada.name.startsWith('.'))
    .map((entrada) =>
      join(entrada.parentPath, entrada.name)
        .slice(carpeta.length + 1)
        .replaceAll('\\', '/'),
    )
    .filter((ruta) => !CONOCIDOS.test(ruta));
  if (desconocidos.length > 0) {
    throw new Error(
      `Astro ignoraría estos archivos de contenido: ${desconocidos.join(', ')}. Usa .yaml y sin subcarpetas`,
    );
  }
}

export function comprobarOrden(proyectos: { orden: number }[]): void {
  if (proyectos.length === 0) throw new Error('No hay ningún proyecto');
  if (new Set(proyectos.map(({ orden }) => orden)).size < proyectos.length) {
    throw new Error('Hay dos proyectos con el mismo «orden»');
  }
}

interface Empleo {
  empresa: string;
  desde: string;
  hasta?: string | undefined;
}

export function comprobarEmpleos(empleos: Empleo[], hoy = new Date()): void {
  if (empleos.length === 0) throw new Error('No hay ningún empleo');
  const actuales = empleos.filter(({ hasta }) => !hasta).map(({ empresa }) => empresa);
  if (actuales.length > 1)
    throw new Error(`Hay más de un empleo sin fecha de fin: ${actuales.join(', ')}`);
  const mesActual = hoy.toISOString().slice(0, 7);
  const futuro = empleos.find(({ desde, hasta }) => (hasta ?? desde) > mesActual);
  if (futuro) throw new Error(`«${futuro.empresa}» tiene una fecha futura`);
}

export function comprobarCv(carpetaPublica: string, cv?: string): void {
  if (cv && !existsSync(join(carpetaPublica, cv))) throw new Error(`El CV no existe: public${cv}`);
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
