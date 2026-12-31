// PostToolUse: da formato con Prettier al archivo que la IA acaba de escribir.
// Actúa en la carpeta principal y en las copias de trabajo (worktrees) del repositorio.
import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { json } from 'node:stream/consumers';

/** Raíz de la copia que contiene la carpeta y repositorio al que pertenece. */
function repository(folder: string): { root: string; git: string } | null {
  try {
    const [root = '', git = ''] = execFileSync(
      'git',
      ['-C', folder, 'rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).split('\n');
    return { root: realpathSync(root), git: realpathSync(git) };
  } catch {
    return null;
  }
}

function formatFile(path: string): void {
  if (!existsSync(path)) return;
  const file = realpathSync(path);
  const own = repository(import.meta.dirname);
  const target = repository(dirname(file));
  if (!own || target?.git !== own.git) return;

  // Una copia de trabajo puede no tener dependencias instaladas: usa entonces las de este hook.
  const prettier = [target.root, own.root]
    .map((root) => join(root, 'node_modules/prettier/bin/prettier.cjs'))
    .find((candidate) => existsSync(candidate));
  if (!prettier) return;

  const name = relative(target.root, file);
  try {
    execFileSync(process.execPath, [prettier, '--write', '--ignore-unknown', '--', name], {
      cwd: target.root,
      encoding: 'utf8',
      stdio: ['ignore', 'ignore', 'pipe'],
    });
  } catch (error) {
    const detail = (error as { stderr?: string }).stderr ?? String(error);
    console.error(`Prettier no pudo dar formato a ${name}:\n${detail}`);
    process.exitCode = 2; // Muestra el error a Claude para que lo corrija.
  }
}

if (import.meta.main) {
  const input = (await json(process.stdin)) as { tool_input?: { file_path?: string } };
  formatFile(input.tool_input?.file_path ?? '');
}
