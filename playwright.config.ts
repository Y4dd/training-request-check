import { defineConfig } from '@playwright/test'

// Runs against the production build, in the Chrome already on the machine: `npm run build` first.
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5319', channel: 'chrome', trace: 'retain-on-failure' },
  webServer: { command: 'npm run preview', url: 'http://localhost:5319', reuseExistingServer: false },
})
