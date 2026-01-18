# Auto-generated from CLAUDE.md refactor

# Testing Skill

## Behavior-Driven Testing

- **No "unit tests"** - this term is not helpful. Tests should verify expected behavior, treating implementation as a black box
- Test through the public API exclusively - internals should be invisible to tests
- No 1:1 mapping between test files and implementation files
- Tests that examine internal implementation details are wasteful and should be avoided
- **Coverage targets**: Code must aim for 90% coverage, with a mandatory minimum of 80% (lines, branches, functions, statements). Tests must ALWAYS be based on business behaviour, not implementation details
- Tests must document expected business behaviour
- Avoid mocking unless necessary — prefer real behavior except for network calls. If needed use `jest.spyOn` and `jest.mock`

## Test Files Conventions

- Test files live in the same directory as production code or in a `specs/` directory.
- Test files are named exactly as production file with the extension:
  - `spec.ts` or `test.ts` for unit tests
  - `int-spec.ts` or `integration.test.ts` for integration tests
  - `e2e-spec.ts` or `e2e.test.ts` for end-to-end tests
- Avoid the word "should" in tests.
  - Good: "throws when input is invalid"
  - Bad: "should throw when input is invalid"
- Structure tests with clear "arrange", "act", and "assert" comments.
- Use `it.each` or `test.each` when testing different data sets but the test body is the same.
- The test file structure is:

```typescript
import { describe, it, expect } from '@jest/globals';

describe('name of module under test or class within module', () => {
  describe('name of the function under test', () => {
    it('name of the test scenario', () => {
      // arrange
      // act
      // assert
    });
  });
});
```

## Testing Tools

- **Jest** for unit and integration testing application business logic
- **React Testing Library** for component testing when needed
- **Playwright** for end-to-end testing
- **React components**: Test business logic extracted from components, not the components themselves
- All test code must follow the same TypeScript strict mode rules as production code
- Focus on testing pure functions, utilities, and business logic

## Test Organization

```
src/
  __tests__/                 # global mocks, stubs, testing utilities
    fixtures.ts              # commonly used mocks
    setup.ts                 # Test setup and configuration
  lib/
    validation/
      validator.ts
      validator.spec.ts // Tests business logic
  components/
    Button/
      Button.tsx     // React component - extract logic to utils for testing
      utils.ts               # Business logic extracted here should be tested with Jest
      utils.spec.ts
      index.ts
```

## React Component and Hook Testing

**React components and custom React hooks are NOT unit tested.** Extract business logic into pure functions and unit test those. This is mandatory.

- ❌ No unit tests for `.tsx` files with UI logic
- ✅ Extract business logic into pure functions and unit test those
- ✅ Test validation, data transformation, and business rules separately

**Exception:** Simple utility hooks like `useDebounce` may be unit tested if beneficial.

## Playwright E2E Tests

**Philosophy**: Create tests that are journeys focusing on an e2e flow, rather than single requirements. Instead of multiple single-assertion tests, create journey tests with comprehensive assertions. Balance thoroughness with maintainability - avoid both over-fragmentation and monolithic tests.

### Page Object Model (MANDATORY)

**Page Object Model pattern is MANDATORY for all E2E tests.** This is non-negotiable. Direct page interactions in test files are not allowed.

**Why mandatory:**

- Improves maintainability when UI changes (update one place, not hundreds)
- Makes tests more readable by abstracting locator details
- Enables reuse of page interactions across multiple tests
- Provides type safety and autocomplete for page elements
- Creates a clear separation between test logic and page structure

Define your page models in `apps/{app-name}-e2e/src/page-models/{page}-page-model.ts`.

**Structure:**

```typescript
// apps/admin-e2e/src/page-models/login-page-model.ts
import { Page, Locator } from '@playwright/test';

export class LoginPageModel {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByTestId('input-email');
    this.passwordInput = page.getByTestId('input-password');
    this.submitButton = page.getByTestId('btn-submit');
    this.errorMessage = page.getByTestId('error-message');
  }

  async goto() {
    await this.page.goto('/login');
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async expectError(message: string) {
    await expect(this.errorMessage).toContainText(message);
  }
}
```

**Usage in tests:**

