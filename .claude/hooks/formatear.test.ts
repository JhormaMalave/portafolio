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
const SIN_FORMATO = 'const  a = "x"';
const CON_FORMATO = "const a = 'x';\n";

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
  const escribir = (carpeta: string, nombre: string, texto: string) => {
    const file_path = join(carpeta, nombre);
    writeFileSync(file_path, texto);
    const { status, stderr } = spawnSync(
      process.execPath,
      [join(repo, '.claude/hooks/formatear.ts')],
      {
        cwd: tmpdir(),
        input: JSON.stringify({ tool_input: { file_path } }),
        encoding: 'utf8',
      },
    );
    return { status, stderr, texto: readFileSync(file_path, 'utf8') };
  };

  before(() => {
    base = mkdtempSync(join(tmpdir(), 'hook-formato-'));
    repo = join(base, 'repo');
    mkdirSync(join(repo, '.claude/hooks'), { recursive: true });
    mkdirSync(join(base, 'fuera'));
    cpSync(join(import.meta.dirname, 'formatear.ts'), join(repo, '.claude/hooks/formatear.ts'));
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
    assert.deepEqual(escribir(repo, 'a.ts', SIN_FORMATO), {
      status: 0,
      stderr: '',
      texto: CON_FORMATO,
    });
  });
  test('da formato a un archivo de una copia de trabajo', () => {
    const copia = join(repo, '.claude/worktrees/copia');
    assert.equal(escribir(copia, 'a.ts', SIN_FORMATO).texto, CON_FORMATO);
  });
  test('avisa si el archivo tiene un error de sintaxis', () => {
    const resultado = escribir(repo, 'roto.ts', 'const = ;');
    assert.equal(resultado.status, 2);
    assert.match(resultado.stderr, /roto\.ts/);
  });
  test('no toca archivos de fuera del repositorio', () => {
    assert.equal(escribir(join(base, 'fuera'), 'a.ts', SIN_FORMATO).texto, SIN_FORMATO);
  });
  test('no toca archivos de otro repositorio', () => {
    execFileSync('git', ['init', '-q', join(base, 'otro')]);
    assert.equal(escribir(join(base, 'otro'), 'a.ts', SIN_FORMATO).texto, SIN_FORMATO);
  });
  test('ignora archivos que Prettier no conoce', () => {
    assert.equal(escribir(repo, 'a.bin', 'x  x').status, 0);
  });
});
