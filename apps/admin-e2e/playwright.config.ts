import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

// For CI, you may want to set BASE_URL to the deployed application.
const baseURL = process.env['BASE_URL'] || 'http://localhost:3001';

// Detect CI environment
const isCI = !!process.env.CI;

// Set APP_ENV for config library (required by global setup)
// Use 'ci' in CI environments, 'local' for local development
if (!process.env.APP_ENV) {
  process.env.APP_ENV = isCI ? 'ci' : 'local';
}

/**
 * Playwright E2E Test Configuration for Admin App
 *
 * Key differences between local and CI:
 * - Local: reuses existing servers if running (faster iteration)
 * - CI: starts fresh servers and waits for them to be ready
 *
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  ...nxE2EPreset(__filename, { testDir: './src' }),

  /* Global setup - seeds test users in Firebase emulator before tests */
  globalSetup: './src/global-setup.ts',

  /* Global timeout for the entire test suite (CI needs more time) */
  globalTimeout: isCI ? 15 * 60 * 1000 : undefined, // 15 min in CI

  /* Global timeout for each test */
  timeout: isCI ? 60000 : 30000, // 60s in CI, 30s locally

  /* Run tests in parallel for faster execution
   * CI: Use 2 workers for balance between speed and resource usage
   * Local: Use 1 worker for easier debugging
   */
  workers: isCI ? 2 : 1,

  /* Retry failed tests (more retries in CI for flakiness) */
  retries: isCI ? 2 : 1,

  /* Reporter configuration */
  reporter: isCI
    ? [
        ['list'],
        ['html', { outputFolder: 'test-output/html-report', open: 'never' }],
        ['junit', { outputFile: 'test-output/junit-results.xml' }],
      ]
    : [['list']],

  /* Output folder for test artifacts */
  outputDir: 'test-output/results',

  /* Shared settings for all the projects below */
  use: {
    baseURL,
    /* Collect trace when retrying the failed test */
    trace: isCI ? 'retain-on-failure' : 'on-first-retry',
    /* Take screenshot on failure */
    screenshot: isCI ? 'only-on-failure' : 'off',
    /* Record video on failure (CI only for debugging) */
    video: isCI ? 'retain-on-failure' : 'off',
    /* Action timeout */
    actionTimeout: isCI ? 15000 : 10000,
    /* Navigation timeout */
    navigationTimeout: isCI ? 30000 : 15000,
  },

  /* Run your local dev servers before starting the tests */
  webServer: [
    {
      command: 'npx nx run @my-workspace/web:dev',
      url: 'http://localhost:3000',
      reuseExistingServer: !isCI, // Start fresh in CI
      cwd: workspaceRoot,
      timeout: isCI ? 600000 : 180000, // 10 min in CI, 3 min locally
      stdout: isCI ? 'pipe' : 'ignore',
      stderr: isCI ? 'pipe' : 'ignore',
      env: {
        // Disable Next.js dev overlay that can interfere with E2E tests
        NEXT_DISABLE_DEV_MODE_OVERLAY: 'true',
      },
    },
    {
      command: 'npx nx run @my-workspace/admin:dev',
      url: 'http://localhost:3001',
      reuseExistingServer: !isCI, // Start fresh in CI
      cwd: workspaceRoot,
      timeout: isCI ? 600000 : 180000,
      stdout: isCI ? 'pipe' : 'ignore',
      stderr: isCI ? 'pipe' : 'ignore',
      env: {
        // Disable Next.js dev overlay that can interfere with E2E tests
        NEXT_DISABLE_DEV_MODE_OVERLAY: 'true',
      },
    },
    {
      // In CI, build and run admin-api directly to avoid Nx serve complexity
      // Locally, use the Nx serve target for easier development
      // Note: Environment configuration is now centralized in @my-workspace/config
      // No need to pass environment variables - config library auto-detects CI environment
      command: isCI
        ? `npx nx build @my-workspace/admin-api --configuration=production && node apps/admin-api/dist/main.js`
        : 'npx nx run @my-workspace/admin-api:serve',
      url: 'http://localhost:3002/health',
      reuseExistingServer: !isCI,
      cwd: workspaceRoot,
      timeout: isCI ? 600000 : 180000,
      stdout: isCI ? 'pipe' : 'ignore',
      stderr: isCI ? 'pipe' : 'ignore',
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
