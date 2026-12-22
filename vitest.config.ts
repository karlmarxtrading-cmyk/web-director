import { defineConfig } from 'vitest/config'

const project = (name: string, environment: 'node' | 'jsdom', setupFiles: string[] = []) => ({ test: { name, environment, include: [`tests/${name}/**/*.test.{ts,tsx}`], setupFiles, testTimeout: 30000 } })
export default defineConfig({
  test: { projects: [project('unit', 'node'), project('integration', 'jsdom', ['tests/integration/setup.ts']), project('golden', 'node')] },
})
