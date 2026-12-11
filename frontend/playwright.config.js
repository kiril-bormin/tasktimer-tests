import { defineConfig } from '@playwright/test';

const apiPort = process.env.TASKTIMER_TEST_PORT ?? '43100';
const uiPort = process.env.TASKTIMER_E2E_PORT ?? '45173';
const apiURL = `http://127.0.0.1:${apiPort}`;
const baseURL = `http://127.0.0.1:${uiPort}`;

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  reporter: 'list',
  use: { baseURL, browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'node tests/serve-e2e.js',
      cwd: '../backend',
      url: `${apiURL}/api/tasks`,
      timeout: 180_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${uiPort} --strictPort`,
      url: baseURL,
      env: { TASKTIMER_API_URL: apiURL },
    },
  ],
});
