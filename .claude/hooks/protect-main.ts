// PreToolUse: impide que la IA haga push directo a `main`.
// Si no puede saber a qué rama va el push, también lo bloquea y pide escribirla.
// Es un primer aviso, no una barrera: un comando ofuscado puede evitarlo.
// Quien protege de verdad es la regla de GitHub (decisión 0004).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { json } from 'node:stream/consumers';
import { read } from './shell.ts';

const PROTECTED = 'main';

/** `main`: el push actualiza main. `uncertain`: no se puede saber. `null`: se permite. */
export type Result = 'main' | 'uncertain' | null;
/** Devuelve la rama de una carpeta, o `null` si no se puede leer. */
export type ReadBranch = (folder: string) => string | null;

const PREFIXES = new Set(
  '! { if then elif else while until do env command builtin exec sudo time nohup nice stdbuf timeout noglob'.split(
    ' ',
  ),
);
const GIT_WITH_VALUE = new Set([
  '-C',
  '-c',
  '--git-dir',
  '--work-tree',
  '--namespace',
  '--exec-path',
]);
const PUSH_WITH_VALUE = new Set(['-o', '--push-option', '--receive-pack', '--exec']);

const isVariable = (text: string) => /[$`]/.test(text);
const positionals = (args: string[]) => args.filter((arg) => !arg.startsWith('-'));

/** Quita variables de entorno y envoltorios como `timeout 60` delante del programa. */
function stripPrefixes(command: string[]): string[] {
  let i = 0;
  let afterPrefix = false;
  for (; i < command.length; i++) {
    const word = command[i] ?? '';
    if (PREFIXES.has(word)) afterPrefix = true;
    else if (/^\w+=/.test(word)) continue;
    else if (!(afterPrefix && /^(-.*|\d+(\.\d+)?[smhd]?)$/.test(word))) break;
  }
  return command.slice(i);
}

function analyzePush(args: string[], currentBranch: () => string | null): Result {
  const words: string[] = [];
  let tagsOnly = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? '';
    if (['--all', '--branches', '--mirror'].includes(arg)) return 'main';
    if (arg === '--tags') tagsOnly = true;
    if (PUSH_WITH_VALUE.has(arg)) i++;
    else if (!arg.startsWith('-')) words.push(arg);
  }

  const byBranch = (): Result => {
    const branch = currentBranch();
    if (branch === null) return 'uncertain';
    return branch === PROTECTED ? 'main' : null;
  };
  const references = words.slice(1);
  if (references.length === 0) return tagsOnly ? null : byBranch();

  const results = references.map((reference): Result => {
    const clean = reference.replace(/^\+/, '');
    const target = clean.slice(clean.lastIndexOf(':') + 1).replace(/^refs\/heads\//, '');
    if (target === 'HEAD' || target === '@') return byBranch();
    if (target === PROTECTED || target.includes('*')) return 'main';
    return target === '' || isVariable(target) ? 'uncertain' : null;
  });
  return results.find((r) => r === 'main') ?? results.find((r) => r === 'uncertain') ?? null;
}

/** Rama tras un `switch` o `checkout`; `undefined` si el comando no cambia de rama. */
function branchAfter(
  subcommand: string,
  args: string[],
  folder: string | null,
): string | null | undefined {
  const next = args.findIndex((arg) => /^(-[bBcC]|--(force-)?create|--orphan)$/.test(arg));
  if (next !== -1) return args[next + 1] ?? null;
  const separator = args.indexOf('--');
  if (separator !== -1 && separator < args.length - 1) return undefined; // Recupera archivos.
  const [target, ...more] = positionals(args);
  if (target === undefined) return args.includes('-') ? null : undefined;
  if (subcommand === 'checkout') {
    if (more.length > 0) return undefined; // `git checkout main archivo` recupera un archivo.
    if (target !== PROTECTED && folder && existsSync(resolve(folder, target))) return undefined;
  }
  if (isVariable(target)) return null;
  const tracksRemote = args.some((arg) => arg === '-t' || arg.startsWith('--track'));
  return tracksRemote ? target.slice(target.indexOf('/') + 1) : target;
}

export function analyze(script: string, folder: string | null, readBranch: ReadBranch): Result {
  const { commands, substitutions } = read(script);
  let current = folder;
  let switchedBranch: string | null | undefined;
  let uncertain = false;

  for (const inner of substitutions) {
    const result = analyze(inner, folder, readBranch);
    if (result === 'main') return 'main';
    uncertain ||= result === 'uncertain';
  }

  const move = (from: string | null, toward: string) => {
    const path = toward.replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, homedir());
    if (isVariable(path) || path === '-') return null;
    return resolve(from ?? '/', path);
  };

  for (const command of commands) {
    const [path = '', ...rest] = stripPrefixes(command);
    const program = path.split('/').pop() ?? '';
    let result: Result = null;

    if (program === 'cd') {
      current = move(current, positionals(rest)[0] ?? (rest.includes('-') ? '-' : '~'));
    } else if (program === 'eval') {
      result = analyze(rest.join(' '), current, readBranch);
    } else if (['bash', 'sh', 'zsh'].includes(program)) {
      const option = rest.findIndex((arg) => /^-\w*c$/.test(arg));
      if (option !== -1) result = analyze(rest[option + 1] ?? '', current, readBranch);
    } else if (program === 'git') {
      let where = current;
      let i = 0;
      while ((rest[i] ?? '').startsWith('-')) {
        const option = rest[i] ?? '';
        if (option === '-C') where = move(where, rest[i + 1] ?? '.');
        if (option.startsWith('--git-dir')) where = null;
        i += GIT_WITH_VALUE.has(option) ? 2 : 1;
      }
      const subcommand = rest[i] ?? '';
      const args = rest.slice(i + 1);
      if (subcommand === 'switch' || subcommand === 'checkout') {
        const branch = branchAfter(subcommand, args, where);
        if (branch !== undefined) switchedBranch = branch;
      } else if (subcommand === 'push') {
        result = analyzePush(args, () => {
          if (switchedBranch !== undefined) return switchedBranch;
          return where === null ? null : readBranch(where);
        });
      }
    }
    if (result === 'main') return 'main';
    uncertain ||= result === 'uncertain';
  }
  return uncertain ? 'uncertain' : null;
}

function gitBranch(folder: string): string | null {
  try {
    return execFileSync('git', ['-C', folder, 'branch', '--show-current'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

const MESSAGES = {
  main: 'Bloqueado: los cambios llegan a main solo por PR. Sube tu rama y abre un PR (docs/decisiones/0004).',
  uncertain:
    'Bloqueado: no se puede saber a qué rama va este push. Escribe la rama sin variables, por ejemplo: git push origin fase-N-tema.',
};

if (import.meta.main) {
  const input = (await json(process.stdin)) as {
    cwd?: string;
    tool_input?: { command?: string };
  };
  const result = analyze(input.tool_input?.command ?? '', input.cwd ?? process.cwd(), gitBranch);
  if (result) {
    console.error(MESSAGES[result]);
    process.exitCode = 2; // El código 2 cancela la acción y muestra el mensaje a Claude.
  }
}