```typescript
// ❌ Bad: Direct page interactions in tests (NOT ALLOWED)
await page.getByTestId('input-email').fill('user@example.com');
await page.getByTestId('input-password').fill('password123');
await page.getByTestId('btn-submit').click();

// ✅ Good: Use Page Object Model (MANDATORY)
const loginPage = new LoginPageModel(page);
await loginPage.goto();
await loginPage.login('user@example.com', 'password123');
```

### Locator Strategy

**Only use `data-testid` and `id` locators.** Avoid creating a `testId` prop; components should inherit from a native element's attributes.

```typescript
// ❌ Bad: Text-based locators
await page.getByText('Submit');
await page.getByLabel('Firstname');

// ✅ Good: data-testid locators
await page.getByTestId('btn-submit');
await page.getByTestId('input-firstname');
```

### Waiting and Timing

Do not add timeouts to locators or delays. Use `expect(locator).toBeVisible()` instead of `waitFor` patterns. Trust Playwright's built-in retry logic.

```typescript
// ❌ Bad: Manual timeout
await page.getByTestId('btn-submit').waitFor({ timeout: 5000 });

// ✅ Good: Trust Playwright retry logic
await expect(page.getByTestId('btn-submit')).toBeVisible();
```

### Network Mocking

Mock all network calls for reliable, fast, and deterministic tests. Create reusable mock patterns for common API responses.

Mocks that can be reused by multiple tests go in `src/__tests__/fixtures.ts`.

## Testing Behavior

Test through the public API, not implementation. Validation code gets 100% coverage by testing through the processor that uses it. Never test internal methods directly.

## CI/CD Testing Configuration

### Critical Requirements for CI Success

**All tests (unit, component, E2E) must pass in CI before merging.** The CI environment differs from local development and requires specific configuration.

### Required Environment Variables

#### Admin API (apps/admin-api/.env)

**CRITICAL**: The admin-api requires these environment variables in CI. Missing variables cause silent failures.

```bash
# Firebase Configuration (Required for REST API calls)
FIREBASE_PROJECT_ID=test-project
FIREBASE_CLIENT_EMAIL=test@test-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY=fake-key-for-emulator
FIREBASE_API_KEY=fake-api-key-for-testing  # ← CRITICAL: Required for Firebase REST API
FIREBASE_AUTH_EMULATOR_HOST=localhost:9099

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/test_db
MONGODB_DATABASE=test_db

# Server Configuration
PORT=3002
NODE_ENV=test
LOG_LEVEL=info
```

**Why FIREBASE_API_KEY is critical**: The AuthService uses Firebase REST API for user creation and authentication. Even with the emulator, the code constructs REST API URLs using this key (apps/admin-api/src/application/services/auth-service.ts:27). Without it, all authentication operations fail with generic "Failed to create account" errors.

#### Frontend Apps (apps/admin/.env, apps/web/.env)

```bash
# Firebase Client Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=fake-api-key-for-testing
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=test-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=test-project
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=test-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef

# App URLs
NEXT_PUBLIC_WEB_URL=http://localhost:3000
NEXT_PUBLIC_ADMIN_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:3002
NEXT_PUBLIC_ADMIN_API_URL=http://localhost:3002
```

### Common CI Testing Issues and Solutions

#### Issue 1: E2E Tests Hang Indefinitely

**Symptom**: Tests run for 1+ hour with no output, eventually timeout.

**Root Cause**: Playwright `reuseExistingServer: true` waits for pre-existing servers that don't exist in CI.

**Solution**: Use environment-aware configuration in playwright.config.ts:

```typescript
const isCI = !!process.env.CI;

webServer: {
  command: 'npx nx run @my-workspace/admin:dev',
  url: 'http://localhost:3001',
  reuseExistingServer: !isCI, // ← Always start fresh in CI
  timeout: 180000,
}
```

#### Issue 2: Unit Tests Fail with URL Mismatches

**Symptom**: Tests expect `/api/hello` but receive `http://localhost:3002/hello`.

**Root Cause**: Environment variables affect URL construction differently in test vs runtime contexts. Importing constants causes timing mismatches.

**Solution**: Calculate expected URLs dynamically in tests:

```typescript
// ❌ Bad: Static import causes timing issues
import { API_BASE_URL } from '@my-workspace/shared';
expect(fetch).toHaveBeenCalledWith(`${API_BASE_URL}/hello`);

// ✅ Good: Dynamic calculation matches runtime behavior
const getExpectedUrl = (path: string): string => {
  const baseUrl = process.env['NEXT_PUBLIC_API_URL'] || '/api';
  return `${baseUrl}${path}`;
};
expect(fetch).toHaveBeenCalledWith(getExpectedUrl('/hello'));
```

