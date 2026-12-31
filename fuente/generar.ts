// Convierte `glifos.txt` en una fuente web. Uso: npm run fuente
// Cada píxel mide 100 unidades y la altura total es de 12: se ve nítida en múltiplos de 12 px.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const PIXEL = 100;
const FILAS_ALTAS = 10; // 7 de letra y 3 para tildes en mayúsculas.
const FILAS_BAJAS = 2;
const EM = (FILAS_ALTAS + FILAS_BAJAS) * PIXEL;

/**
 * Píxeles encendidos, como «x,y», con y = 0 en la fila que se apoya en la línea base.
 * Los `fijos` no se engrosan en la negrita: la virgulilla se empastaría.
 */
type Dibujo = { puntos: Set<string>; ancho: number; fijos?: Set<string> };
type Punto = [number, number];

const TILDES: Record<string, string[]> = {
  aguda: ['..#', '.#.'],
  virgulilla: ['.##..#', '#..##.'],
  dieresis: ['#..#'],
};
const COMPUESTOS: [string, string, keyof typeof TILDES][] = [
  ...['Áa', 'Ée', 'Íi', 'Óo', 'Úu'].flatMap(
    ([mayuscula = '', base = '']): [string, string, string][] => [
      [mayuscula, base.toUpperCase(), 'aguda'],
      [mayuscula.toLowerCase(), base === 'i' ? 'ı' : base, 'aguda'],
    ],
  ),
  ['Ñ', 'N', 'virgulilla'],
  ['ñ', 'n', 'virgulilla'],
  ['Ü', 'U', 'dieresis'],
  ['ü', 'u', 'dieresis'],
];

