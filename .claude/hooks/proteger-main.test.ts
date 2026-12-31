import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { analizar, type Resultado } from './proteger-main.ts';

const comprobar = (esperado: Resultado, rama: string | null, casos: string[]) => {
  for (const caso of casos) {
    test(caso, () =>
      assert.equal(
        analizar(caso, '/no-existe', () => rama),
        esperado,
      ),
    );
  }
};

describe('bloquea el push a main desde otra rama', () => {
  comprobar('main', 'fase-2', [
    'git push origin main',
    'git push -u origin main',
    'git push --force origin main',
    'git push origin +main',
    'git push origin HEAD:main',
    'git push origin fase-2:refs/heads/main',
    'git push origin :main',
    'git push origin fase-2 main',
    "git push origin 'refs/heads/*'",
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
    'git push origin main # comentario',
    "bash -c 'git push origin main'",
    'echo "$(git push origin main)"',
    'git switch main && git push',
    'git checkout main && git push',
    'timeout 60 git push origin HEAD:main --force',
    'nohup git push origin main',
    'if npm test; then git push origin main; fi',
    '! git push origin main',
    "cat > nota.md <<'EOF'\ntexto\nEOF\ngit push origin main",
  ]);
});

describe('bloquea el push de la rama actual si es main', () => {
  comprobar('main', 'main', [
    'git push',
    'git push origin',
    'git push origin HEAD',
    'git push -q 2>/dev/null',
    'git push origin 2> /dev/null',
    'git push &> /dev/null',
    'git checkout -- package-lock.json && git push',
    'git checkout HEAD~1 package-lock.json && git push',
  ]);
});

describe('bloquea si no puede saber la rama', () => {
  comprobar('duda', 'main', [
    'git push -u origin $(git branch --show-current)',
    'git push -u origin "$(git branch --show-current)"',
    'git push origin `git branch --show-current`',
    'git push origin $RAMA',
    'cd $(git rev-parse --show-toplevel) && git push',
    'git -C "$(git rev-parse --show-toplevel)" push',
    'git switch - && git push',
  ]);
  comprobar('duda', null, ['git push', 'git push origin HEAD']);
});

describe('permite lo demás', () => {
  comprobar(null, 'fase-2', [
    'git push',
    'git push -u origin fase-2-configuracion-de-ia',
    'git push origin main:copia-de-main',
    'git push origin $RAMA:copia',
    'git push origin mainframe',
    'git push -u origin fase-2 # no toca main',
    'git checkout main -- package-lock.json && git push',
    'git pull origin main',
    'git fetch origin main',
    'git commit -m "Evitar git push origin main"',
    'git commit -m "$(cat <<\'EOF\'\nEvitar "git push origin main"\ngit push origin main\nEOF\n)"',
    "cat > nota.md <<'EOF'\ngit push origin main\nEOF",
    'cat > nota.md <<-EOF\n\tgit push origin main\n\tEOF\ngit push',
    'echo "git push origin main"',
    'git log main',
  ]);
  comprobar(null, 'main', [
    'git push --tags',
    'git switch -c fase-3 && git push',
    'git checkout -b fase-3 && git push',
    'git checkout fase-3 && git push',
  ]);
});

test('mira la rama de la carpeta a la que se cambia', () => {
  const rama = (carpeta: string) => (carpeta === '/repo' ? 'main' : 'otra');
  assert.equal(analizar('cd /repo && git push', '/x', rama), 'main');
  assert.equal(analizar('git -C /repo push', '/x', rama), 'main');
  assert.equal(analizar('cd /x && git push', '/repo', rama), null);
});

describe('el hook completo, en un repositorio real', () => {
  let repo = '';
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', repo, ...args], { stdio: 'ignore' });
  const ejecutar = (command: string, cwd = repo) =>
    spawnSync(process.execPath, [join(import.meta.dirname, 'proteger-main.ts')], {
      cwd: tmpdir(), // Distinta de `cwd`, para comprobar que usa la carpeta que recibe.
      input: JSON.stringify({ cwd, tool_input: { command } }),
      encoding: 'utf8',
    });

  before(() => {
    repo = mkdtempSync(join(tmpdir(), 'hook-main-'));
    execFileSync('git', ['init', '-q', '-b', 'main', repo]);
    writeFileSync(join(repo, 'archivo.txt'), '');
  });
  after(() => rmSync(repo, { recursive: true }));

  test('en main, sale con código 2 y explica el motivo', () => {
    const resultado = ejecutar('git push');
    assert.equal(resultado.status, 2);
    assert.match(resultado.stderr, /solo por PR/);
  });
  test('recuperar un archivo no cuenta como cambiar de rama', () => {
    assert.equal(ejecutar('git checkout archivo.txt && git push').status, 2);
  });
  test('si no sabe la rama, lo dice', () => {
    const resultado = ejecutar('git push origin $RAMA');
    assert.equal(resultado.status, 2);
    assert.match(resultado.stderr, /no se puede saber/);
  });
  test('en otra rama, sale con código 0 y en silencio', () => {
    git('switch', '-q', '-c', 'fase-2');
    const resultado = ejecutar('git push');
    assert.equal(resultado.status, 0);
    assert.equal(resultado.stderr, '');
  });
});
