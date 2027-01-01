import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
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

// Las pruebas usan un repositorio temporal con una copia del hook, para no tocar este.
const UNFORMATTED = 'const  a = "x"';
const FORMATTED = "const a = 'x';\n";

describe('formatear', () => {
  let base = '';
  let repo = '';
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      ['-C', repo, '-c', 'user.name=x', '-c', 'user.email=x@example.com', ...args],
      {
        stdio: 'ignore',
      },
    );
  const write = (folder: string, name: string, text: string) => {
    const file_path = join(folder, name);
    writeFileSync(file_path, text);
    const { status, stderr } = spawnSync(
      process.execPath,
      [join(repo, '.claude/hooks/format.ts')],
      {
        cwd: tmpdir(),
        input: JSON.stringify({ tool_input: { file_path } }),
        encoding: 'utf8',
      },
    );
    return { status, stderr, text: readFileSync(file_path, 'utf8') };
  };

  before(() => {
    base = mkdtempSync(join(tmpdir(), 'hook-formato-'));
    repo = join(base, 'repo');
    mkdirSync(join(repo, '.claude/hooks'), { recursive: true });
    mkdirSync(join(base, 'fuera'));
    cpSync(join(import.meta.dirname, 'format.ts'), join(repo, '.claude/hooks/format.ts'));
    symlinkSync(resolve(import.meta.dirname, '../../node_modules'), join(repo, 'node_modules'));
    writeFileSync(join(repo, '.prettierrc.json'), '{ "singleQuote": true }');
    writeFileSync(join(repo, '.prettierignore'), '.claude/worktrees/\n');
    execFileSync('git', ['init', '-q', repo]);
    git('add', '.prettierrc.json', '.prettierignore');
    git('commit', '-qm', 'inicio');
    git('worktree', 'add', '-q', '.claude/worktrees/copia');
  });
  after(() => rmSync(base, { recursive: true }));

  test('da formato a un archivo de la carpeta principal', () => {
    assert.deepEqual(write(repo, 'a.ts', UNFORMATTED), {
      status: 0,
      stderr: '',
      text: FORMATTED,
    });
  });
  test('da formato a un archivo de una copia de trabajo', () => {
    const copy = join(repo, '.claude/worktrees/copia');
    assert.equal(write(copy, 'a.ts', UNFORMATTED).text, FORMATTED);
  });
  test('avisa si el archivo tiene un error de sintaxis', () => {
    const result = write(repo, 'roto.ts', 'const = ;');
    assert.equal(result.status, 2);
    assert.match(result.stderr, /roto\.ts/);
  });
  test('no toca archivos de fuera del repositorio', () => {
    assert.equal(write(join(base, 'fuera'), 'a.ts', UNFORMATTED).text, UNFORMATTED);
  });
  test('no toca archivos de otro repositorio', () => {
    execFileSync('git', ['init', '-q', join(base, 'otro')]);
    assert.equal(write(join(base, 'otro'), 'a.ts', UNFORMATTED).text, UNFORMATTED);
  });
  test('ignora archivos que Prettier no conoce', () => {
    assert.equal(write(repo, 'a.bin', 'x  x').status, 0);
  });
});
