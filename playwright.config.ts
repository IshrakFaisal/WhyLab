import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4187'

// Tests the production build in the locally installed Chrome, so no browser download is needed.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Every page animates and is drawn without a graphics card here, so more browsers than this starve each other.
  workers: 4,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL, channel: 'chrome', actionTimeout: 8_000 },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile-375', use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4187 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
