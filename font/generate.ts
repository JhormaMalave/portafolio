// Convierte `glyphs.txt` en una fuente web. Uso: npm run font
// Cada píxel mide 100 unidades y la altura total es de 12: se ve nítida en múltiplos de 12 px.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const PIXEL = 100;
const ROWS_ABOVE = 10; // 7 de letra y 3 para tildes en mayúsculas.
const ROWS_BELOW = 2;
const EM = (ROWS_ABOVE + ROWS_BELOW) * PIXEL;

/**
 * Píxeles encendidos, como «x,y», con y = 0 en la fila que se apoya en la línea base.
 * Los `fijos` no se engrosan en la negrita: la virgulilla se empastaría.
 */
type Drawing = { points: Set<string>; width: number; fixed?: Set<string> };
type Point = [number, number];

const ACCENTS: Record<string, string[]> = {
  acute: ['..#', '.#.'],
  tilde: ['.##..#', '#..##.'],
  diaeresis: ['#..#'],
};
const COMPOSITES: [string, string, keyof typeof ACCENTS][] = [
  ...['Áa', 'Ée', 'Íi', 'Óo', 'Úu'].flatMap(
    ([upper = '', base = '']): [string, string, string][] => [
      [upper, base.toUpperCase(), 'acute'],
      [upper.toLowerCase(), base === 'i' ? 'ı' : base, 'acute'],
    ],
  ),
  ['Ñ', 'N', 'tilde'],
  ['ñ', 'n', 'tilde'],
  ['Ü', 'U', 'diaeresis'],
  ['ü', 'u', 'diaeresis'],
];

