import { defineConfig } from '@playwright/test'
export default defineConfig({
  testMatch: '**/tests/*.spec.ts',
  timeout: 65000,
  workers: 1,
  webServer: { command: 'npm run dev', url: 'http://localhost:5173', timeout: 30000 },
  use: {
    actionTimeout: 10000,
    baseURL: 'http://localhost:5173',
    launchOptions: {
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
      ],
    },
  },
})
