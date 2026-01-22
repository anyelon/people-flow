# Admin App E2E Testing Guide

## Overview

The admin app uses **Playwright** for end-to-end testing with a focus on behavior-driven testing and maintainability through the Page Object Model pattern.

**Test Stats**:

- **Total Tests**: 68+
- **Coverage**: Authentication, profiles, RBAC, accessibility, session management
- **Pattern**: Page Object Model (POM)
- **Accessibility**: WCAG 2.2 AA compliance via axe-core

---

## Prerequisites

Before running E2E tests, ensure these services are running:

### 1. Firebase Authentication Emulator

```bash
# Install Firebase CLI (if not already installed)
npm install -g firebase-tools

# Start the Firebase Auth emulator
firebase emulators:start --only auth --project demo-test-project
```

**Expected output**:

```
✓  Auth Emulator started at http://localhost:9099
```

### 2. MongoDB (Local Development)

```bash
# Start MongoDB via Docker Compose
docker-compose up -d mongodb

# Verify MongoDB is running
docker-compose ps | grep mongodb
```

**Expected output**: MongoDB container should be listed as "Up"

### 3. Optional: Firestore Emulator (for future use)

```bash
firebase emulators:start --project demo-test-project
```

---

## Running E2E Tests

### Run All Tests

```bash
# Local execution (1 worker, easier debugging)
nx e2e admin-e2e

# CI execution (2 workers, faster)
CI=true nx e2e admin-e2e
```

### Run Specific Test Files

```bash
# Auth tests by feature
nx e2e admin-e2e --testFile=auth/signup.spec.ts    # User registration
nx e2e admin-e2e --testFile=auth/signin.spec.ts    # User login
nx e2e admin-e2e --testFile=auth/signout.spec.ts   # User logout
nx e2e admin-e2e --testFile=auth/session.spec.ts   # Session management

# RBAC tests
nx e2e admin-e2e --testFile=rbac/access-control.spec.ts     # Access control
nx e2e admin-e2e --testFile=rbac/permissions-matrix.spec.ts # Permissions
nx e2e admin-e2e --testFile=rbac/create-role.spec.ts        # Role creation

# Profile management tests
nx e2e admin-e2e --testFile=profile.e2e-spec.ts
```

### Run Tests in Different Modes

```bash
# Headed mode (see browser while tests run)
nx e2e admin-e2e --headed

# Debug mode (step through tests interactively)
nx e2e admin-e2e --debug

# Trace mode (generate detailed execution traces)
nx e2e admin-e2e --trace on
```

### Filter Tests by Name

```bash
# Run tests matching "login"
nx e2e admin-e2e --grep "login"

# Run tests NOT matching "accessibility"
nx e2e admin-e2e --grep-invert "accessibility"
```

---

## Test Organization

### Directory Structure

```
apps/admin-e2e/src/
├── global-setup.ts                # Runs once before all tests (seeds test users)
│
├── fixtures/
│   └── auth-fixtures.ts           # Playwright fixtures for authenticated tests
│
├── helpers/
│   ├── index.ts                   # Re-exports + combined helper functions
│   ├── firebase-helper.ts         # Firebase Auth operations only
│   └── mongodb-helper.ts          # MongoDB database operations
│
├── page-models/                   # Page Object Models (mandatory pattern)
│   ├── login-page-model.ts        # Login page interactions
│   ├── sign-up-page-model.ts      # Signup page interactions
│   ├── dashboard-page-model.ts    # Dashboard page interactions
│   ├── profile-page-model.ts      # Profile management interactions
│   └── rbac-page-model.ts         # RBAC page interactions
│
├── auth/                          # Authentication tests (US1-US3)
│   ├── signup.spec.ts             # User registration
│   ├── signin.spec.ts             # User login
│   ├── signout.spec.ts            # User logout
│   └── session.spec.ts            # Session management
│
├── rbac/                          # RBAC tests (US4-US7)
│   ├── access-control.spec.ts     # Access control & navigation
│   ├── permissions-matrix.spec.ts # View/modify permissions
│   └── create-role.spec.ts        # Create new roles
│
└── profile.e2e-spec.ts            # Profile management tests
```

