import { defineConfig, devices } from '@playwright/test'

const port = 4173
const functional = { testMatch: /e2e\/.*\.spec\.ts/ }
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  workers: process.env['CI'] ? 2 : 3,
  timeout: 45_000,
  expect: { timeout: 6000 },
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
  use: { actionTimeout: 6000, baseURL: `http://127.0.0.1:${port}/`, trace: 'retain-on-failure', locale: 'id-ID', timezoneId: 'Asia/Jakarta' },
  webServer: { command: 'node scripts/serve-dist.mjs', url: `http://127.0.0.1:${port}/`, reuseExistingServer: !process.env['CI'], env: { PORT: String(port) } },
  projects: [
    { name: 'chromium', ...functional, use: devices['Desktop Chrome'] },
    { name: 'firefox', ...functional, use: devices['Desktop Firefox'] },
    { name: 'webkit', ...functional, use: devices['Desktop Safari'] },
    { name: 'a11y', testMatch: /a11y\/.*\.spec\.ts/, use: devices['Desktop Chrome'] },
    { name: 'perf', testMatch: /perf\/.*\.spec\.ts/, fullyParallel: false, use: devices['Desktop Chrome'] },
  ],
})
