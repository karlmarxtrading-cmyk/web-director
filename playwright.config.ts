import { defineConfig, devices } from '@playwright/test'

const port = 4173
// Mesin CI lebih lambat dan tidak seragam. Kelonggaran ini hanya batas tunggu, bukan anggaran performa.
const ci = !!process.env['CI']
const functional = { testMatch: /e2e\/.*\.spec\.ts/ }
// Tanpa gulir halus. Bila halaman masih bergerak, klik sintetis dapat mendarat di titik lama dan mengenai unsur lain.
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
  webServer: { command: 'node scripts/serve-dist.mjs', url: `http://127.0.0.1:${port}/`, reuseExistingServer: !ci, env: { PORT: String(port) } },
  projects: [
    { name: 'chromium', ...functional, use: { ...devices['Desktop Chrome'], ...still } },
    { name: 'firefox', ...functional, use: { ...devices['Desktop Firefox'], ...still } },
    { name: 'webkit', ...functional, use: { ...devices['Desktop Safari'], ...still } },
    { name: 'a11y', testMatch: /a11y\/.*\.spec\.ts/, use: devices['Desktop Chrome'] },
    { name: 'perf', testMatch: /perf\/.*\.spec\.ts/, fullyParallel: false, use: devices['Desktop Chrome'] },
  ],
})
