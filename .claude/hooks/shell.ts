// Lectura básica de comandos de shell. No es un intérprete: solo separa las órdenes
// y sus palabras, sin confundir comentarios, textos citados ni heredocs con órdenes.

export interface Reading {
  /** Órdenes simples, cada una dividida en palabras. */
  commands: string[][];
  /** Contenido de `$(…)` y de las comillas invertidas, que también se ejecuta. */
  substitutions: string[];
}

interface Heredoc {
  end: string;
  withTabs: boolean;
}

const HEREDOC = /<<(-?)[ \t]*(?:'([^']+)'|"([^"]+)"|\\?([\w.-]+))/y;

function readHeredoc(text: string, i: number): { heredoc: Heredoc; following: number } | null {
  HEREDOC.lastIndex = i;
  const parts = HEREDOC.exec(text);
  if (!parts) return null;
  const end = parts[2] ?? parts[3] ?? parts[4] ?? '';
  return { heredoc: { end, withTabs: parts[1] === '-' }, following: HEREDOC.lastIndex };
}

/** Recibe la posición de un salto de línea y devuelve la del último carácter de los heredocs. */
function skipHeredocs(text: string, i: number, pending: Heredoc[]): number {
  let start = i + 1;
  for (const { end, withTabs } of pending.splice(0)) {
    while (start < text.length) {
      const newline = text.indexOf('\n', start);
      const final = newline === -1 ? text.length : newline;
      const line = text.slice(start, final);
      start = final + 1;
      if ((withTabs ? line.replace(/^\t+/, '') : line) === end) break;
    }
  }
  return start - 1;
}

function endOfDoubleQuotes(text: string, i: number): number {
  for (let j = i; j < text.length; j++) {
    const c = text.charAt(j);
    if (c === '\\') j++;
    else if (c === '"') return j;
    else if (text.startsWith('$(', j)) j = endOfSubstitution(text, j + 2);
  }
  return text.length;
}

/** Devuelve la posición del paréntesis que cierra `$(`, a partir del carácter siguiente. */
function endOfSubstitution(text: string, i: number): number {
  const heredocs: Heredoc[] = [];
  let level = 1;
  for (let j = i; j < text.length; j++) {
    const c = text.charAt(j);
    if (c === '\\') j++;
    else if (c === "'") j = endOfSingleQuotes(text, j + 1);
    else if (c === '"') j = endOfDoubleQuotes(text, j + 1);
    else if (c === '\n' && heredocs.length > 0) j = skipHeredocs(text, j, heredocs);
    else if (c === '(') level++;
    else if (c === ')' && --level === 0) return j;
    else if (c === '<') {
      const parsed = readHeredoc(text, j);
      if (parsed) {
        heredocs.push(parsed.heredoc);
        j = parsed.following - 1;
      }
    }
  }
  return text.length;
}

function endOfSingleQuotes(text: string, i: number): number {
  const end = text.indexOf("'", i);
  return end === -1 ? text.length : end;
}

export function read(text: string): Reading {
  const commands: string[][] = [];
  const substitutions: string[] = [];
  const heredocs: Heredoc[] = [];
  let command: string[] = [];
  let word: string | null = null;
  let isTarget = false; // La palabra siguiente es el destino de una redirección.

  const add = (part: string) => {
    word = (word ?? '') + part;
  };
  const closeWord = () => {
    if (word === null) return;
    if (!isTarget) command.push(word);
    isTarget = false;
    word = null;
  };
  const closeCommand = () => {
    closeWord();
    isTarget = false;
    if (command.length > 0) commands.push(command);
    command = [];
  };
  /** Añade a la palabra una sustitución completa y guarda su contenido aparte. */
  const substitute = (start: number, content: number, end: number) => {
    substitutions.push(text.slice(content, end));
    add(text.slice(start, end + 1));
    return end;
  };

  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    if (c === '\\') {
      i++;
      if (text.charAt(i) !== '\n') add(text.charAt(i));
    } else if (c === "'") {
      const end = endOfSingleQuotes(text, i + 1);
      add(text.slice(i + 1, end));
      i = end;
    } else if (c === '"') {
      const end = endOfDoubleQuotes(text, i + 1);
      add('');
      for (let j = i + 1; j < end; j++) {
        if (text.charAt(j) === '\\') add(text.charAt(++j));
        else if (text.startsWith('$(', j)) j = substitute(j, j + 2, endOfSubstitution(text, j + 2));
        else add(text.charAt(j));
      }
      i = end;
    } else if (text.startsWith('$(', i)) {
      i = substitute(i, i + 2, endOfSubstitution(text, i + 2));
    } else if (c === '`') {
      const end = text.indexOf('`', i + 1);
      i = substitute(i, i + 1, end === -1 ? text.length : end);
    } else if (c === '#' && word === null) {
      const newline = text.indexOf('\n', i);
      i = (newline === -1 ? text.length : newline) - 1;
    } else if (c === '\n') {
      closeCommand();
      if (heredocs.length > 0) i = skipHeredocs(text, i, heredocs);
    } else if (c === '<' || c === '>' || text.startsWith('&>', i)) {
      const parsed = c === '<' ? readHeredoc(text, i) : null;
      if (/^\d+$/.test(word ?? '')) word = null; // El `2` de `2>` no es un argumento.
      closeWord();
      if (parsed) {
        heredocs.push(parsed.heredoc);
        i = parsed.following - 1;
      } else {
        while (/[<>&|]/.test(text.charAt(i + 1))) i++;
        isTarget = true;
      }
    } else if (/[;&|()]/.test(c)) {
      closeCommand();
    } else if (/\s/.test(c)) {
      closeWord();
    } else {
      add(c);
    }
  }
  closeCommand();
  return { commands, substitutions };
}
