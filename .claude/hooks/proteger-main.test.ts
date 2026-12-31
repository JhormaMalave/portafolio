import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { subeAMain } from './proteger-main.ts';

const enRama = (rama: string) => () => rama;

describe('bloquea el push a main', () => {
  const casos = [
    'git push origin main',
    'git push -u origin main',
    'git push --force origin main',
    'git push origin +main',
    'git push origin HEAD:main',
    'git push origin fase-2:refs/heads/main',
    'git push origin :main',
    'git push origin fase-2 main',
    'git push --all origin',
    'git push --mirror',
    'git -C ../portafolio push origin main',
    'git -c push.default=current push origin main',
    'GIT_TRACE=1 git push origin main',
    '/usr/bin/git push origin main',
    'npm test && git push origin main',
    'git push origin "main"',
    'git push origin \\\n  main',
    'git push origin main 2>&1 | tail -1',
    "bash -c 'git push origin main'",
    'git switch main && git push',
  ];
  for (const caso of casos) {
    test(caso, () => assert.equal(subeAMain(caso, '/x', enRama('fase-2')), true));
  }
  for (const caso of [
    'git push',
    'git push origin',
    'git push origin HEAD',
    'git push -q 2>/dev/null',
  ]) {
    test(`${caso} (estando en main)`, () =>
      assert.equal(subeAMain(caso, '/x', enRama('main')), true));
  }
  test('mira la rama de la carpeta a la que se cambia', () => {
    const rama = (carpeta: string) => (carpeta === '/repo' ? 'main' : 'otra');
    assert.equal(subeAMain('cd /repo && git push', '/x', rama), true);
    assert.equal(subeAMain('git -C /repo push', '/x', rama), true);
  });
});

describe('permite lo demás', () => {
  const casos = [
    'git push',
    'git push -u origin fase-2-configuracion-de-ia',
    'git push origin main:copia-de-main',
    'git push origin mainframe',
    'git pull origin main',
    'git fetch origin main',
    'git commit -m "Evitar git push origin main"',
    'echo "git push origin main"',
    'git log main',
  ];
  for (const caso of casos) {
    test(caso, () => assert.equal(subeAMain(caso, '/x', enRama('fase-2')), false));
  }
});

describe('el hook completo', () => {
  const ejecutar = (command: string) =>
    spawnSync(process.execPath, [join(import.meta.dirname, 'proteger-main.ts')], {
      input: JSON.stringify({ cwd: '/', tool_input: { command } }),
      encoding: 'utf8',
    });

  test('sale con código 2 y explica el motivo', () => {
    const resultado = ejecutar('git push origin main');
    assert.equal(resultado.status, 2);
    assert.match(resultado.stderr, /solo por PR/);
  });
  test('sale con código 0 y en silencio', () => {
    const resultado = ejecutar('git push origin fase-2');
    assert.equal(resultado.status, 0);
    assert.equal(resultado.stderr, '');
  });
});
