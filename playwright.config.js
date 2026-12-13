import { defineConfig } from '@playwright/test';
export default defineConfig({
  testMatch: '**/*.spec.js',
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8030',
    launchOptions: {
      executablePath: process.env.CHROME_PATH,
      args: ['--no-sandbox', '--disable-gpu'],
    },
  },
});