#### Issue 3: E2E Tests Have No Output for 5+ Minutes

**Symptom**: CI shows no output during E2E test execution, appears hung.

**Root Cause**: Output buffering prevents logs from appearing in real-time.

**Solution**: Configure streaming output and heartbeat messages:

```yaml
# .github/workflows/test.yml
- name: Run E2E tests
  env:
    DEBUG: pw:webserver # Enable Playwright debug output
    FORCE_COLOR: 1 # Preserve colored output
    CI: true
  run: |
    # Heartbeat background job for status updates
    (
      while true; do
        sleep 45
        echo "[$(date +%H:%M:%S)] Status check..."
        ss -tlnp 2>/dev/null | grep -q ':3000' && echo "  ✓ Web server running"
      done
    ) &

    # Stream output immediately (unbuffered)
    stdbuf -oL -eL npx nx affected -t e2e --output-style=stream
```

#### Issue 4: Parallel Tests Cause Data Collisions

**Symptom**: Random test failures with "email already exists" errors.

**Root Cause**: Tests running in parallel generate the same email addresses using `Date.now()`.

**Solution**: Add random component to test data generation:

```typescript
// ❌ Bad: Collision risk in parallel execution
email: `test.user.${Date.now()}@example.com`;

// ✅ Good: Guaranteed uniqueness with random component
email: `test.user.${Date.now()}.${Math.random().toString(36).substring(2, 9)}@example.com`;
```

### Playwright Configuration Best Practices

#### CI vs Local Configuration

```typescript
const isCI = !!process.env.CI;

export default defineConfig({
  // CI needs more time for cold starts
  globalTimeout: isCI ? 15 * 60 * 1000 : undefined,
  timeout: isCI ? 60000 : 30000,

  // Parallel execution for faster CI runs
  workers: isCI ? 2 : 1,

  // More retries in CI for flakiness
  retries: isCI ? 2 : 1,

  // Comprehensive CI reporting
  reporter: isCI ? [['list'], ['html', { outputFolder: 'test-output/html-report', open: 'never' }], ['junit', { outputFile: 'test-output/junit-results.xml' }]] : [['list']],

  // Capture artifacts on failure
  use: {
    trace: isCI ? 'retain-on-failure' : 'on-first-retry',
    screenshot: isCI ? 'only-on-failure' : 'off',
    video: isCI ? 'retain-on-failure' : 'off',
  },
});
```

### Docker Services for Testing

Component tests and E2E tests require MongoDB and Firebase Emulator:

```yaml
# Start services in CI
- name: Start Docker services
  run: |
    cd apps/admin-api-component-tests
    docker compose -f docker-compose.test.yml up -d --wait

# Always cleanup
- name: Stop Docker services
  if: always()
  run: |
    cd apps/admin-api-component-tests
    docker compose -f docker-compose.test.yml down -v
```

### Timeouts and Resource Limits

Set aggressive timeouts to prevent hung tests from blocking CI:

```yaml
jobs:
  unit-tests:
    timeout-minutes: 15

  component-tests:
    timeout-minutes: 20

  e2e-tests:
    timeout-minutes: 25
    steps:
      - name: Run E2E tests
        timeout-minutes: 15
```

### Debugging Failed CI Tests

When tests fail in CI but pass locally:

1. **Check environment variables**: Compare local `.env` files with CI configuration
2. **Review Playwright artifacts**: Download `playwright-report.zip` and `playwright-traces.zip` from CI
3. **Check error context**: Look at `error-context.md` files in test results for page snapshots
4. **Verify service health**: Ensure MongoDB and Firebase Emulator started successfully
5. **Check server logs**: Review stdout/stderr from webServer configuration

### Performance Optimization

**E2E Test Execution Time**:

- Single worker: ~15-20 minutes
- 2 workers (parallel): ~8-10 minutes (40-50% improvement)

**Best practices**:

- Use 2 workers in CI for balance between speed and resource usage
- Use 1 worker locally for easier debugging
- Keep Docker services running between test retries
- Cache Nx task results to skip unchanged projects
