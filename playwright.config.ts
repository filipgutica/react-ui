import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests-e2e',
  outputDir: './test-results/runs',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'line',
  use: { baseURL: 'http://127.0.0.1:5185', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium-phone', use: { ...devices['Pixel 7'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'webkit-phone', use: { ...devices['iPhone 14'] } },
  ],
  // The fixture holds the examples alone. The docs are the site as it is published.
  webServer: [
    { directory: 'tests-e2e', port: 5185 },
    { directory: 'docs', port: 5186 },
  ].map(({ directory, port }) => ({
    command: `pnpm exec vite build --config ${directory}/vite.config.ts && pnpm exec vite preview --config ${directory}/vite.config.ts --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  })),
})
