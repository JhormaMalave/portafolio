import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { job, profile, project, work } from './schema.ts';

const root = resolve(import.meta.dirname, '../..');
const REPORTS = 'src/content/projects/reportes.yaml';
const PROFILE_PATH = 'src/content/profile.yaml';

const complete = () => {
  const phrase = { es: 'Hola', en: 'Hello' };
  return {
    order: 1,
    status: 'draft',
    title: phrase,
    summary: phrase,
    problem: phrase,
    contribution: phrase,
    result: phrase,
    stack: { es: 'Ruby', en: 'Ruby' },
  };
};

describe('esquema de un proyecto', () => {
  const isValid = (changes: object) => project.safeParse({ ...complete(), ...changes }).success;

  test('acepta un proyecto completo, con o sin enlace', () => {
    assert.ok(isValid({}));
    assert.ok(isValid({ link: { url: 'https://example.com', text: { es: 'Ver', en: 'See' } } }));
  });

  for (const readField of Object.keys(complete())) {
    test(`rechaza que falte «${readField}»`, () => assert.ok(!isValid({ [readField]: undefined })));
  }
  for (const readField of ['title', 'summary', 'problem', 'contribution', 'result', 'stack']) {
    test(`rechaza «${readField}» sin inglés, sin español o vacío`, () => {
      assert.ok(!isValid({ [readField]: { es: 'Hola' } }));
      assert.ok(!isValid({ [readField]: { en: 'Hello' } }));
      assert.ok(!isValid({ [readField]: { es: 'Hola', en: '  ' } }));
    });
  }
  test('rechaza una frase copiada sin traducir', () => {
    assert.ok(!isValid({ summary: { es: 'Una frase', en: 'Una frase' } }));
  });
  test('rechaza campos mal escritos y enlaces sin https', () => {
    assert.ok(!isValid({ results: 'x' }));
    assert.ok(!isValid({ status: 'listo' }));
    assert.ok(!isValid({ link: { url: 'http://example.com', text: { es: 'Ver', en: 'See' } } }));
    assert.ok(!isValid({ link: { url: 'https://example.com' } }));
  });
});

const phrase = { es: 'Hola', en: 'Hello' };
const JOB = { company: 'X', location: phrase, start: '2022-11' };
const STEP = { title: phrase, text: phrase, evidence: phrase, link: 'https://example.com' };
const PROFILE = {
  name: 'X',
  role: phrase,
  description: phrase,
  bio: phrase,
  experience: phrase,
  workMode: phrase,
  city: 'X',
  timeZone: 'America/Caracas',
  email: 'x@example.com',
  github: 'https://github.com/x',
};

describe('perfil, empleos y forma de trabajar', () => {
  const accepts = {
    profile: (changes: object) => profile.safeParse({ ...PROFILE, ...changes }).success,
    job: (changes: object) => job.safeParse({ ...JOB, ...changes }).success,
    step: (changes: object) =>
      work.safeParse({ intro: phrase, steps: [{ ...STEP, ...changes }] }).success,
    work: (changes: object) => work.safeParse({ intro: phrase, steps: [STEP], ...changes }).success,
  };
  const PHRASES = {
    profile: ['role', 'description', 'bio', 'experience', 'workMode'],
    job: ['location'],
    step: ['title', 'text', 'evidence'],
    work: ['intro'],
  };

  for (const kind of ['profile', 'job', 'step', 'work'] as const) {
    test(`${kind}: acepta datos completos y exige cada frase en los dos idiomas`, () => {
      assert.ok(accepts[kind]({}));
      for (const readField of PHRASES[kind]) {
        assert.ok(!accepts[kind]({ [readField]: undefined }), `falta ${readField}`);
        assert.ok(!accepts[kind]({ [readField]: { es: 'Hola' } }), `${readField} sin inglés`);
        assert.ok(
          !accepts[kind]({ [readField]: { es: 'Hola', en: 'Hola' } }),
          `${readField} sin traducir`,
        );
      }
    });
  }
  test('rechaza direcciones, correos, zonas horarias y fechas incorrectas', () => {
    assert.ok(!accepts.profile({ email: 'x' }));
    assert.ok(!accepts.profile({ github: 'github.com/x' }));
    assert.ok(!accepts.profile({ timeZone: 'America/Karakas' }));
    assert.ok(!accepts.step({ link: 'example.com' }));
    assert.ok(!accepts.work({ steps: [] }));
    assert.ok(!accepts.job({ start: '2022-13' }));
    assert.ok(!accepts.job({ end: '2021-04' }));
    assert.ok(accepts.job({ end: '2023-04' }));
  });
  test('el CV es opcional, y si está debe ser un PDF del propio sitio', () => {
    assert.ok(accepts.profile({ cv: '/cv.pdf' }));
    assert.ok(!accepts.profile({ cv: 'https://example.com/cv.pdf' }));
    assert.ok(!accepts.profile({ cv: '/cv.docx' }));
  });
});

