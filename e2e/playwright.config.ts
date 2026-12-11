import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:5173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  // Both servers start fresh: the API one resets and seeds the _e2e database.
  webServer: [
    {
      command: 'npx tsx test/support/e2e-server.ts',
      cwd: '../backend',
      url: 'http://localhost:4000/health',
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev',
      cwd: '../frontend',
      url: 'http://localhost:5173',
      reuseExistingServer: false,
      env: { VITE_API_URL: 'http://localhost:4000' },
    },
  ],
});
