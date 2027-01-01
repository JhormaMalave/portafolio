import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import englishNames from './eslint-english-names.js';

export default defineConfig(
  // `.claude/worktrees/` contiene las copias de trabajo de otras sesiones de IA.
  globalIgnores([
    'dist/',
    '.astro/',
    '.claude/worktrees/',
    '.wrangler/',
    'playwright-report/',
    'test-results/',
  ]),
  js.configs.recommended,
  tseslint.configs.strict,
  astro.configs.recommended,
  { languageOptions: { globals: globals.node } },
  {
    plugins: { local: { rules: { 'english-names': englishNames } } },
    rules: { 'local/english-names': 'error' },
  },
);
