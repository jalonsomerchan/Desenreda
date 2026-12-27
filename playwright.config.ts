import { defineConfig } from '@playwright/test'
const baseURL =
  'http://localhost:4189' +
  (process.env.PAGES_BASE_PATH || '').replace(/\/+$/, '') +
  '/'
export default defineConfig({
  testDir: 'tests',
  use: {
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  },
  webServer: {
    command: 'npm run preview -- --port 4189 --strictPort',
    url: baseURL,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
          ? {
              executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
              args: ['--no-sandbox', '--disable-dev-shm-usage'],
            }
          : {},
      },
    },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
