import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

// For CI, you may want to set BASE_URL to the deployed application.
const baseURL = process.env['BASE_URL'] || 'http://localhost:3001';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  ...nxE2EPreset(__filename, { testDir: './src' }),
  /* Global timeout for each test */
  timeout: 30000,
  /* Run tests serially to avoid Firebase emulator rate limits */
  workers: 1,
  /* Retry failed tests once */
  retries: 1,
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
    /* Action timeout */
    actionTimeout: 10000,
    /* Navigation timeout */
    navigationTimeout: 15000,
  },
  /* Run your local dev servers before starting the tests */
  webServer: [
    {
      command: 'npx nx run @my-workspace/web:dev',
      url: 'http://localhost:3000',
      reuseExistingServer: true,
      cwd: workspaceRoot,
      timeout: 120000,
    },
    {
      command: 'npx nx run @my-workspace/admin:dev',
      url: 'http://localhost:3001',
      reuseExistingServer: true,
      cwd: workspaceRoot,
      timeout: 120000,
    },
    {
      command: 'npx nx run @my-workspace/admin-api:serve',
      url: 'http://localhost:3002/health',
      reuseExistingServer: true,
      cwd: workspaceRoot,
      timeout: 120000,
    },
  ],
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Additional browsers for CI - uncomment when needed
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});
