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
import { empleo, perfil, proyecto, trabajo } from './esquema.ts';

const raiz = resolve(import.meta.dirname, '../..');
const REPORTES = 'src/contenido/proyectos/reportes.yaml';
const RUTA_PERFIL = 'src/contenido/perfil.yaml';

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
    assert.ok(valido({ enlace: { url: 'https://example.com', texto: { es: 'Ver', en: 'See' } } }));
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
    assert.ok(!valido({ estado: 'listo' }));
    assert.ok(!valido({ enlace: { url: 'http://example.com', texto: { es: 'Ver', en: 'See' } } }));
    assert.ok(!valido({ enlace: { url: 'https://example.com' } }));
  });
});

const frase = { es: 'Hola', en: 'Hello' };
const EMPLEO = { empresa: 'X', lugar: frase, desde: '2022-11' };
const PASO = { titulo: frase, texto: frase, prueba: frase, enlace: 'https://example.com' };
const PERFIL = {
  nombre: 'X',
  cargo: frase,
  descripcion: frase,
  presentacion: frase,
  experiencia: frase,
  modalidad: frase,
  ciudad: 'X',
  zonaHoraria: 'America/Caracas',
  correo: 'x@example.com',
  github: 'https://github.com/x',
};

describe('perfil, empleos y forma de trabajar', () => {
  const acepta = {
    perfil: (cambios: object) => perfil.safeParse({ ...PERFIL, ...cambios }).success,
    empleo: (cambios: object) => empleo.safeParse({ ...EMPLEO, ...cambios }).success,
    paso: (cambios: object) =>
      trabajo.safeParse({ entrada: frase, pasos: [{ ...PASO, ...cambios }] }).success,
    trabajo: (cambios: object) =>
      trabajo.safeParse({ entrada: frase, pasos: [PASO], ...cambios }).success,
  };
  const FRASES = {
    perfil: ['cargo', 'descripcion', 'presentacion', 'experiencia', 'modalidad'],
    empleo: ['lugar'],
    paso: ['titulo', 'texto', 'prueba'],
    trabajo: ['entrada'],
  };

  for (const tipo of ['perfil', 'empleo', 'paso', 'trabajo'] as const) {
    test(`${tipo}: acepta datos completos y exige cada frase en los dos idiomas`, () => {
      assert.ok(acepta[tipo]({}));
      for (const campo of FRASES[tipo]) {
        assert.ok(!acepta[tipo]({ [campo]: undefined }), `falta ${campo}`);
        assert.ok(!acepta[tipo]({ [campo]: { es: 'Hola' } }), `${campo} sin inglés`);
        assert.ok(!acepta[tipo]({ [campo]: { es: 'Hola', en: 'Hola' } }), `${campo} sin traducir`);
      }
    });
  }
  test('rechaza direcciones, correos, zonas horarias y fechas incorrectas', () => {
    assert.ok(!acepta.perfil({ correo: 'x' }));
    assert.ok(!acepta.perfil({ github: 'github.com/x' }));
    assert.ok(!acepta.perfil({ zonaHoraria: 'America/Karakas' }));
    assert.ok(!acepta.paso({ enlace: 'example.com' }));
    assert.ok(!acepta.trabajo({ pasos: [] }));
    assert.ok(!acepta.empleo({ desde: '2022-13' }));
    assert.ok(!acepta.empleo({ hasta: '2021-04' }));
    assert.ok(acepta.empleo({ hasta: '2023-04' }));
  });
  test('el CV es opcional, y si está debe ser un PDF del propio sitio', () => {
    assert.ok(acepta.perfil({ cv: '/cv.pdf' }));
    assert.ok(!acepta.perfil({ cv: 'https://example.com/cv.pdf' }));
    assert.ok(!acepta.perfil({ cv: '/cv.docx' }));
  });
});

