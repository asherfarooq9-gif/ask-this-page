import { defineConfig, devices } from '@playwright/test';

const PORT = 3123;
const baseURL = `http://localhost:${PORT}`;

// Tests the built site, so run `npm run build` first.
export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: 0,
  use: { ...devices['Desktop Chrome'], baseURL, trace: 'off' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1200, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 800 } } },
  ],
  webServer: {
    command: `npm start -- -p ${PORT}`,
    url: baseURL,
    // A leftover server could hide an old build.
    reuseExistingServer: false,
  },
});