export function readGlyphs(text: string): Map<string, Drawing> {
  const glyphs = new Map<string, Drawing>();
  for (const line of text.split('\n')) {
    const [character = '', drawing = ''] = [line.slice(0, 1), line.slice(2)];
    if (!/^[#.]/.test(drawing) || /[^#.x\d/]/.test(drawing)) continue; // Comentario o línea vacía.
    const rows = drawing.split('/').flatMap((row) => {
      const [pattern = '', times = '1'] = row.split('x');
      return Array<string>(Number(times)).fill(pattern);
    });
    const width = rows[0]?.length ?? 0;
    if (rows.some((row) => row.length !== width))
      throw new Error(`Filas desiguales en «${character}»`);
    const points = new Set<string>();
    rows.forEach((row, i) => {
      [...row].forEach((pixel, x) => {
        if (pixel === '#') points.add(`${x},${6 - i}`);
      });
    });
    glyphs.set(character, { points, width });
  }
  for (const [character, base, accent] of COMPOSITES) {
    const letter = glyphs.get(base);
    const rows = ACCENTS[accent] ?? [];
    if (!letter) throw new Error(`Falta «${base}»`);
    const points = new Set(letter.points);
    const fixed = new Set<string>();
    const height = base === base.toUpperCase() ? 7 : 5;
    const start = Math.floor((letter.width - (rows[0]?.length ?? 0)) / 2);
    rows.forEach((row, i) => {
      [...row].forEach((pixel, x) => {
        if (pixel === '#')
          (accent === 'tilde' ? fixed : points).add(`${x + start},${height + rows.length - i}`);
      });
    });
    glyphs.set(character, { points, width: letter.width, fixed });
  }
  glyphs.set(' ', { points: new Set(), width: 3 });
  return glyphs;
}

/** La negrita repite cada píxel a su derecha: los trazos verticales pasan a medir dos. */
function embolden({ points, width, fixed }: Drawing): Drawing {
  const bold = new Set(points);
  for (const point of points) {
    const [x = 0, y = 0] = point.split(',').map(Number);
    bold.add(`${x + 1},${y}`);
  }
  return { points: bold, width: width + 1, ...(fixed && { fixed }) };
}

/** Recorre el borde de los píxeles para obtener contornos sin costuras entre ellos. */
function contours(points: Set<string>): Point[][] {
  const edges = new Map<string, Point[]>();
  const add = (from: Point, to: Point) => {
    const key = from.join();
    edges.set(key, [...(edges.get(key) ?? []), to]);
  };
  for (const point of points) {
    const [x = 0, y = 0] = point.split(',').map(Number);
    if (!points.has(`${x - 1},${y}`)) add([x, y], [x, y + 1]);
    if (!points.has(`${x},${y + 1}`)) add([x, y + 1], [x + 1, y + 1]);
    if (!points.has(`${x + 1},${y}`)) add([x + 1, y + 1], [x + 1, y]);
    if (!points.has(`${x},${y - 1}`)) add([x + 1, y], [x, y]);
  }
  const result: Point[][] = [];
  for (;;) {
    const start = [...edges].find(([, targets]) => targets.length > 0)?.[0];
    if (start === undefined) return result;
    const path: Point[] = [];
    let current = start;
    let direction: Point = [0, 0];
    do {
      const targets = edges.get(current) ?? [];
      const [x = 0, y = 0] = current.split(',').map(Number);
      // Si dos píxeles solo se tocan en la esquina, gira a la derecha para no unirlos.
      const [dx, dy] = direction;
      const right = targets.findIndex(([a, b]) => a - x === dy && b - y === -dx);
      const [following] = targets.splice(Math.max(right, 0), 1);
      if (!following) throw new Error('Contorno abierto');
      const next: Point = [following[0] - x, following[1] - y];
      if (next.join() !== direction.join()) path.push([x, y]);
      direction = next;
      current = following.join();
    } while (current !== start);
    result.push(path);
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
const align = (b: Buffer) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const checksum = (b: Buffer) => {
  let total = 0;
  const data = align(b);
  for (let i = 0; i < data.length; i += 4) total = (total + data.readUInt32BE(i)) >>> 0;
  return total;
};

function trueTypeGlyph(drawing: Drawing): {
  data: Buffer;
  box: number[];
  points: number;
  strokes: number;
} {
  const strokes = contours(new Set([...drawing.points, ...(drawing.fixed ?? [])])).map((c) =>
    c.map(([x, y]): Point => [x * PIXEL, y * PIXEL]),
  );
  const points = strokes.flat();
  if (points.length === 0)
    return { data: Buffer.alloc(0), box: [0, 0, 0, 0], points: 0, strokes: 0 };
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let end = -1;
  const endPoints = strokes.map((t) => (end += t.length));
  const deltas = (values: number[]) => values.map((v, i) => v - (values[i - 1] ?? 0));
  const data = Buffer.concat([
    u16(strokes.length, ...box),
    u16(...endPoints, 0),
    Buffer.alloc(points.length, 1), // Todos los puntos están sobre el contorno.
    u16(...deltas(xs)),
    u16(...deltas(ys)),
  ]);
  return { data: align(data), box, points: points.length, strokes: strokes.length };
}

export function createFont(glyphs: Map<string, Drawing>, bold: boolean): Buffer {
  const blank: Drawing = {
    points: new Set(['0,0', '1,0', '2,0', '0,1', '2,1', '0,2', '1,2', '2,2']),
    width: 3,
  };
  const ordered = [...glyphs].sort(([a], [b]) => (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0));
  const drawings = [blank, ...ordered.map(([, d]) => d)].map((d) => (bold ? embolden(d) : d));
  const parts = drawings.map(trueTypeGlyph);
  const advances = drawings.map((d) => (d.width + 1) * PIXEL);
  const boxes = parts.filter((p) => p.points > 0).map((p) => p.box);
  const limit = (i: number, f: (...n: number[]) => number) => f(...boxes.map((c) => c[i] ?? 0));
  const box = [limit(0, Math.min), limit(1, Math.min), limit(2, Math.max), limit(3, Math.max)];
  let position = 0;
  const loca = [0, ...parts.map((p) => (position += p.data.length))];

  const codes = ordered.map(([c]) => c.codePointAt(0) ?? 0);
  const segments = codes.length + 1;
  const power = 2 ** Math.floor(Math.log2(segments));
  const cmap4 = u16(
    4,
    16 + segments * 8,
    0,
    segments * 2,
    power * 2,
    Math.log2(power),
    (segments - power) * 2,
    ...codes,
    0xffff,
    0,
    ...codes,
    0xffff,
    ...codes.map((c, i) => i + 1 - c),
    1,
    ...Array<number>(segments).fill(0),
  );

  const family = 'Fosforo';
  const style = bold ? 'Bold' : 'Regular';
  const names: [number, string][] = [
    [1, family],
    [2, style],
    [3, `${family}-${style}`],
    [4, `${family} ${style}`],
    [5, 'Version 1.0'],
    [6, `${family}-${style}`],
  ];
  const texts = names.map(([, t]) => Buffer.from(t, 'utf16le').swap16());
  let offset = 0;
  const records = names.map(([id], i) => {
    const length = texts[i]?.length ?? 0;
    const record = u16(3, 1, 0x409, id, length, offset);
    offset += length;
    return record;
  });

  const ascent = ROWS_ABOVE * PIXEL;
  const descent = ROWS_BELOW * PIXEL;
  const head = Buffer.concat([
    u32(0x00010000, 0x00010000, 0, 0x5f0f3cf5),
    u16(0x000b, EM),
    Buffer.alloc(16),
    u16(...box, bold ? 1 : 0, 8, 2, 1, 0),
  ]);
  const tables: [string, Buffer][] = [
    [
      'OS/2',
      Buffer.concat([
        u16(
          4,
          Math.round(advances.reduce((a, b) => a + b, 0) / advances.length),
          bold ? 700 : 400,
          5,
          0,
        ),
        u16(600, 600, 0, 100, 600, 600, 0, 400, 100, 300, 0),
        Buffer.alloc(10),
        u32(3, 0, 0, 0),
        Buffer.from('JMAL'),
        u16(
          bold ? 0x20 : 0x40,
          codes[0] ?? 32,
          codes.at(-1) ?? 32,
          ascent,
          -descent,
          0,
          ascent,
          descent,
        ),
        u32(1, 0),
        u16(500, 700, 0, 32, 1),
      ]),
    ],
    ['cmap', Buffer.concat([u16(0, 1, 3, 1), u32(12), cmap4])],
    ['glyf', Buffer.concat(parts.map((p) => p.data))],
    ['head', head],
    [
      'hhea',
      Buffer.concat([
        u32(0x00010000),
        u16(
          ascent,
          -descent,
          0,
          Math.max(...advances),
          0,
          0,
          box[2] ?? 0,
          1,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          drawings.length,
        ),
      ]),
    ],
    ['hmtx', u16(...advances.flatMap((a, i) => [a, parts[i]?.box[0] ?? 0]))],
    ['loca', u32(...loca)],
    [
      'maxp',
      Buffer.concat([
        u32(0x00010000),
        u16(
          drawings.length,
          Math.max(...parts.map((p) => p.points)),
          Math.max(...parts.map((p) => p.strokes)),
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
    ['name', Buffer.concat([u16(0, names.length, 6 + names.length * 12), ...records, ...texts])],
    ['post', Buffer.concat([u32(0x00030000, 0), u16(-100, 100), u32(0, 0, 0, 0, 0)])],
  ];

  // Suma de control de la fuente completa, que se guarda en `head`.
  const n = tables.length;
  const base = 2 ** Math.floor(Math.log2(n));
  const header = Buffer.concat([
    u32(0x00010000),
    u16(n, base * 16, Math.log2(base), (n - base) * 16),
  ]);
  let location = 12 + n * 16;
  const directory = tables.map(([name, data]) => {
    const entry = Buffer.concat([Buffer.from(name), u32(checksum(data), location, data.length)]);
    location += align(data).length;
    return entry;
  });
  const total = checksum(Buffer.concat([header, ...directory, ...tables.map(([, d]) => align(d))]));
  const checksums = tables.map(([, d]) => checksum(d));
  head.writeUInt32BE((0xb1b0afba - total) >>> 0, 8);

  // Envoltorio WOFF: las mismas tablas, comprimidas.
  let slot = 44 + n * 20;
  const compressedTables = tables.map(([, d]) => {
    const z = deflateSync(d, { level: 9 });
    return z.length < d.length ? z : d;
  });
  const entries = tables.map(([name, d], i) => {
    const z = compressedTables[i] ?? d;
    const entry = Buffer.concat([
      Buffer.from(name),
      u32(slot, z.length, d.length, checksums[i] ?? 0),
    ]);
    slot += align(z).length;
    return entry;
  });
  return Buffer.concat([
    Buffer.from('wOFF'),
    u32(0x00010000, slot),
    u16(n, 0),
    u32(location),
    u16(1, 0),
    u32(0, 0, 0, 0, 0),
    ...entries,
    ...compressedTables.map(align),
  ]);
}

export const PATHS = { regular: 'fosforo.woff', bold: 'fosforo-bold.woff' };
export const OUTPUT = join(import.meta.dirname, '../src/assets/fonts');
export const loadGlyphs = () =>
  readGlyphs(readFileSync(join(import.meta.dirname, 'glyphs.txt'), 'utf8'));

if (import.meta.main) {
  const glyphs = loadGlyphs();
  for (const [name, file] of Object.entries(PATHS)) {
    const font = createFont(glyphs, name === 'bold');
    writeFileSync(join(OUTPUT, file), font);
    console.log(`${file}: ${glyphs.size} caracteres, ${font.length} bytes`);
  }
}
