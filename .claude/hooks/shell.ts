// Lectura básica de comandos de shell. No es un intérprete: solo separa las órdenes
// y sus palabras, sin confundir comentarios, textos citados ni heredocs con órdenes.

export interface Lectura {
  /** Órdenes simples, cada una dividida en palabras. */
  ordenes: string[][];
  /** Contenido de `$(…)` y de las comillas invertidas, que también se ejecuta. */
  internos: string[];
}

interface Heredoc {
  fin: string;
  conTabuladores: boolean;
}

const HEREDOC = /<<(-?)[ \t]*(?:'([^']+)'|"([^"]+)"|\\?([\w.-]+))/y;

function leerHeredoc(texto: string, i: number): { heredoc: Heredoc; siguiente: number } | null {
  HEREDOC.lastIndex = i;
  const partes = HEREDOC.exec(texto);
  if (!partes) return null;
  const fin = partes[2] ?? partes[3] ?? partes[4] ?? '';
  return { heredoc: { fin, conTabuladores: partes[1] === '-' }, siguiente: HEREDOC.lastIndex };
}

/** Recibe la posición de un salto de línea y devuelve la del último carácter de los heredocs. */
function saltarHeredocs(texto: string, i: number, pendientes: Heredoc[]): number {
  let inicio = i + 1;
  for (const { fin, conTabuladores } of pendientes.splice(0)) {
    while (inicio < texto.length) {
      const salto = texto.indexOf('\n', inicio);
      const final = salto === -1 ? texto.length : salto;
      const linea = texto.slice(inicio, final);
      inicio = final + 1;
      if ((conTabuladores ? linea.replace(/^\t+/, '') : linea) === fin) break;
    }
  }
  return inicio - 1;
}

function finDeComillas(texto: string, i: number): number {
  for (let j = i; j < texto.length; j++) {
    const c = texto.charAt(j);
    if (c === '\\') j++;
    else if (c === '"') return j;
    else if (texto.startsWith('$(', j)) j = finDeSustitucion(texto, j + 2);
  }
  return texto.length;
}

/** Devuelve la posición del paréntesis que cierra `$(`, a partir del carácter siguiente. */
function finDeSustitucion(texto: string, i: number): number {
  const heredocs: Heredoc[] = [];
  let nivel = 1;
  for (let j = i; j < texto.length; j++) {
    const c = texto.charAt(j);
    if (c === '\\') j++;
    else if (c === "'") j = finDeSimples(texto, j + 1);
    else if (c === '"') j = finDeComillas(texto, j + 1);
    else if (c === '\n' && heredocs.length > 0) j = saltarHeredocs(texto, j, heredocs);
    else if (c === '(') nivel++;
    else if (c === ')' && --nivel === 0) return j;
    else if (c === '<') {
      const leido = leerHeredoc(texto, j);
      if (leido) {
        heredocs.push(leido.heredoc);
        j = leido.siguiente - 1;
      }
    }
  }
  return texto.length;
}

function finDeSimples(texto: string, i: number): number {
  const fin = texto.indexOf("'", i);
  return fin === -1 ? texto.length : fin;
}

export function leer(texto: string): Lectura {
  const ordenes: string[][] = [];
  const internos: string[] = [];
  const heredocs: Heredoc[] = [];
  let orden: string[] = [];
  let palabra: string | null = null;
  let esDestino = false; // La palabra siguiente es el destino de una redirección.

  const agregar = (parte: string) => {
    palabra = (palabra ?? '') + parte;
  };
  const cerrarPalabra = () => {
    if (palabra === null) return;
    if (!esDestino) orden.push(palabra);
    esDestino = false;
    palabra = null;
  };
  const cerrarOrden = () => {
    cerrarPalabra();
    esDestino = false;
    if (orden.length > 0) ordenes.push(orden);
    orden = [];
  };
  /** Añade a la palabra una sustitución completa y guarda su contenido aparte. */
  const sustituir = (inicio: number, contenido: number, fin: number) => {
    internos.push(texto.slice(contenido, fin));
    agregar(texto.slice(inicio, fin + 1));
    return fin;
  };

  for (let i = 0; i < texto.length; i++) {
    const c = texto.charAt(i);
    if (c === '\\') {
      i++;
      if (texto.charAt(i) !== '\n') agregar(texto.charAt(i));
    } else if (c === "'") {
      const fin = finDeSimples(texto, i + 1);
      agregar(texto.slice(i + 1, fin));
      i = fin;
    } else if (c === '"') {
      const fin = finDeComillas(texto, i + 1);
      agregar('');
      for (let j = i + 1; j < fin; j++) {
        if (texto.charAt(j) === '\\') agregar(texto.charAt(++j));
        else if (texto.startsWith('$(', j)) j = sustituir(j, j + 2, finDeSustitucion(texto, j + 2));
        else agregar(texto.charAt(j));
      }
      i = fin;
    } else if (texto.startsWith('$(', i)) {
      i = sustituir(i, i + 2, finDeSustitucion(texto, i + 2));
    } else if (c === '`') {
      const fin = texto.indexOf('`', i + 1);
      i = sustituir(i, i + 1, fin === -1 ? texto.length : fin);
    } else if (c === '#' && palabra === null) {
      const salto = texto.indexOf('\n', i);
      i = (salto === -1 ? texto.length : salto) - 1;
    } else if (c === '\n') {
      cerrarOrden();
      if (heredocs.length > 0) i = saltarHeredocs(texto, i, heredocs);
    } else if (c === '<' || c === '>' || texto.startsWith('&>', i)) {
      const leido = c === '<' ? leerHeredoc(texto, i) : null;
      if (/^\d+$/.test(palabra ?? '')) palabra = null; // El `2` de `2>` no es un argumento.
      cerrarPalabra();
      if (leido) {
        heredocs.push(leido.heredoc);
        i = leido.siguiente - 1;
      } else {
        while (/[<>&|]/.test(texto.charAt(i + 1))) i++;
        esDestino = true;
      }
    } else if (/[;&|()]/.test(c)) {
      cerrarOrden();
    } else if (/\s/.test(c)) {
      cerrarPalabra();
    } else {
      agregar(c);
    }
  }
  cerrarOrden();
  return { ordenes, internos };
}