// Lo anterior prueba las reglas. Esto prueba que de verdad detienen la compilación.
describe('la compilación', () => {
  let copy = '';
  /** Compila una copia en la que un archivo tiene otro texto, y la deja como estaba. */
  const buildSite = (file: string, text: string) => {
    const target = join(copy, file);
    const previous = existsSync(target) ? readFileSync(target, 'utf8') : null;
    writeFileSync(target, text);
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [join(root, 'node_modules/astro/bin/astro.mjs'), 'build'],
      {
        cwd: copy,
        encoding: 'utf8',
        env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
      },
    );
    if (previous === null) rmSync(target);
    else writeFileSync(target, previous);
    return { status, output: stdout + stderr };
  };
  const read = (file: string) => readFileSync(join(root, file), 'utf8');
  /** El perfil con otro CV, tenga ya uno o no. */
  const withCv = (cv: string) => `${read(PROFILE_PATH).replace(/^cv: .*\n/m, '')}\ncv: ${cv}\n`;
  const mustFail = (file: string, text: string, reason: RegExp) => {
    const { status, output } = buildSite(file, text);
    assert.notEqual(status, 0, 'la compilación debía fallar');
    assert.match(output, reason);
  };

  before(() => {
    copy = mkdtempSync(join(tmpdir(), 'content-'));
    for (const name of ['src', 'font', 'astro.config.ts', 'package.json', 'tsconfig.json']) {
      cpSync(join(root, name), join(copy, name), { recursive: true });
    }
    if (existsSync(join(root, 'public')))
      cpSync(join(root, 'public'), join(copy, 'public'), { recursive: true });
    symlinkSync(join(root, 'node_modules'), join(copy, 'node_modules'));
    // Astro guarda una caché en node_modules, que aquí es el del proyecto: la copia usa la suya.
    const config = join(copy, 'astro.config.ts');
    const withCache = readFileSync(config, 'utf8').replace(
      'defineConfig({',
      "defineConfig({ cacheDir: './.cache',",
    );
    assert.match(withCache, /cacheDir/);
    writeFileSync(config, withCache);
  });
  after(() => rmSync(copy, { recursive: true }));

  test('termina bien con el contenido actual', () => {
    const { status, output } = buildSite(REPORTS, read(REPORTS));
    assert.equal(status, 0, output);
    // Mientras no haya CV, no se ofrece.
    if (!/^cv:/m.test(read(PROFILE_PATH))) {
      assert.doesNotMatch(readFileSync(join(copy, 'dist/contacto/index.html'), 'utf8'), /CV/);
    }
  });
  test('falla si a un proyecto le falta un campo', () => {
    mustFail(REPORTS, read(REPORTS).replace(/^order: .*\n/m, ''), /reportes[\s\S]*order/);
  });
  test('falla si a un proyecto le falta una traducción', () => {
    mustFail(
      REPORTS,
      read(REPORTS).replace(/(^title:\n.*\n) {2}en: .*\n/m, '$1'),
      /reportes[\s\S]*title\.en/,
    );
  });
  test('falla si hay un archivo que Astro ignoraría', () => {
    mustFail(
      'src/content/career/otro.yml',
      read('src/content/career/ks2.yaml'),
      /career\/otro\.yml/,
    );
  });
  test('falla si hay dos empleos actuales', () => {
    const ks2 = 'src/content/career/ks2.yaml';
    mustFail(ks2, read(ks2).replace(/^end: .*\n/m, ''), /más de un empleo sin fecha de fin/);
  });
  test('enlaza el CV en el menú y en Contacto cuando existe', () => {
    mkdirSync(join(copy, 'public'), { recursive: true });
    writeFileSync(join(copy, 'public/cv-prueba.pdf'), '%PDF-1.4');
    const { status, output } = buildSite(PROFILE_PATH, withCv('/cv-prueba.pdf'));
    assert.equal(status, 0, output);
    for (const pageId of ['contacto', 'en/contact']) {
      const html = readFileSync(join(copy, `dist/${pageId}/index.html`), 'utf8');
      assert.match(html, /href="\/cv-prueba\.pdf"/);
      assert.equal(html.match(/href="\/cv-prueba\.pdf"/g)?.length, 2, 'en el menú y en Contacto');
    }
  });
  test('falla si el CV no existe', () => {
    mustFail(PROFILE_PATH, withCv('/no-existe.pdf'), /El CV no existe: public\/no-existe\.pdf/);
  });
});