### Test Categories

**Public Pages** (no authentication required):

- Login page
- Signup page

**Authenticated Pages** (require login):

- Dashboard
- User profile
- RBAC management

**Features**:

- User authentication (signup, login, logout)
- Session management (cookies, sharing across apps)
- User profiles (view, update)
- Role-Based Access Control (view, create, modify)
- Accessibility (WCAG 2.2 AA compliance)

---

## Page Object Model Pattern

All tests follow the **mandatory Page Object Model (POM)** pattern for maintainability and reusability.

### What is a Page Object Model?

A Page Object Model encapsulates:

- **Selectors** for UI elements
- **Methods** for user interactions
- **Assertions** for expected behavior

### Example: LoginPageModel

```typescript
// page-models/login-page-model.ts
export class LoginPageModel {
  constructor(page: Page, baseUrl: string) {
    this.page = page;
    this.emailInput = page.getByLabel(/email/i);
    this.passwordInput = page.getByLabel(/password/i);
    this.submitButton = page.getByRole('button', { name: /sign in/i });
  }

  async goto() {
    await this.page.goto(`${this.baseUrl}/login`);
  }

  async login(credentials: LoginCredentials) {
    await this.emailInput.fill(credentials.email);
    await this.passwordInput.fill(credentials.password);
    await this.submitButton.click();
  }
}

// In test:
test('user can login', async ({ page }) => {
  const loginPage = new LoginPageModel(page, '');
  await loginPage.goto();
  await loginPage.login({ email: 'user@example.com', password: 'Password@123' });
});
```

### Benefits

✅ **Maintainable**: Change selector once, all tests benefit
✅ **Readable**: Test code reads like user actions
✅ **Reusable**: Share page objects across tests
✅ **Robust**: Resilient selectors (role-based)

---

## Test Data Management

### Global Test Users (Created Once)

Global setup creates two standard test users in Firebase:

```typescript
ADMIN: {
  email: 'admin@example.com',
  password: 'Admin@1234',
  role: 'admin',
},
REGULAR: {
  email: 'user@example.com',
  password: 'User@1234',
  role: 'user',
}
```

**Use Cases**:

- Login/authentication verification
- RBAC access control tests
- Session management tests

### Unique Test Users (Per Test)

For tests that modify data (create, update), generate unique users:

```typescript
function generateTestUser() {
  return {
    email: `test.${Date.now()}.${Math.random().toString(36).substring(2, 9)}@example.com`,
    password: 'TestPassword@123',
    firstName: 'Test',
    lastName: 'User',
  };
}

test('user can update profile', async ({ page }) => {
  const testUser = generateTestUser();
  // ... create user, login, and test
});
```

**Benefit**: Tests don't interfere with parallel execution

---

## Selector Best Practices

### ✅ Resilient Selectors (Use These)

**Role-based** (most resilient):

```typescript
page.getByRole('button', { name: /sign in/i });
page.getByRole('heading', { name: /dashboard/i });
```

**Label-based** (for form inputs):

```typescript
page.getByLabel(/email/i);
page.getByLabel(/password/i);
```

**Text-based** (for visible text):

```typescript
page.getByText(/welcome to dashboard/i);
```

### ❌ Fragile Selectors (Avoid)

**CSS attribute selectors**:

```typescript
page.querySelector('input[type="email"]'); // ❌ Breaks if input type changes
page.querySelector('button.btn-primary'); // ❌ Breaks if class changes
```

**XPath**:

```typescript
page.locator('//button[contains(text(), "Submit")]'); // ❌ Too specific
```

**Index-based**:

```typescript
page.locator('button').nth(0); // ❌ Breaks if button order changes
```

