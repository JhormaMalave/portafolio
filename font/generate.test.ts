import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { loadGlyphs, createFont, readGlyphs, PATHS, OUTPUT } from './generate.ts';

/** Tablas sin comprimir: el resultado de comprimir puede variar entre máquinas. */
function tables(woff: Buffer): Map<string, string> {
  const result = new Map<string, string>();
  for (let i = 0; i < woff.readUInt16BE(12); i++) {
    const entry = 44 + i * 20;
    const start = woff.readUInt32BE(entry + 4);
    const compressed = woff.readUInt32BE(entry + 8);
    const data = woff.subarray(start, start + compressed);
    const original = compressed < woff.readUInt32BE(entry + 12) ? inflateSync(data) : data;
    result.set(woff.toString('latin1', entry, entry + 4), original.toString('hex'));
  }
  return result;
}

for (const [name, file] of Object.entries(PATHS)) {
  test(`${file} corresponde a glyphs.txt (si falla: npm run font)`, () => {
    const saved = readFileSync(join(OUTPUT, file));
    assert.deepEqual(tables(saved), tables(createFont(loadGlyphs(), name === 'bold')));
  });
}

test('incluye los caracteres del español y del inglés', () => {
  const glyphs = loadGlyphs();
  const letters = 'abcdefghijklmnñopqrstuvwxyzáéíóúü';
  const missing = [
    ...letters,
    ...letters.toUpperCase(),
    ...'0123456789 .,:;¿?¡!()/-–—«»\'"&@',
  ].filter((c) => !glyphs.has(c));
  assert.deepEqual(missing, []);
});

test('rechaza un dibujo con filas desiguales', () => {
  assert.throws(() => readGlyphs('A .#./##'), /Filas desiguales/);
});
