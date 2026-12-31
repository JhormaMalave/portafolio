import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { cargar, crearFuente, leerGlifos, RUTAS, SALIDA } from './generar.ts';

/** Tablas sin comprimir: el resultado de comprimir puede variar entre máquinas. */
function tablas(woff: Buffer): Map<string, string> {
  const resultado = new Map<string, string>();
  for (let i = 0; i < woff.readUInt16BE(12); i++) {
    const entrada = 44 + i * 20;
    const inicio = woff.readUInt32BE(entrada + 4);
    const comprimido = woff.readUInt32BE(entrada + 8);
    const datos = woff.subarray(inicio, inicio + comprimido);
    const original = comprimido < woff.readUInt32BE(entrada + 12) ? inflateSync(datos) : datos;
    resultado.set(woff.toString('latin1', entrada, entrada + 4), original.toString('hex'));
  }
  return resultado;
}

for (const [nombre, archivo] of Object.entries(RUTAS)) {
  test(`${archivo} corresponde a glifos.txt (si falla: npm run fuente)`, () => {
    const guardada = readFileSync(join(SALIDA, archivo));
    assert.deepEqual(tablas(guardada), tablas(crearFuente(cargar(), nombre === 'negrita')));
  });
}

test('incluye los caracteres del español y del inglés', () => {
  const glifos = cargar();
  const letras = 'abcdefghijklmnñopqrstuvwxyzáéíóúü';
  const faltan = [...letras, ...letras.toUpperCase(), ...'0123456789 .,:;¿?¡!()/-–—«»\'"&@'].filter(
    (c) => !glifos.has(c),
  );
  assert.deepEqual(faltan, []);
});

test('rechaza un dibujo con filas desiguales', () => {
  assert.throws(() => leerGlifos('A .#./##'), /Filas desiguales/);
});
