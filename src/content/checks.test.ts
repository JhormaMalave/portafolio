import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { checkFiles, checkCv, checkJobs, checkOrder, period } from './checks.ts';

describe('archivos', () => {
  let folder = '';
  const create = (path: string) => writeFileSync(join(folder, path), '');
  before(() => {
    folder = mkdtempSync(join(tmpdir(), 'archivos-'));
    mkdirSync(join(folder, 'projects/dentro'), { recursive: true });
    for (const path of ['profile.yaml', 'schema.ts', 'projects/uno.yaml', '.DS_Store'])
      create(path);
  });
  after(() => rmSync(folder, { recursive: true }));

  test('acepta los que Astro lee', () => checkFiles(folder));
  for (const path of [
    'projects/dos.yml',
    'projects/dentro/tres.yaml',
    'otro.yaml',
    'profile.yml',
  ]) {
    test(`rechaza ${path}`, () => {
      create(path);
      assert.throws(() => checkFiles(folder), new RegExp(path.replace('.', '\\.')));
      rmSync(join(folder, path));
    });
  }
  test('el CV debe existir', () => {
    create('cv.pdf');
    checkCv(folder);
    checkCv(folder, { es: '/cv.pdf', en: '/cv.pdf' });
    assert.throws(() => checkCv(folder, { es: '/cv.pdf', en: '/otro.pdf' }), /otro\.pdf/);
  });
});

test('dos proyectos no pueden tener el mismo orden, y tiene que haber alguno', () => {
  checkOrder([{ order: 1 }, { order: 2 }]);
  assert.throws(() => checkOrder([{ order: 1 }, { order: 1 }]), /mismo «order»/);
  assert.throws(() => checkOrder([]), /ningún proyecto/);
});

test('solo puede haber un empleo actual, y ninguna fecha futura', () => {
  const today = new Date('2026-12-31T12:00:00Z');
  const before = { company: 'A', start: '2021-03', end: '2022-11' };
  const now = { company: 'B', start: '2026-12' };
  checkJobs([before, now], today);
  assert.throws(() => checkJobs([now, { company: 'C', start: '2020-01' }], today), /B, C/);
  assert.throws(
    () => checkJobs([{ company: 'D', start: '2027-01' }], today),
    /«D» tiene una fecha futura/,
  );
  assert.throws(() => checkJobs([{ ...before, end: '2027-01' }], today), /fecha futura/);
  assert.throws(() => checkJobs([], today), /ningún empleo/);
});

test('escribe los periodos en cada idioma', () => {
  assert.equal(period('es', '2021-03', '2022-11'), 'Marzo de 2021 – noviembre de 2022');
  assert.equal(period('en', '2021-03', '2022-11'), 'March 2021 – November 2022');
  assert.equal(period('es', '2023-04'), 'Abril de 2023 – hoy');
  assert.equal(period('en', '2023-04'), 'April 2023 – present');
});
