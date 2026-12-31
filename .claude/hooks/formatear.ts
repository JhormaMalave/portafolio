// PostToolUse: da formato con Prettier al archivo que la IA acaba de escribir.
// Actúa en la carpeta principal y en las copias de trabajo (worktrees) del repositorio.
import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { json } from 'node:stream/consumers';

/** Raíz de la copia que contiene la carpeta y repositorio al que pertenece. */
function repositorio(carpeta: string): { raiz: string; git: string } | null {
  try {
    const [raiz = '', git = ''] = execFileSync(
      'git',
      ['-C', carpeta, 'rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).split('\n');
    return { raiz: realpathSync(raiz), git: realpathSync(git) };
  } catch {
    return null;
  }
}

function formatear(ruta: string): void {
  if (!existsSync(ruta)) return;
  const archivo = realpathSync(ruta);
  const propio = repositorio(import.meta.dirname);
  const destino = repositorio(dirname(archivo));
  if (!propio || destino?.git !== propio.git) return;

  // Una copia de trabajo puede no tener dependencias instaladas: usa entonces las de este hook.
  const prettier = [destino.raiz, propio.raiz]
    .map((raiz) => join(raiz, 'node_modules/prettier/bin/prettier.cjs'))
    .find((candidato) => existsSync(candidato));
  if (!prettier) return;

  const nombre = relative(destino.raiz, archivo);
  try {
    execFileSync(process.execPath, [prettier, '--write', '--ignore-unknown', '--', nombre], {
      cwd: destino.raiz,
      encoding: 'utf8',
      stdio: ['ignore', 'ignore', 'pipe'],
    });
  } catch (error) {
    const detalle = (error as { stderr?: string }).stderr ?? String(error);
    console.error(`Prettier no pudo dar formato a ${nombre}:\n${detalle}`);
    process.exitCode = 2; // Muestra el error a Claude para que lo corrija.
  }
}

if (import.meta.main) {
  const entrada = (await json(process.stdin)) as { tool_input?: { file_path?: string } };
  formatear(entrada.tool_input?.file_path ?? '');
}