---

## Common Test Patterns

### Pattern 1: Arrange-Act-Assert

```typescript
test('successfully logs in', async ({ page }) => {
  // arrange: Setup initial state
  const loginPage = new LoginPageModel(page, '');
  await loginPage.goto();

  // act: Perform action
  await loginPage.login({ email: 'user@example.com', password: 'Password@123' });

  // assert: Verify outcome
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
});
```

### Pattern 2: Meaningful Waits

```typescript
// ✅ Good: Wait for expected condition
await expect(page).toHaveURL('/', { timeout: 10000 });
await expect(page.getByText('Success')).toBeVisible();

// ❌ Bad: Arbitrary delays
await page.waitForTimeout(5000);
```

### Pattern 3: Error Handling

```typescript
// ✅ Test error scenarios
test('shows error for invalid credentials', async ({ page }) => {
  const loginPage = new LoginPageModel(page, '');
  await loginPage.goto();
  await loginPage.login({ email: 'user@example.com', password: 'wrong' });
  await loginPage.expectError('Invalid credentials');
});
```

### Pattern 4: Context Isolation

```typescript
// ✅ Use separate contexts for isolated sessions
const adminPage = await context.newPage(); // Fresh context
const userPage = await context.newPage(); // Shares cookies

// ❌ Don't reuse same page for multiple users
```

---

## Troubleshooting

### Problem: Firebase Emulator Not Found

**Error**: `Failed to connect to Firebase Auth Emulator at localhost:9099`

**Solution**:

```bash
# Ensure Firebase Emulator is running
firebase emulators:start --only auth --project demo-test-project

# Verify on port 9099
curl http://localhost:9099/status
```

### Problem: MongoDB Connection Failed

**Error**: `Failed to connect to MongoDB at mongodb://localhost:27017`

**Solution**:

```bash
# Start MongoDB via Docker Compose
docker-compose up -d mongodb

# Verify MongoDB is running
docker ps | grep mongodb
mongo mongodb://localhost:27017
```

### Problem: Admin App Not Starting

**Error**: `Failed to connect to Admin App at http://localhost:3001`

**Solution**:

```bash
# Ensure all apps are running (Playwright starts them automatically)
# Or start manually:
nx run @my-workspace/admin:dev &
nx run @my-workspace/admin-api:serve &

# Verify endpoints
curl http://localhost:3001
curl http://localhost:3002/health
```

### Problem: Tests Timeout During Login

**Error**: `TimeoutError: page.waitForURL('/') timeout 30000ms exceeded`

**Causes**:

1. Firebase Emulator not running → Check Firebase Emulator status
2. MongoDB not running → Check MongoDB is up
3. Admin app not responding → Check port 3001 is accessible
4. Test user not created → Check global setup succeeded

**Debug Steps**:

```bash
# 1. Check services
firebase emulators:start --only auth  # Terminal 1
docker-compose up -d mongodb          # Terminal 2
nx run @my-workspace/admin:dev        # Terminal 3

# 2. Run tests in headed mode to see what's happening
nx e2e admin-e2e --headed

# 3. Check logs for specific errors
nx e2e admin-e2e --verbose
```

### Problem: Tests Pass Locally, Fail in CI

**Causes**:

1. Different environment variables
2. Services not started in CI
3. Race conditions with parallel execution
4. Timing differences

**Solutions**:

```bash
# Run CI locally
CI=true nx e2e admin-e2e

# Check environment variables
echo $FIREBASE_API_KEY
echo $MONGODB_URI

# Increase timeouts for CI
# (Already configured in playwright.config.ts)
```

### Problem: Accessibility Tests Fail

**Error**: `accessibilityScanResults.violations` not empty

**Solution**:

```bash
# 1. See which violations are found
nx e2e admin-e2e --testFile=accessibility.spec.ts --headed

# 2. Fix the violations in the affected page
# Common issues:
# - Missing ARIA labels
# - Insufficient color contrast
# - Missing alt text
# - Keyboard navigation issues

# 3. Re-run tests
nx e2e admin-e2e --testFile=accessibility.spec.ts
```

