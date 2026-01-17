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
