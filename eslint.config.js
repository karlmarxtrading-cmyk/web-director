import js from '@eslint/js'
import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import ts from 'typescript-eslint'

/** Batas modul: domain tidak mengenal lapisan lain, inti murni tidak mengenal UI atau browser. */
const forbid = (files, names, message) => ({ files, rules: { 'no-restricted-imports': ['error', { patterns: [{ group: names, message }] }] } })
const pure = ['src/domain/**', 'src/catalog/**', 'src/rules/**', 'src/compiler/**', 'src/design/**']

export default ts.config(
  { ignores: ['dist', 'src/generated', 'public/assets', 'node_modules', 'private', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } }, rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }], 'no-eval': 'error', 'no-new-func': 'error', 'no-restricted-properties': ['error', { property: 'innerHTML', message: 'Gunakan textContent.' }, { property: 'outerHTML', message: 'Gunakan textContent.' }, { property: 'insertAdjacentHTML', message: 'Gunakan textContent.' }] } },
  { files: ['src/**/*.{ts,tsx}'], plugins: { 'react-hooks': hooks }, rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error', 'no-console': 'error' } },
  { files: pure, rules: { 'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'indexedDB', 'navigator', 'fetch', 'Date', 'crypto'], 'no-restricted-properties': ['error', { object: 'Math', property: 'random' }] } },
  forbid(['src/domain/**'], ['**/app/**', '**/features/**', '**/infra/**', '**/rules/**', '**/compiler/**', '**/catalog/**', 'react', 'react-dom', 'zustand', 'dexie'], 'Domain berdiri sendiri.'),
  forbid(['src/catalog/**', 'src/rules/**', 'src/compiler/**', 'src/design/**'], ['**/app/**', '**/features/**', '**/infra/**', 'react', 'react-dom', 'zustand', 'dexie'], 'Inti murni tidak mengenal UI atau penyimpanan.'),
  forbid(['src/infra/**'], ['**/app/**', '**/features/**', 'react', 'react-dom', 'zustand'], 'Adapter tidak mengenal UI.'),
  forbid(['src/features/**', 'src/app/**'], ['dexie', '**/infra/db.ts'], 'Penyimpanan lewat ProjectRepository.'),
  { files: ['src/app/store.ts'], rules: { 'no-restricted-imports': 'off' } },
  forbid(['src/reading/**'], ['**/app/**', '**/features/**', '**/infra/**', '**/domain/**', 'react'], 'Bacaan terpisah dari editor.'),
)
