import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import {
  comprobarArchivos,
  comprobarCv,
  comprobarEmpleos,
  comprobarOrden,
  periodo,
} from './comprobar.ts';

describe('archivos', () => {
  let carpeta = '';
  const crear = (ruta: string) => writeFileSync(join(carpeta, ruta), '');
  before(() => {
    carpeta = mkdtempSync(join(tmpdir(), 'archivos-'));
    mkdirSync(join(carpeta, 'proyectos/dentro'), { recursive: true });
    for (const ruta of ['perfil.yaml', 'esquema.ts', 'proyectos/uno.yaml', '.DS_Store'])
      crear(ruta);
  });
  after(() => rmSync(carpeta, { recursive: true }));

  test('acepta los que Astro lee', () => comprobarArchivos(carpeta));
  for (const ruta of [
    'proyectos/dos.yml',
    'proyectos/dentro/tres.yaml',
    'otro.yaml',
    'perfil.yml',
  ]) {
    test(`rechaza ${ruta}`, () => {
      crear(ruta);
      assert.throws(() => comprobarArchivos(carpeta), new RegExp(ruta.replace('.', '\\.')));
      rmSync(join(carpeta, ruta));
    });
  }
  test('el CV debe existir', () => {
    crear('cv.pdf');
    comprobarCv(carpeta);
    comprobarCv(carpeta, '/cv.pdf');
    assert.throws(() => comprobarCv(carpeta, '/otro.pdf'), /otro\.pdf/);
  });
});

test('dos proyectos no pueden tener el mismo orden, y tiene que haber alguno', () => {
  comprobarOrden([{ orden: 1 }, { orden: 2 }]);
  assert.throws(() => comprobarOrden([{ orden: 1 }, { orden: 1 }]), /mismo «orden»/);
  assert.throws(() => comprobarOrden([]), /ningún proyecto/);
});

test('solo puede haber un empleo actual, y ninguna fecha futura', () => {
  const hoy = new Date('2026-12-31T12:00:00Z');
  const antes = { empresa: 'A', desde: '2021-03', hasta: '2022-11' };
  const ahora = { empresa: 'B', desde: '2026-12' };
  comprobarEmpleos([antes, ahora], hoy);
  assert.throws(() => comprobarEmpleos([ahora, { empresa: 'C', desde: '2020-01' }], hoy), /B, C/);
  assert.throws(
    () => comprobarEmpleos([{ empresa: 'D', desde: '2027-01' }], hoy),
    /«D» tiene una fecha futura/,
  );
  assert.throws(() => comprobarEmpleos([{ ...antes, hasta: '2027-01' }], hoy), /fecha futura/);
  assert.throws(() => comprobarEmpleos([], hoy), /ningún empleo/);
});

test('escribe los periodos en cada idioma', () => {
  assert.equal(periodo('es', '2021-03', '2022-11'), 'Marzo de 2021 – noviembre de 2022');
  assert.equal(periodo('en', '2021-03', '2022-11'), 'March 2021 – November 2022');
  assert.equal(periodo('es', '2023-04'), 'Abril de 2023 – hoy');
  assert.equal(periodo('en', '2023-04'), 'April 2023 – present');
});