---

## Continuous Integration (CI)

### GitHub Actions Configuration

The project includes CI configuration that:

- Runs tests with 2 workers (parallel)
- Collects artifacts on failure (traces, videos, screenshots)
- Generates HTML and JUnit reports
- Retries failed tests up to 2 times

### Local CI Simulation

Test locally as CI would:

```bash
# This uses CI settings (2 workers, retries, artifacts)
CI=true nx e2e admin-e2e

# View HTML report
open apps/admin-e2e/test-output/html-report/index.html
```

### Debugging CI Failures

```bash
# View test output
cat apps/admin-e2e/test-output/junit-results.xml

# View HTML report
open apps/admin-e2e/test-output/html-report/index.html

# Inspect videos/traces from failing tests
ls apps/admin-e2e/test-output/results/
```

---

## Best Practices

### ✅ Do's

- ✅ Write tests that describe **user behavior** (not implementation)
- ✅ Use **Page Object Models** for all UI interactions
- ✅ Use **role-based selectors** (getByRole, getByLabel)
- ✅ Test through the **public API** (don't bypass layers)
- ✅ Generate **unique test data** for modification tests
- ✅ Use **meaningful waits** for expected conditions
- ✅ Keep tests **independent** (can run in any order)
- ✅ **Clean up** test data in afterEach hooks

### ❌ Don'ts

- ❌ Don't use **CSS selectors** or **XPath** (too fragile)
- ❌ Don't use **arbitrary delays** (page.waitForTimeout)
- ❌ Don't test **implementation details** (internal state)
- ❌ Don't **hardcode test data** (use generators)
- ❌ Don't **share state** between tests
- ❌ Don't test **third-party libraries** (test integration only)
- ❌ Don't forget to **await** async operations
- ❌ Don't create **dependencies** between tests

---

## Advanced Topics

### Running Tests in Docker

```bash
# Build Docker image with browsers
docker run -it --rm \
  -v $(pwd):/workspace \
  -w /workspace \
  mcr.microsoft.com/playwright:v1.x-focal \
  npm run e2e
```

### Debugging with Inspector

```bash
# Interactive test debugging
nx e2e admin-e2e --debug

# In the inspector:
# - Step through code
# - Inspect elements
# - Run commands in console
```

### Profiling Test Performance

```bash
# See test execution times
nx e2e admin-e2e --reporter=verbose

# Identify slow tests
grep "duration" apps/admin-e2e/test-output/junit-results.xml
```

### Custom Test Configuration

Edit `playwright.config.ts` to customize:

- Browser (Chrome, Firefox, Safari)
- Viewport size
- Timeouts
- Retries
- Reporters

---

## Resources

- [Playwright Documentation](https://playwright.dev)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Page Object Model Pattern](https://playwright.dev/docs/pom)
- [Axe-Core Accessibility](https://www.deque.com/axe/core-documentation/)
- [WCAG 2.2 Guidelines](https://www.w3.org/WAI/WCAG22/quickref/)

---

## Getting Help

### Check Logs

```bash
# Verbose output
nx e2e admin-e2e --verbose

# Save logs to file
nx e2e admin-e2e 2>&1 | tee test-output/run.log
```

### View Test Artifacts

```bash
# HTML report (best for debugging)
open apps/admin-e2e/test-output/html-report/index.html

# Video of failed test
open apps/admin-e2e/test-output/results/test-failed-*.png

# Trace for detailed execution (slow, detailed)
npx playwright show-trace apps/admin-e2e/test-output/results/trace.zip
```

### Report Issues

When reporting test failures, include:

1. Error message and stack trace
2. Test name and file
3. Local vs CI (where it fails)
4. Steps to reproduce
5. Environment info (Node version, OS, etc.)
