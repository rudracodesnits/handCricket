import { defineConfig } from '@playwright/test'
const target = process.env.TEST_URL
const production = process.env.TEST_PRODUCTION === '1'
const baseURL = target || (production ? 'http://localhost:3001' : 'http://localhost:5173')
export default defineConfig({
  testMatch: '**/tests/*.spec.ts',
  timeout: 65000,
  workers: 1,
  webServer: target
    ? undefined
    : { command: production ? 'npm start' : 'npm run dev', url: baseURL, timeout: 30000 },
  use: {
    actionTimeout: 10000,
    baseURL,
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