// Lo anterior prueba las reglas. Esto prueba que de verdad detienen la compilación.
describe('la compilación', () => {
  let copia = '';
  /** Compila una copia en la que un archivo tiene otro texto, y la deja como estaba. */
  const compilar = (archivo: string, texto: string) => {
    const ruta = join(copia, archivo);
    const anterior = existsSync(ruta) ? readFileSync(ruta, 'utf8') : null;
    writeFileSync(ruta, texto);
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [join(raiz, 'node_modules/astro/bin/astro.mjs'), 'build'],
      {
        cwd: copia,
        encoding: 'utf8',
        env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
      },
    );
    if (anterior === null) rmSync(ruta);
    else writeFileSync(ruta, anterior);
    return { status, salida: stdout + stderr };
  };
  const leer = (archivo: string) => readFileSync(join(raiz, archivo), 'utf8');
  /** El perfil con otro CV, tenga ya uno o no. */
  const conCv = (cv: string) => `${leer(RUTA_PERFIL).replace(/^cv: .*\n/m, '')}\ncv: ${cv}\n`;
  const debeFallar = (archivo: string, texto: string, motivo: RegExp) => {
    const { status, salida } = compilar(archivo, texto);
    assert.notEqual(status, 0, 'la compilación debía fallar');
    assert.match(salida, motivo);
  };

  before(() => {
    copia = mkdtempSync(join(tmpdir(), 'contenido-'));
    for (const nombre of ['src', 'fuente', 'astro.config.ts', 'package.json', 'tsconfig.json']) {
      cpSync(join(raiz, nombre), join(copia, nombre), { recursive: true });
    }
    if (existsSync(join(raiz, 'public')))
      cpSync(join(raiz, 'public'), join(copia, 'public'), { recursive: true });
    symlinkSync(join(raiz, 'node_modules'), join(copia, 'node_modules'));
    // Astro guarda una caché en node_modules, que aquí es el del proyecto: la copia usa la suya.
    const config = join(copia, 'astro.config.ts');
    const conCache = readFileSync(config, 'utf8').replace(
      'defineConfig({',
      "defineConfig({ cacheDir: './.cache',",
    );
    assert.match(conCache, /cacheDir/);
    writeFileSync(config, conCache);
  });
  after(() => rmSync(copia, { recursive: true }));

  test('termina bien con el contenido actual', () => {
    const { status, salida } = compilar(REPORTES, leer(REPORTES));
    assert.equal(status, 0, salida);
    // Mientras no haya CV, no se ofrece.
    if (!/^cv:/m.test(leer(RUTA_PERFIL))) {
      assert.doesNotMatch(readFileSync(join(copia, 'dist/contacto/index.html'), 'utf8'), /CV/);
    }
  });
  test('falla si a un proyecto le falta un campo', () => {
    debeFallar(REPORTES, leer(REPORTES).replace(/^orden: .*\n/m, ''), /reportes[\s\S]*orden/);
  });
  test('falla si a un proyecto le falta una traducción', () => {
    debeFallar(
      REPORTES,
      leer(REPORTES).replace(/(^titulo:\n.*\n) {2}en: .*\n/m, '$1'),
      /reportes[\s\S]*titulo\.en/,
    );
  });
  test('falla si hay un archivo que Astro ignoraría', () => {
    debeFallar(
      'src/contenido/trayectoria/otro.yml',
      leer('src/contenido/trayectoria/ks2.yaml'),
      /trayectoria\/otro\.yml/,
    );
  });
  test('falla si hay dos empleos actuales', () => {
    const ks2 = 'src/contenido/trayectoria/ks2.yaml';
    debeFallar(ks2, leer(ks2).replace(/^hasta: .*\n/m, ''), /más de un empleo sin fecha de fin/);
  });
  test('enlaza el CV en el menú y en Contacto cuando existe', () => {
    mkdirSync(join(copia, 'public'), { recursive: true });
    writeFileSync(join(copia, 'public/cv-prueba.pdf'), '%PDF-1.4');
    const { status, salida } = compilar(RUTA_PERFIL, conCv('/cv-prueba.pdf'));
    assert.equal(status, 0, salida);
    for (const pagina of ['contacto', 'en/contact']) {
      const html = readFileSync(join(copia, `dist/${pagina}/index.html`), 'utf8');
      assert.match(html, /href="\/cv-prueba\.pdf"/);
      assert.equal(html.match(/href="\/cv-prueba\.pdf"/g)?.length, 2, 'en el menú y en Contacto');
    }
  });
  test('falla si el CV no existe', () => {
    debeFallar(RUTA_PERFIL, conCv('/no-existe.pdf'), /El CV no existe: public\/no-existe\.pdf/);
  });
});
