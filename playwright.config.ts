import { defineConfig, devices } from '@playwright/test';

const PORT = 3123;
const baseURL = `http://localhost:${PORT}`;

// Tests the built site, so run `npm run build` first.
export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Machines without a graphics chip, such as GitHub's, need seconds to draw the first 3D frame.
  timeout: 90_000,
  expect: { timeout: 30_000 },
  use: { ...devices['Desktop Chrome'], baseURL, trace: 'off' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1200, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 800 } } },
    // WebKit is Safari's engine. GitHub runs these two: npm run test:webkit.
    { name: 'safari', use: { ...devices['Desktop Safari'], viewport: { width: 1200, height: 900 } } },
    { name: 'iphone', use: devices['iPhone 14'] },
  ],
  webServer: {
    command: `npm start -- -p ${PORT}`,
    url: baseURL,
    // A leftover server could hide an old build.
    reuseExistingServer: false,
  },
});
