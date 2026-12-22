import { defineConfig, devices } from '@playwright/test'

const port = 4173
// Mesin CI lebih lambat dan tidak seragam. Kelonggaran ini hanya batas tunggu, bukan anggaran performa.
const ci = !!process.env['CI']
const functional = { testMatch: /e2e\/.*\.spec\.ts/ }
// Tanpa gulir halus. Bila halaman masih bergerak, klik sintetis dapat mendarat di titik lama dan mengenai unsur lain.
/**
 * Dengan Cross-Origin-Opener-Policy, page.goto di Firefox kadang tidak pernah menerima peristiwa load walau halaman selesai.
 * Terukur 3 dari 7 putaran gagal dengan header ini dan 0 dari 8 tanpanya. Firefox memakai server tanpa header itu saja.
 */
const firefoxPort = port + 1
const server = (p: number, omit = '') => ({ command: 'node scripts/serve-dist.mjs', url: `http://127.0.0.1:${p}/`, reuseExistingServer: !ci, env: { PORT: String(p), OMIT_HEADER: omit } })
const still = { contextOptions: { reducedMotion: 'reduce' as const } }
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: ci,
  retries: 0,
  workers: ci ? 2 : 3,
  timeout: ci ? 150_000 : 60_000,
  expect: { timeout: ci ? 15_000 : 6000 },
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
  use: { actionTimeout: ci ? 15_000 : 6000, baseURL: `http://127.0.0.1:${port}/`, trace: 'retain-on-failure', locale: 'id-ID', timezoneId: 'Asia/Jakarta' },
  webServer: [server(port), server(firefoxPort, 'Cross-Origin-Opener-Policy')],
  projects: [
    { name: 'chromium', ...functional, use: { ...devices['Desktop Chrome'], ...still } },
    { name: 'firefox', ...functional, use: { ...devices['Desktop Firefox'], ...still, baseURL: `http://127.0.0.1:${firefoxPort}/` } },
    { name: 'webkit', ...functional, use: { ...devices['Desktop Safari'], ...still } },
    { name: 'a11y', testMatch: /a11y\/.*\.spec\.ts/, use: devices['Desktop Chrome'] },
    { name: 'perf', testMatch: /perf\/.*\.spec\.ts/, fullyParallel: false, use: devices['Desktop Chrome'] },
  ],
})
