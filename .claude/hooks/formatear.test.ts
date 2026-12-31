import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { rutaEnProyecto } from './formatear.ts';

const proyecto = resolve(import.meta.dirname, '../..');
const ejecutar = (file_path: string) =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'formatear.ts')], {
    input: JSON.stringify({ tool_input: { file_path } }),
    encoding: 'utf8',
  });

describe('formatear', () => {
  let dentro = '';
  let fuera = '';
  before(() => {
    dentro = mkdtempSync(join(proyecto, 'src/tmp-hook-'));
    fuera = mkdtempSync(join(tmpdir(), 'hook-'));
  });
  after(() => {
    rmSync(dentro, { recursive: true });
    rmSync(fuera, { recursive: true });
  });

  test('da formato a un archivo del proyecto', () => {
    const archivo = join(dentro, 'a.ts');
    writeFileSync(archivo, 'const  a = "x"');
    assert.equal(ejecutar(archivo).status, 0);
    assert.equal(readFileSync(archivo, 'utf8'), "const a = 'x';\n");
  });
  test('avisa si el archivo tiene un error de sintaxis', () => {
    const archivo = join(dentro, 'roto.ts');
    writeFileSync(archivo, 'const = ;');
    const resultado = ejecutar(archivo);
    assert.equal(resultado.status, 2);
    assert.match(resultado.stderr, /roto\.ts/);
  });
  test('no toca archivos de fuera del proyecto', () => {
    const archivo = join(fuera, 'a.ts');
    writeFileSync(archivo, 'const  a = "x"');
    assert.equal(ejecutar(archivo).status, 0);
    assert.equal(readFileSync(archivo, 'utf8'), 'const  a = "x"');
  });
  test('ignora archivos que Prettier no conoce', () => {
    const archivo = join(dentro, 'a.bin');
    writeFileSync(archivo, 'x  x');
    assert.equal(ejecutar(archivo).status, 0);
  });
  test('distingue las rutas de dentro y de fuera', () => {
    assert.equal(rutaEnProyecto('/p', '/p/src/a.ts'), 'src/a.ts');
    assert.equal(rutaEnProyecto('/p', '/proyecto/a.ts'), null);
    assert.equal(rutaEnProyecto('/p', '/p/../a.ts'), null);
    assert.equal(rutaEnProyecto('/p', ''), null);
  });
});