export function leerGlifos(texto: string): Map<string, Dibujo> {
  const glifos = new Map<string, Dibujo>();
  for (const linea of texto.split('\n')) {
    const [caracter = '', dibujo = ''] = [linea.slice(0, 1), linea.slice(2)];
    if (!/^[#.]/.test(dibujo) || /[^#.x\d/]/.test(dibujo)) continue; // Comentario o línea vacía.
    const filas = dibujo.split('/').flatMap((fila) => {
      const [patron = '', veces = '1'] = fila.split('x');
      return Array<string>(Number(veces)).fill(patron);
    });
    const ancho = filas[0]?.length ?? 0;
    if (filas.some((fila) => fila.length !== ancho))
      throw new Error(`Filas desiguales en «${caracter}»`);
    const puntos = new Set<string>();
    filas.forEach((fila, i) => {
      [...fila].forEach((pixel, x) => {
        if (pixel === '#') puntos.add(`${x},${6 - i}`);
      });
    });
    glifos.set(caracter, { puntos, ancho });
  }
  for (const [caracter, base, tilde] of COMPUESTOS) {
    const letra = glifos.get(base);
    const filas = TILDES[tilde] ?? [];
    if (!letra) throw new Error(`Falta «${base}»`);
    const puntos = new Set(letra.puntos);
    const fijos = new Set<string>();
    const altura = base === base.toUpperCase() ? 7 : 5;
    const inicio = Math.floor((letra.ancho - (filas[0]?.length ?? 0)) / 2);
    filas.forEach((fila, i) => {
      [...fila].forEach((pixel, x) => {
        if (pixel === '#')
          (tilde === 'virgulilla' ? fijos : puntos).add(
            `${x + inicio},${altura + filas.length - i}`,
          );
      });
    });
    glifos.set(caracter, { puntos, ancho: letra.ancho, fijos });
  }
  glifos.set(' ', { puntos: new Set(), ancho: 3 });
  return glifos;
}

/** La negrita repite cada píxel a su derecha: los trazos verticales pasan a medir dos. */
function engrosar({ puntos, ancho, fijos }: Dibujo): Dibujo {
  const gruesos = new Set(puntos);
  for (const punto of puntos) {
    const [x = 0, y = 0] = punto.split(',').map(Number);
    gruesos.add(`${x + 1},${y}`);
  }
  return { puntos: gruesos, ancho: ancho + 1, ...(fijos && { fijos }) };
}

/** Recorre el borde de los píxeles para obtener contornos sin costuras entre ellos. */
function contornos(puntos: Set<string>): Punto[][] {
  const lados = new Map<string, Punto[]>();
  const agregar = (desde: Punto, hasta: Punto) => {
    const clave = desde.join();
    lados.set(clave, [...(lados.get(clave) ?? []), hasta]);
  };
  for (const punto of puntos) {
    const [x = 0, y = 0] = punto.split(',').map(Number);
    if (!puntos.has(`${x - 1},${y}`)) agregar([x, y], [x, y + 1]);
    if (!puntos.has(`${x},${y + 1}`)) agregar([x, y + 1], [x + 1, y + 1]);
    if (!puntos.has(`${x + 1},${y}`)) agregar([x + 1, y + 1], [x + 1, y]);
    if (!puntos.has(`${x},${y - 1}`)) agregar([x + 1, y], [x, y]);
  }
  const resultado: Punto[][] = [];
  for (;;) {
    const inicio = [...lados].find(([, destinos]) => destinos.length > 0)?.[0];
    if (inicio === undefined) return resultado;
    const camino: Punto[] = [];
    let actual = inicio;
    let direccion: Punto = [0, 0];
    do {
      const destinos = lados.get(actual) ?? [];
      const [x = 0, y = 0] = actual.split(',').map(Number);
      // Si dos píxeles solo se tocan en la esquina, gira a la derecha para no unirlos.
      const [dx, dy] = direccion;
      const derecha = destinos.findIndex(([a, b]) => a - x === dy && b - y === -dx);
      const [siguiente] = destinos.splice(Math.max(derecha, 0), 1);
      if (!siguiente) throw new Error('Contorno abierto');
      const nueva: Punto = [siguiente[0] - x, siguiente[1] - y];
      if (nueva.join() !== direccion.join()) camino.push([x, y]);
      direccion = nueva;
      actual = siguiente.join();
    } while (actual !== inicio);
    resultado.push(camino);
  }
}

const u16 = (...v: number[]) => {
  const b = Buffer.alloc(v.length * 2);
  v.forEach((n, i) => b.writeUInt16BE(n & 0xffff, i * 2));
  return b;
};
const u32 = (...v: number[]) => {
  const b = Buffer.alloc(v.length * 4);
  v.forEach((n, i) => b.writeUInt32BE(n >>> 0, i * 4));
  return b;
};
const alinear = (b: Buffer) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const suma = (b: Buffer) => {
  let total = 0;
  const datos = alinear(b);
  for (let i = 0; i < datos.length; i += 4) total = (total + datos.readUInt32BE(i)) >>> 0;
  return total;
};

function glifoTrueType(dibujo: Dibujo): {
  datos: Buffer;
  caja: number[];
  puntos: number;
  trazos: number;
} {
  const trazos = contornos(new Set([...dibujo.puntos, ...(dibujo.fijos ?? [])])).map((c) =>
    c.map(([x, y]): Punto => [x * PIXEL, y * PIXEL]),
  );
  const puntos = trazos.flat();
  if (puntos.length === 0)
    return { datos: Buffer.alloc(0), caja: [0, 0, 0, 0], puntos: 0, trazos: 0 };
  const xs = puntos.map(([x]) => x);
  const ys = puntos.map(([, y]) => y);
  const caja = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let fin = -1;
  const finales = trazos.map((t) => (fin += t.length));
  const deltas = (valores: number[]) => valores.map((v, i) => v - (valores[i - 1] ?? 0));
  const datos = Buffer.concat([
    u16(trazos.length, ...caja),
    u16(...finales, 0),
    Buffer.alloc(puntos.length, 1), // Todos los puntos están sobre el contorno.
    u16(...deltas(xs)),
    u16(...deltas(ys)),
  ]);
  return { datos: alinear(datos), caja, puntos: puntos.length, trazos: trazos.length };
}

export function crearFuente(glifos: Map<string, Dibujo>, negrita: boolean): Buffer {
  const vacio: Dibujo = {
    puntos: new Set(['0,0', '1,0', '2,0', '0,1', '2,1', '0,2', '1,2', '2,2']),
    ancho: 3,
  };
  const orden = [...glifos].sort(([a], [b]) => (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0));
  const dibujos = [vacio, ...orden.map(([, d]) => d)].map((d) => (negrita ? engrosar(d) : d));
  const partes = dibujos.map(glifoTrueType);
  const avances = dibujos.map((d) => (d.ancho + 1) * PIXEL);
  const cajas = partes.filter((p) => p.puntos > 0).map((p) => p.caja);
  const limite = (i: number, f: (...n: number[]) => number) => f(...cajas.map((c) => c[i] ?? 0));
  const caja = [limite(0, Math.min), limite(1, Math.min), limite(2, Math.max), limite(3, Math.max)];
  let posicion = 0;
  const loca = [0, ...partes.map((p) => (posicion += p.datos.length))];

  const codigos = orden.map(([c]) => c.codePointAt(0) ?? 0);
  const segmentos = codigos.length + 1;
  const potencia = 2 ** Math.floor(Math.log2(segmentos));
  const cmap4 = u16(
    4,
    16 + segmentos * 8,
    0,
    segmentos * 2,
    potencia * 2,
    Math.log2(potencia),
    (segmentos - potencia) * 2,
    ...codigos,
    0xffff,
    0,
    ...codigos,
    0xffff,
    ...codigos.map((c, i) => i + 1 - c),
    1,
    ...Array<number>(segmentos).fill(0),
  );

  const familia = 'Fosforo';
  const estilo = negrita ? 'Bold' : 'Regular';
  const nombres: [number, string][] = [
    [1, familia],
    [2, estilo],
    [3, `${familia}-${estilo}`],
    [4, `${familia} ${estilo}`],
    [5, 'Version 1.0'],
    [6, `${familia}-${estilo}`],
  ];
  const textos = nombres.map(([, t]) => Buffer.from(t, 'utf16le').swap16());
  let desplazamiento = 0;
  const registros = nombres.map(([id], i) => {
    const largo = textos[i]?.length ?? 0;
    const registro = u16(3, 1, 0x409, id, largo, desplazamiento);
    desplazamiento += largo;
    return registro;
  });

  const alto = FILAS_ALTAS * PIXEL;
  const bajo = FILAS_BAJAS * PIXEL;
  const head = Buffer.concat([
    u32(0x00010000, 0x00010000, 0, 0x5f0f3cf5),
    u16(0x000b, EM),
    Buffer.alloc(16),
    u16(...caja, negrita ? 1 : 0, 8, 2, 1, 0),
  ]);
  const tablas: [string, Buffer][] = [
    [
      'OS/2',
      Buffer.concat([
        u16(
          4,
          Math.round(avances.reduce((a, b) => a + b, 0) / avances.length),
          negrita ? 700 : 400,
          5,
          0,
        ),
        u16(600, 600, 0, 100, 600, 600, 0, 400, 100, 300, 0),
        Buffer.alloc(10),
        u32(3, 0, 0, 0),
        Buffer.from('JMAL'),
        u16(
          negrita ? 0x20 : 0x40,
          codigos[0] ?? 32,
          codigos.at(-1) ?? 32,
          alto,
          -bajo,
          0,
          alto,
          bajo,
        ),
        u32(1, 0),
        u16(500, 700, 0, 32, 1),
      ]),
    ],
    ['cmap', Buffer.concat([u16(0, 1, 3, 1), u32(12), cmap4])],
    ['glyf', Buffer.concat(partes.map((p) => p.datos))],
    ['head', head],
    [
      'hhea',
      Buffer.concat([
        u32(0x00010000),
        u16(
          alto,
          -bajo,
          0,
          Math.max(...avances),
          0,
          0,
          caja[2] ?? 0,
          1,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          dibujos.length,
        ),
      ]),
    ],
    ['hmtx', u16(...avances.flatMap((a, i) => [a, partes[i]?.caja[0] ?? 0]))],
    ['loca', u32(...loca)],
    [
      'maxp',
      Buffer.concat([
        u32(0x00010000),
        u16(
          dibujos.length,
          Math.max(...partes.map((p) => p.puntos)),
          Math.max(...partes.map((p) => p.trazos)),
          0,
          0,
          1,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
        ),
      ]),
    ],
    [
      'name',
      Buffer.concat([u16(0, nombres.length, 6 + nombres.length * 12), ...registros, ...textos]),
    ],
    ['post', Buffer.concat([u32(0x00030000, 0), u16(-100, 100), u32(0, 0, 0, 0, 0)])],
  ];

  // Suma de control de la fuente completa, que se guarda en `head`.
  const n = tablas.length;
  const base = 2 ** Math.floor(Math.log2(n));
  const cabecera = Buffer.concat([
    u32(0x00010000),
    u16(n, base * 16, Math.log2(base), (n - base) * 16),
  ]);
  let lugar = 12 + n * 16;
  const directorio = tablas.map(([nombre, datos]) => {
    const entrada = Buffer.concat([Buffer.from(nombre), u32(suma(datos), lugar, datos.length)]);
    lugar += alinear(datos).length;
    return entrada;
  });
  const total = suma(
    Buffer.concat([cabecera, ...directorio, ...tablas.map(([, d]) => alinear(d))]),
  );
  const sumas = tablas.map(([, d]) => suma(d));
  head.writeUInt32BE((0xb1b0afba - total) >>> 0, 8);

  // Envoltorio WOFF: las mismas tablas, comprimidas.
  let sitio = 44 + n * 20;
  const comprimidas = tablas.map(([, d]) => {
    const z = deflateSync(d, { level: 9 });
    return z.length < d.length ? z : d;
  });
  const entradas = tablas.map(([nombre, d], i) => {
    const z = comprimidas[i] ?? d;
    const entrada = Buffer.concat([
      Buffer.from(nombre),
      u32(sitio, z.length, d.length, sumas[i] ?? 0),
    ]);
    sitio += alinear(z).length;
    return entrada;
  });
  return Buffer.concat([
    Buffer.from('wOFF'),
    u32(0x00010000, sitio),
    u16(n, 0),
    u32(lugar),
    u16(1, 0),
    u32(0, 0, 0, 0, 0),
    ...entradas,
    ...comprimidas.map(alinear),
  ]);
}

export const RUTAS = { regular: 'fosforo.woff', negrita: 'fosforo-negrita.woff' };
export const SALIDA = join(import.meta.dirname, '../src/assets/fuentes');
export const cargar = () =>
  leerGlifos(readFileSync(join(import.meta.dirname, 'glifos.txt'), 'utf8'));

if (import.meta.main) {
  const glifos = cargar();
  for (const [nombre, archivo] of Object.entries(RUTAS)) {
    const fuente = crearFuente(glifos, nombre === 'negrita');
    writeFileSync(join(SALIDA, archivo), fuente);
    console.log(`${archivo}: ${glifos.size} caracteres, ${fuente.length} bytes`);
  }
}
