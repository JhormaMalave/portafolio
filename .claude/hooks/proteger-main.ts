// PreToolUse: impide que la IA haga push directo a `main`.
// Es un primer aviso, no una barrera: un comando ofuscado puede evitarlo.
// Quien protege de verdad es la regla de GitHub (decisión 0004).
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { json } from 'node:stream/consumers';

const PROTEGIDA = 'main';

/** Divide un comando de shell en órdenes simples y cada orden en palabras. */
export function dividir(comando: string): string[][] {
  const ordenes: string[][] = [];
  let orden: string[] = [];
  let palabra: string | null = null;
  let comilla = '';

  const cerrarPalabra = () => {
    if (palabra !== null) orden.push(palabra);
    palabra = null;
  };
  const cerrarOrden = () => {
    cerrarPalabra();
    if (orden.length > 0) ordenes.push(orden);
    orden = [];
  };

  for (let i = 0; i < comando.length; i++) {
    const c = comando.charAt(i);
    if (comilla) {
      if (c === comilla) comilla = '';
      else if (c === '\\' && comilla === '"') palabra = (palabra ?? '') + comando.charAt(++i);
      else palabra = (palabra ?? '') + c;
    } else if (c === "'" || c === '"') {
      comilla = c;
      palabra ??= '';
    } else if (c === '\\') {
      i++;
      if (comando.charAt(i) !== '\n') palabra = (palabra ?? '') + comando.charAt(i);
    } else if (/[;&|\n(){}`]/.test(c)) {
      cerrarOrden();
    } else if (/\s/.test(c)) {
      cerrarPalabra();
    } else {
      palabra = (palabra ?? '') + c;
    }
  }
  cerrarOrden();
  return ordenes;
}

const CON_VALOR = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path']);
const PUSH_CON_VALOR = new Set(['-o', '--push-option', '--receive-pack', '--exec']);

function analizarPush(args: string[], ramaActual: () => string): boolean {
  const posicionales: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? '';
    if (arg === '--all' || arg === '--branches' || arg === '--mirror') return true;
    if (PUSH_CON_VALOR.has(arg)) i++;
    else if (!arg.startsWith('-') && !/^\d*[<>]/.test(arg)) posicionales.push(arg);
  }
  const referencias = posicionales.slice(1);
  if (referencias.length === 0) return ramaActual() === PROTEGIDA;
  return referencias.some((referencia) => {
    const limpia = referencia.replace(/^\+/, '');
    const destino = limpia.includes(':') ? limpia.slice(limpia.lastIndexOf(':') + 1) : limpia;
    if (destino === 'HEAD' || destino === '@') return ramaActual() === PROTEGIDA;
    return destino.replace(/^refs\/heads\//, '') === PROTEGIDA;
  });
}

/** Indica si el comando intenta actualizar `main` en el remoto. */
export function subeAMain(
  comando: string,
  carpeta: string,
  ramaEn: (carpeta: string) => string,
): boolean {
  let actual = carpeta;
  let ramaCambiada: string | null = null;

  for (const orden of dividir(comando)) {
    let i = 0;
    while (
      /^\w+=/.test(orden[i] ?? '') ||
      ['env', 'command', 'exec', 'sudo', 'time'].includes(orden[i] ?? '')
    )
      i++;
    const programa = (orden[i] ?? '').split('/').pop() ?? '';
    const resto = orden.slice(i + 1);

    if (programa === 'cd') {
      const destino = (resto[0] ?? '~').replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, homedir());
      actual = resolve(actual, destino);
    } else if (['bash', 'sh', 'zsh', 'eval'].includes(programa)) {
      const interno =
        programa === 'eval'
          ? resto.join(' ')
          : resto[resto.findIndex((a) => /^-\w*c$/.test(a)) + 1];
      if (interno && subeAMain(interno, actual, ramaEn)) return true;
    } else if (programa === 'git') {
      let donde = actual;
      let j = 0;
      while ((resto[j] ?? '').startsWith('-')) {
        const opcion = resto[j] ?? '';
        if (opcion === '-C') donde = resolve(donde, resto[j + 1] ?? '.');
        j += CON_VALOR.has(opcion) ? 2 : 1;
      }
      const subcomando = resto[j];
      const args = resto.slice(j + 1);
      if (subcomando === 'switch' || subcomando === 'checkout') {
        ramaCambiada = args.filter((a) => !a.startsWith('-'))[0] ?? ramaCambiada;
      } else if (subcomando === 'push') {
        const rama = ramaCambiada;
        if (analizarPush(args, () => rama ?? ramaEn(donde))) return true;
      }
    }
  }
  return false;
}

function ramaDeGit(carpeta: string): string {
  try {
    return execFileSync('git', ['-C', carpeta, 'branch', '--show-current'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

if (import.meta.main) {
  const entrada = (await json(process.stdin)) as {
    cwd?: string;
    tool_input?: { command?: string };
  };
  if (subeAMain(entrada.tool_input?.command ?? '', entrada.cwd ?? process.cwd(), ramaDeGit)) {
    console.error(
      'Bloqueado: los cambios llegan a main solo por PR. Sube tu rama y abre un PR (docs/decisiones/0004).',
    );
    process.exitCode = 2; // El código 2 cancela la acción y muestra el mensaje a Claude.
  }
}
