// Lo que las páginas deben mostrar, leído directamente de los archivos de contenido.
import { readdirSync, readFileSync } from 'node:fs';
import type { Idioma } from '../src/i18n/idiomas.ts';

const CARPETA = 'src/contenido';
const leer = (archivo: string) => readFileSync(`${CARPETA}/${archivo}`, 'utf8');
export const unaLinea = (texto: string) => texto.replace(/\s+/g, ' ').trim();

const perfil = leer('perfil.yaml');
/** Ruta del CV, o `undefined` mientras no haya. */
export const CV = /^cv: (\S+)/m.exec(perfil)?.[1];
export const CORREO = /^correo: (\S+)/m.exec(perfil)?.[1] ?? '';

export const EMPRESAS = readdirSync(`${CARPETA}/trayectoria`).map((archivo) => {
  return /^empresa: (.+)/m.exec(leer(`trayectoria/${archivo}`))?.[1] ?? archivo;
});

/** Texto de un campo de un proyecto, sin comillas ni saltos. No es un lector de YAML completo. */
export function campo(proyecto: string, nombre: string, idioma: Idioma): string {
  const bloque =
    new RegExp(`^${nombre}:\\n((?: .*\\n?)+)`, 'm').exec(leer(`proyectos/${proyecto}.yaml`))?.[1] ??
    '';
  const valor =
    new RegExp(`^ {2}${idioma}: ((?:.*\\n?)(?: {4}.*\\n?)*)`, 'm').exec(bloque)?.[1] ?? '';
  return unaLinea(valor.replace(/^>-/, '')).replace(/^'(.*)'$/, '$1');
}

/** Rutas de este repositorio a las que enlaza «Cómo trabajo». */
export const PRUEBAS = [
  ...leer('trabajo.yaml').matchAll(
    /enlace: https:\/\/github\.com\/[^/]+\/[^/]+\/(?:blob|tree)\/main\/(\S+)/g,
  ),
].map(([, ruta = '']) => ruta);
