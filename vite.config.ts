import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

/** Bacaan ditulis ke HTML saat build sehingga tetap terbaca tanpa JavaScript. */
const reading = (): Plugin => ({
  name: 'reading',
  transformIndexHtml: { order: 'pre', handler: (html) => html.replace('<!--READING-->', () => readFileSync(new URL('src/generated/reading.html', import.meta.url), 'utf8')) },
})

export default defineConfig({
  base: './',
  plugins: [react(), reading()],
  build: { target: 'es2023', assetsDir: 'assets/app', assetsInlineLimit: 0, sourcemap: false, manifest: false, modulePreload: { polyfill: false } },
  worker: { format: 'es' },
})
