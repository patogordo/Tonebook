import { defineConfig, devices } from '@playwright/test'

// Testa o build de produção (`pnpm build`), com os cabeçalhos de segurança, servido pelo próprio Node.
// Sem AI_API_KEY: os testes não chamam a IA de verdade.
export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:3202', trace: 'retain-on-failure' },
  webServer: {
    command: 'node .output/server/index.mjs',
    url: 'http://localhost:3202',
    env: { PORT: '3202', NUXT_PUBLIC_SITE_URL: 'http://localhost:3202' },
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
})
