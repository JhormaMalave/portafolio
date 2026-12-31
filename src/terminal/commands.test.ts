import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { execute, shortcuts, type TerminalData } from './commands.ts';

const spanish: TerminalData = {
  language: 'es',
  name: 'Ada',
  role: 'Programadora',
  bio: 'Una frase.',
  email: 'ada@example.com',
  github: 'https://github.com/ada',
  projects: [1, 2].map((n) => ({
    title: `Caso ${n}`,
    problem: `Problema ${n}`,
    contribution: `Aporte ${n}`,
    result: `Resultado ${n}`,
    href: `/proyectos/#caso-${n}`,
  })),
  steps: [{ title: 'Paso', text: 'Explicación.', href: 'https://example.com/paso' }],
  jobs: [{ company: 'Empresa', location: 'Remoto', period: 'Hoy' }],
  otherLanguage: { name: 'English', href: '/en/terminal/', lang: 'en' },
};
const english: TerminalData = { ...spanish, language: 'en' };
const answer = (input: string, data = spanish) =>
  execute(input, data)
    .lines.map(({ text }) => text)
    .join('\n');

describe('los comandos', () => {
  test('todos los que anuncia la ayuda funcionan, en los dos idiomas', () => {
    for (const [data, help, unknown] of [
      [spanish, 'ayuda', /No conozco/],
      [english, 'help', /don't know/],
    ] as const) {
      const names = execute(help, data)
        .lines.slice(1)
        .map(({ text }) => text.split(':')[0] ?? '');
      assert.equal(names.length, 10);
      for (const name of [...names, ...shortcuts(data.language)])
        assert.doesNotMatch(answer(name, data), unknown, name);
    }
  });

  test('se entienden en cualquiera de los dos idiomas, con mayúsculas, tildes o espacios', () => {
    const expected = answer('quien');
    for (const input of ['Quién', '  QUIEN  ', 'about', 'About'])
      assert.equal(answer(input), expected);
  });

  test('responden en el idioma de la página', () => {
    assert.match(answer('open 1', spanish), /Qué hice: Aporte 1/);
    assert.match(answer('abrir 1', english), /What I did: Aporte 1/);
  });

  test('abrir muestra el proyecto pedido y enlaza a su página', () => {
    const { lines } = execute('abrir 2', spanish);
    assert.equal(lines[0]?.text, 'Caso 2');
    assert.equal(lines.at(-1)?.href, '/proyectos/#caso-2');
  });

  test('abrir sin un número válido dice cuáles hay', () => {
    for (const input of ['abrir', 'abrir 0', 'abrir 3', 'abrir -1', 'abrir 1.5', 'abrir uno'])
      assert.match(answer(input), /del 1 al 2/, input);
  });

  test('contacto solo ofrece el CV si existe', () => {
    assert.doesNotMatch(answer('contacto'), /CV/);
    const { lines } = execute('contacto', { ...spanish, cv: '/cv.pdf' });
    assert.equal(lines.at(-1)?.href, '/cv.pdf');
  });

  test('lo desconocido se repite tal cual y sugiere la ayuda', () => {
    assert.equal(answer(' <b>Hola</b> '), 'No conozco «<b>Hola</b>». Prueba con: ayuda');
    // Nombres que todo objeto de JavaScript trae de serie.
    for (const input of ['constructor', 'toString', '__proto__'])
      assert.match(answer(input), /No conozco/);
  });

  test('una línea vacía no responde nada', () =>
    assert.deepEqual(execute('  ', spanish).lines, []));

  test('limpiar y modo piden su efecto', () => {
    assert.equal(execute('limpiar', spanish).effect, 'clear');
    assert.equal(execute('modo', spanish).effect, 'toggle-mode');
  });
});
