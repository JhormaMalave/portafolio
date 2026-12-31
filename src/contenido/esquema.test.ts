import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { empleo, perfil, proyecto } from './esquema.ts';

const raiz = resolve(import.meta.dirname, '../..');
const REPORTES = 'src/contenido/proyectos/reportes.yaml';

const completo = () => {
  const frase = { es: 'Hola', en: 'Hello' };
  return {
    orden: 1,
    estado: 'borrador',
    titulo: frase,
    resumen: frase,
    problema: frase,
    aporte: frase,
    resultado: frase,
    tecnica: { es: 'Ruby', en: 'Ruby' },
  };
};

describe('esquema de un proyecto', () => {
  const valido = (cambios: object) => proyecto.safeParse({ ...completo(), ...cambios }).success;

  test('acepta un proyecto completo, con o sin enlace', () => {
    assert.ok(valido({}));
    assert.ok(valido({ enlace: 'https://example.com' }));
  });

  for (const campo of Object.keys(completo())) {
    test(`rechaza que falte «${campo}»`, () => assert.ok(!valido({ [campo]: undefined })));
  }
  for (const campo of ['titulo', 'resumen', 'problema', 'aporte', 'resultado', 'tecnica']) {
    test(`rechaza «${campo}» sin inglés, sin español o vacío`, () => {
      assert.ok(!valido({ [campo]: { es: 'Hola' } }));
      assert.ok(!valido({ [campo]: { en: 'Hello' } }));
      assert.ok(!valido({ [campo]: { es: 'Hola', en: '  ' } }));
    });
  }
  test('rechaza una frase copiada sin traducir', () => {
    assert.ok(!valido({ resumen: { es: 'Una frase', en: 'Una frase' } }));
  });
  test('rechaza campos mal escritos y enlaces sin https', () => {
    assert.ok(!valido({ resultados: 'x' }));
    assert.ok(!valido({ enlace: 'http://example.com' }));
  });
});

test('un empleo no puede terminar antes de empezar', () => {
  const datos = {
    empresa: 'X',
    lugar: { es: 'Aquí', en: 'Here' },
    desde: '2022-11',
    tecnologias: ['Ruby'],
  };
  assert.ok(empleo.safeParse(datos).success);
  assert.ok(empleo.safeParse({ ...datos, hasta: '2023-04' }).success);
  assert.ok(!empleo.safeParse({ ...datos, hasta: '2021-04' }).success);
  assert.ok(!empleo.safeParse({ ...datos, desde: '2022-13' }).success);
});

test('el CV debe ser un PDF del propio sitio', () => {
  const { cv } = perfil.shape;
  assert.ok(cv.safeParse(undefined).success);
  assert.ok(cv.safeParse('/cv.pdf').success);
  assert.ok(!cv.safeParse('https://example.com/cv.pdf').success);
  assert.ok(!cv.safeParse('/cv.docx').success);
});

// Lo anterior prueba las reglas. Esto prueba que de verdad detienen la compilación.
describe('la compilación', () => {
  let copia = '';
  let original = '';
  const compilar = (texto: string) => {
    writeFileSync(join(copia, REPORTES), texto);
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [join(raiz, 'node_modules/astro/bin/astro.mjs'), 'build'],
      { cwd: copia, encoding: 'utf8', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } },
    );
    return { status, salida: stdout + stderr };
  };

  before(() => {
    copia = mkdtempSync(join(tmpdir(), 'contenido-'));
    for (const nombre of ['src', 'fuente', 'astro.config.ts', 'package.json', 'tsconfig.json']) {
      cpSync(join(raiz, nombre), join(copia, nombre), { recursive: true });
    }
    symlinkSync(join(raiz, 'node_modules'), join(copia, 'node_modules'));
    original = readFileSync(join(raiz, REPORTES), 'utf8');
  });
  after(() => rmSync(copia, { recursive: true }));

  test('termina bien con el contenido actual', () => {
    const { status, salida } = compilar(original);
    assert.equal(status, 0, salida);
  });
  test('falla si a un proyecto le falta un campo', () => {
    const roto = original.replace(/^orden: .*\n/m, '');
    assert.notEqual(roto, original);
    const { status, salida } = compilar(roto);
    assert.notEqual(status, 0);
    assert.match(salida, /reportes[\s\S]*orden/);
  });
  test('falla si a un proyecto le falta una traducción', () => {
    const roto = original.replace(/(^titulo:\n.*\n) {2}en: .*\n/m, '$1');
    assert.notEqual(roto, original);
    const { status, salida } = compilar(roto);
    assert.notEqual(status, 0);
    assert.match(salida, /reportes[\s\S]*titulo\.en/);
  });
});
