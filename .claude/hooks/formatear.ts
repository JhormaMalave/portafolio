// PostToolUse: da formato con Prettier al archivo que la IA acaba de escribir.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { json } from 'node:stream/consumers';

/** Devuelve la ruta relativa si el archivo está dentro del proyecto. */
export function rutaEnProyecto(proyecto: string, archivo: string): string | null {
  const ruta = relative(proyecto, resolve(proyecto, archivo));
  return ruta === '' || ruta.startsWith('..') || isAbsolute(ruta) ? null : ruta;
}

if (import.meta.main) {
  const entrada = (await json(process.stdin)) as { tool_input?: { file_path?: string } };
  // El hook vive en .claude/hooks, así que el proyecto está dos carpetas más arriba.
  const proyecto = resolve(import.meta.dirname, '../..');
  const archivo = rutaEnProyecto(proyecto, entrada.tool_input?.file_path ?? '');
  const prettier = join(proyecto, 'node_modules/prettier/bin/prettier.cjs');

  if (archivo && existsSync(join(proyecto, archivo)) && existsSync(prettier)) {
    try {
      execFileSync(process.execPath, [prettier, '--write', '--ignore-unknown', '--', archivo], {
        cwd: proyecto,
        encoding: 'utf8',
        stdio: ['ignore', 'ignore', 'pipe'],
      });
    } catch (error) {
      const detalle = (error as { stderr?: string }).stderr ?? String(error);
      console.error(`Prettier no pudo dar formato a ${archivo}:\n${detalle}`);
      process.exitCode = 2; // Muestra el error a Claude para que lo corrija.
    }
  }
}
