// PreToolUse: impide que la IA haga push directo a `main`.
// Si no puede saber a qué rama va el push, también lo bloquea y pide escribirla.
// Es un primer aviso, no una barrera: un comando ofuscado puede evitarlo.
// Quien protege de verdad es la regla de GitHub (decisión 0004).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { json } from 'node:stream/consumers';
import { leer } from './shell.ts';

const PROTEGIDA = 'main';

/** `main`: el push actualiza main. `duda`: no se puede saber. `null`: se permite. */
export type Resultado = 'main' | 'duda' | null;
/** Devuelve la rama de una carpeta, o `null` si no se puede leer. */
export type LeerRama = (carpeta: string) => string | null;

const PREFIJOS = new Set(
  '! { if then elif else while until do env command builtin exec sudo time nohup nice stdbuf timeout noglob'.split(
    ' ',
  ),
);
const GIT_CON_VALOR = new Set([
  '-C',
  '-c',
  '--git-dir',
  '--work-tree',
  '--namespace',
  '--exec-path',
]);
const PUSH_CON_VALOR = new Set(['-o', '--push-option', '--receive-pack', '--exec']);

const esVariable = (texto: string) => /[$`]/.test(texto);
const posicionales = (args: string[]) => args.filter((arg) => !arg.startsWith('-'));

/** Quita variables de entorno y envoltorios como `timeout 60` delante del programa. */
function quitarPrefijos(orden: string[]): string[] {
  let i = 0;
  let trasPrefijo = false;
  for (; i < orden.length; i++) {
    const palabra = orden[i] ?? '';
    if (PREFIJOS.has(palabra)) trasPrefijo = true;
    else if (/^\w+=/.test(palabra)) continue;
    else if (!(trasPrefijo && /^(-.*|\d+(\.\d+)?[smhd]?)$/.test(palabra))) break;
  }
  return orden.slice(i);
}

function analizarPush(args: string[], ramaActual: () => string | null): Resultado {
  const palabras: string[] = [];
  let soloEtiquetas = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? '';
    if (['--all', '--branches', '--mirror'].includes(arg)) return 'main';
    if (arg === '--tags') soloEtiquetas = true;
    if (PUSH_CON_VALOR.has(arg)) i++;
    else if (!arg.startsWith('-')) palabras.push(arg);
  }

  const segunRama = (): Resultado => {
    const rama = ramaActual();
    if (rama === null) return 'duda';
    return rama === PROTEGIDA ? 'main' : null;
  };
  const referencias = palabras.slice(1);
  if (referencias.length === 0) return soloEtiquetas ? null : segunRama();

  const resultados = referencias.map((referencia): Resultado => {
    const limpia = referencia.replace(/^\+/, '');
    const destino = limpia.slice(limpia.lastIndexOf(':') + 1).replace(/^refs\/heads\//, '');
    if (destino === 'HEAD' || destino === '@') return segunRama();
    if (destino === PROTEGIDA || destino.includes('*')) return 'main';
    return destino === '' || esVariable(destino) ? 'duda' : null;
  });
  return resultados.find((r) => r === 'main') ?? resultados.find((r) => r === 'duda') ?? null;
}

/** Rama tras un `switch` o `checkout`; `undefined` si el comando no cambia de rama. */
function ramaTras(
  subcomando: string,
  args: string[],
  carpeta: string | null,
): string | null | undefined {
  const nueva = args.findIndex((arg) => /^(-[bBcC]|--(force-)?create|--orphan)$/.test(arg));
  if (nueva !== -1) return args[nueva + 1] ?? null;
  const separador = args.indexOf('--');
  if (separador !== -1 && separador < args.length - 1) return undefined; // Recupera archivos.
  const [destino, ...mas] = posicionales(args);
  if (destino === undefined) return args.includes('-') ? null : undefined;
  if (subcomando === 'checkout') {
    if (mas.length > 0) return undefined; // `git checkout main archivo` recupera un archivo.
    if (destino !== PROTEGIDA && carpeta && existsSync(resolve(carpeta, destino))) return undefined;
  }
  if (esVariable(destino)) return null;
  const sigueRemota = args.some((arg) => arg === '-t' || arg.startsWith('--track'));
  return sigueRemota ? destino.slice(destino.indexOf('/') + 1) : destino;
}

export function analizar(comando: string, carpeta: string | null, leerRama: LeerRama): Resultado {
  const { ordenes, internos } = leer(comando);
  let actual = carpeta;
  let ramaCambiada: string | null | undefined;
  let duda = false;

  for (const interno of internos) {
    const resultado = analizar(interno, carpeta, leerRama);
    if (resultado === 'main') return 'main';
    duda ||= resultado === 'duda';
  }

  const mover = (desde: string | null, hacia: string) => {
    const ruta = hacia.replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, homedir());
    if (esVariable(ruta) || ruta === '-') return null;
    return resolve(desde ?? '/', ruta);
  };

  for (const orden of ordenes) {
    const [ruta = '', ...resto] = quitarPrefijos(orden);
    const programa = ruta.split('/').pop() ?? '';
    let resultado: Resultado = null;

    if (programa === 'cd') {
      actual = mover(actual, posicionales(resto)[0] ?? (resto.includes('-') ? '-' : '~'));
    } else if (programa === 'eval') {
      resultado = analizar(resto.join(' '), actual, leerRama);
    } else if (['bash', 'sh', 'zsh'].includes(programa)) {
      const opcion = resto.findIndex((arg) => /^-\w*c$/.test(arg));
      if (opcion !== -1) resultado = analizar(resto[opcion + 1] ?? '', actual, leerRama);
    } else if (programa === 'git') {
      let donde = actual;
      let i = 0;
      while ((resto[i] ?? '').startsWith('-')) {
        const opcion = resto[i] ?? '';
        if (opcion === '-C') donde = mover(donde, resto[i + 1] ?? '.');
        if (opcion.startsWith('--git-dir')) donde = null;
        i += GIT_CON_VALOR.has(opcion) ? 2 : 1;
      }
      const subcomando = resto[i] ?? '';
      const args = resto.slice(i + 1);
      if (subcomando === 'switch' || subcomando === 'checkout') {
        const rama = ramaTras(subcomando, args, donde);
        if (rama !== undefined) ramaCambiada = rama;
      } else if (subcomando === 'push') {
        resultado = analizarPush(args, () => {
          if (ramaCambiada !== undefined) return ramaCambiada;
          return donde === null ? null : leerRama(donde);
        });
      }
    }
    if (resultado === 'main') return 'main';
    duda ||= resultado === 'duda';
  }
  return duda ? 'duda' : null;
}

function ramaDeGit(carpeta: string): string | null {
  try {
    return execFileSync('git', ['-C', carpeta, 'branch', '--show-current'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

const MENSAJES = {
  main: 'Bloqueado: los cambios llegan a main solo por PR. Sube tu rama y abre un PR (docs/decisiones/0004).',
  duda: 'Bloqueado: no se puede saber a qué rama va este push. Escribe la rama sin variables, por ejemplo: git push origin fase-N-tema.',
};

if (import.meta.main) {
  const entrada = (await json(process.stdin)) as {
    cwd?: string;
    tool_input?: { command?: string };
  };
  const resultado = analizar(
    entrada.tool_input?.command ?? '',
    entrada.cwd ?? process.cwd(),
    ramaDeGit,
  );
  if (resultado) {
    console.error(MENSAJES[resultado]);
    process.exitCode = 2; // El código 2 cancela la acción y muestra el mensaje a Claude.
  }
}
