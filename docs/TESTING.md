# Testing Documentation

## Testing Philosophy

This project follows **Test-Driven Development (TDD)** as a non-negotiable practice. All business logic must be written in response to a failing test. We use a three-tier testing strategy:

1. **Unit Tests** - Test individual functions and modules in isolation
2. **Component Tests** - Test infrastructure integration (databases, auth services)
3. **E2E Tests** - Test complete user flows through the UI

## Testing Strategy Overview

### Test Pyramid

```
                 /\
                /  \
               /E2E \          ← Few, test critical user flows
              /------\
             /        \
            / Component\       ← Some, test infrastructure
           /------------\
          /              \
         /   Unit Tests   \    ← Many, test business logic
        /------------------\
```

**Unit Tests (70%):**

- Fast execution (milliseconds)
- Test business logic and validation
- Domain value objects, services, utilities
- TDD: Write test first, then implementation

**Component Tests (20%):**

- Medium execution (seconds)
- Test integration with real services (MongoDB, Firebase)
- Use testcontainers for realistic infrastructure
- Written after implementation is working

**E2E Tests (10%):**

- Slower execution (seconds to minutes)
- Test complete user journeys
- Verify UI, API, database working together
- Focus on critical paths

## Unit Testing

### Framework: Jest

**Location:** Co-located with source files (`*.spec.ts` or `*.test.ts`)

**Configuration:** Each app has its own `jest.config.ts`

### TDD Workflow (Red-Green-Refactor)

**CRITICAL: Always follow this cycle for unit tests**

```bash
# 1. RED - Write failing test
npx nx test admin-api --watch

# 2. GREEN - Write minimal code to pass
# (edit source files)

# 3. REFACTOR - Clean up code
# (tests stay green)

# Commit after green state
git add .
git commit -m "feat: add email validation"
```

### Unit Test Examples

#### Testing Domain Value Objects

**File:** `apps/admin-api/src/domain/value-objects/email.spec.ts`

```typescript
import { Email } from './email';

describe('Email', () => {
  describe('create', () => {
    it('should create valid email', () => {
      const result = Email.create('user@example.com');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.value).toBe('user@example.com');
      }
    });

    it('should reject invalid email format', () => {
      const result = Email.create('invalid-email');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid email format');
      }
    });

    it('should reject empty email', () => {
      const result = Email.create('');

      expect(result.success).toBe(false);
    });

    it('should trim whitespace', () => {
      const result = Email.create('  user@example.com  ');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.value).toBe('user@example.com');
      }
    });

    it('should convert to lowercase', () => {
      const result = Email.create('USER@EXAMPLE.COM');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.value).toBe('user@example.com');
      }
    });
  });

  describe('equals', () => {
    it('should return true for equal emails', () => {
      const email1 = Email.create('user@example.com');
      const email2 = Email.create('user@example.com');

      expect(email1.success && email2.success).toBe(true);
      if (email1.success && email2.success) {
        expect(email1.data.equals(email2.data)).toBe(true);
      }
    });

    it('should return false for different emails', () => {
      const email1 = Email.create('user1@example.com');
      const email2 = Email.create('user2@example.com');

      expect(email1.success && email2.success).toBe(true);
      if (email1.success && email2.success) {
        expect(email1.data.equals(email2.data)).toBe(false);
      }
    });
  });
});
```

#### Testing Services

**File:** `apps/admin-api/src/services/user-service.spec.ts`

```typescript
import { UserService } from './user-service';
import { Email } from '../domain/value-objects/email';
import { MockUserRepository } from '../infrastructure/repositories/__mocks__/user-repository';

describe('UserService', () => {
  let service: UserService;
  let mockRepository: MockUserRepository;

  beforeEach(() => {
    mockRepository = new MockUserRepository();
    service = new UserService(mockRepository);
  });

  describe('createUser', () => {
    it('should create user with valid data', async () => {
      const userData = {
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
        password: 'password123',
      };

      const result = await service.createUser(userData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('user@example.com');
        expect(mockRepository.save).toHaveBeenCalled();
      }
    });

    it('should reject duplicate email', async () => {
      mockRepository.findByEmail.mockResolvedValue({
        email: 'existing@example.com',
      });

      const result = await service.createUser({
        email: 'existing@example.com',
        firstName: 'John',
        lastName: 'Doe',
        password: 'password123',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('already exists');
      }
    });
  });
});
```

#### Testing React Components (Next.js)

**File:** `apps/admin/src/components/LoginForm/LoginForm.spec.tsx`

```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  it('should render login form', () => {
    render(<LoginForm />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('should show validation errors for empty fields', async () => {
    render(<LoginForm />);

    const submitButton = screen.getByRole('button', { name: /sign in/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  it('should call onSubmit with form data', async () => {
    const mockOnSubmit = jest.fn();
    render(<LoginForm onSubmit={mockOnSubmit} />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'user@example.com' }
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' }
    });

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'password123'
      });
    });
  });
});
```

### Running Unit Tests

```bash
# Run all unit tests
npm test

# Run tests for specific project
npx nx test web
npx nx test admin
npx nx test admin-api

# Run tests in watch mode (for TDD)
npx nx test admin-api --watch

# Run tests with coverage
npx nx test admin-api --coverage

# Run specific test file
npx nx test admin-api --testFile=email.spec.ts

# Run tests matching pattern
npx nx test admin-api --testNamePattern="Email validation"
```

### Unit Test Best Practices

1. **Test behavior, not implementation**
   - Focus on inputs and outputs
   - Don't test internal methods directly

2. **Use descriptive test names**

   ```typescript
   // ✅ Good
   it('should reject email without @ symbol', () => {});

   // ❌ Bad
   it('test email validation', () => {});
   ```

3. **Arrange-Act-Assert pattern**

   ```typescript
   it('should create user', () => {
     // Arrange
     const userData = { email: 'user@example.com', ... };

     // Act
     const result = createUser(userData);

     // Assert
     expect(result.success).toBe(true);
   });
   ```

4. **One assertion per test (when possible)**
   - Makes failures easier to diagnose
   - Tests stay focused

5. **Use TypeScript types**
   - No `any` types in tests
   - Leverage type safety

## Component Testing

### Framework: Jest + testcontainers

**Location:** `apps/admin-api-component-tests`

**Purpose:** Test integration with real infrastructure (MongoDB, Firebase Emulator)

### When to Write Component Tests

**Write component tests AFTER implementation:**

- Domain logic is complete and unit tested
- Infrastructure integration needs validation
- Database queries, indexes, transactions need testing
- Authentication flow needs end-to-end verification

### Component Test Structure

```typescript
import { MongoDBContainer } from '@testcontainers/mongodb';
import { MongoClient, Db } from 'mongodb';
import { UserRepository } from '../../apps/admin-api/src/infrastructure/repositories/user-repository';

describe('User Repository Component Tests', () => {
  let container: MongoDBContainer;
  let client: MongoClient;
  let db: Db;
  let repository: UserRepository;

  // Start container before all tests
  beforeAll(async () => {
    // Start MongoDB container
    container = await new MongoDBContainer('mongo:7').start();

    // Connect to MongoDB
    client = await MongoClient.connect(container.getConnectionString());
    db = client.db('test');

    // Create repository
    repository = new UserRepository(db);
  }, 60000); // Increase timeout for container startup

  // Clean database between tests
  afterEach(async () => {
    await db.collection('users').deleteMany({});
  });

  // Stop container after all tests
  afterAll(async () => {
    await client.close();
    await container.stop();
  });

  describe('createUser', () => {
    it('should persist user to MongoDB', async () => {
      const user = {
        firebaseUID: 'test-uid-123',
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
        displayName: 'John Doe',
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await repository.create(user);

      // Verify user was saved
      const saved = await db.collection('users').findOne({
        firebaseUID: 'test-uid-123',
      });

      expect(saved).toBeDefined();
      expect(saved?.email).toBe('user@example.com');
    });

    it('should enforce unique email constraint', async () => {
      const user1 = {
        firebaseUID: 'uid-1',
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
        displayName: 'John Doe',
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const user2 = {
        firebaseUID: 'uid-2',
        email: 'user@example.com', // Same email
        firstName: 'Jane',
        lastName: 'Doe',
        displayName: 'Jane Doe',
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await repository.create(user1);

      // Should throw duplicate key error
      await expect(repository.create(user2)).rejects.toThrow();
    });
  });

  describe('findByEmail', () => {
    it('should find user by email', async () => {
      await db.collection('users').insertOne({
        firebaseUID: 'test-uid',
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
        displayName: 'John Doe',
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const user = await repository.findByEmail('user@example.com');

      expect(user).toBeDefined();
      expect(user?.firebaseUID).toBe('test-uid');
    });

    it('should return null for non-existent email', async () => {
      const user = await repository.findByEmail('nonexistent@example.com');

      expect(user).toBeNull();
    });

    it('should use email index for performance', async () => {
      // Insert many users
      const users = Array.from({ length: 1000 }, (_, i) => ({
        firebaseUID: `uid-${i}`,
        email: `user${i}@example.com`,
        firstName: 'John',
        lastName: 'Doe',
        displayName: 'John Doe',
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      await db.collection('users').insertMany(users);

      // Query should use index (verify via explain)
      const explain = await db.collection('users').find({ email: 'user500@example.com' }).explain();

      expect(explain.executionStats.executionSuccess).toBe(true);
      expect(explain.executionStats.totalDocsExamined).toBeLessThan(100);
    });
  });
});
```

### Running Component Tests

```bash
# Run component tests
npm run test:component

# Or directly
npx nx test admin-api-component-tests

# Run with verbose output
npx nx test admin-api-component-tests --verbose

# Run specific test file
npx nx test admin-api-component-tests --testFile=user-repository.component-test.ts
```

### Component Test Best Practices

1. **Use real services, not mocks**
   - Test against real MongoDB
   - Use Firebase Emulator
   - Validate actual behavior

2. **Clean up between tests**
   - Delete test data after each test
   - Ensure isolation

3. **Increase timeouts**
   - Container startup takes time
   - Set timeout to 60s for `beforeAll`

4. **Test database constraints**
   - Unique indexes
   - Required fields
   - Data validation

5. **Test performance characteristics**
   - Verify indexes are used
   - Test query efficiency
   - Check transaction behavior

## E2E Testing

### Framework: Playwright

**Location:** `apps/web-e2e`, `apps/admin-e2e`

**Purpose:** Test complete user flows through the browser

### E2E Test Structure

**File:** `apps/admin-e2e/src/auth-flow.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to app before each test
    await page.goto('/');
  });

  test('should sign up new user', async ({ page }) => {
    // Navigate to sign up
    await page.click('text=Sign Up');
    await expect(page).toHaveURL('/signup');

    // Fill form
    await page.fill('input[name="firstName"]', 'John');
    await page.fill('input[name="lastName"]', 'Doe');
    await page.fill('input[name="email"]', `test-${Date.now()}@example.com`);
    await page.fill('input[name="password"]', 'password123');

    // Submit
    await page.click('button[type="submit"]');

    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');

    // Should show welcome message
    await expect(page.locator('text=Welcome, John')).toBeVisible();
  });

  test('should sign in existing user', async ({ page }) => {
    // Navigate to sign in
    await page.click('text=Sign In');
    await expect(page).toHaveURL('/login');

    // Fill credentials
    await page.fill('input[name="email"]', 'admin@peopleflow.com');
    await page.fill('input[name="password"]', 'admin123');

    // Submit
    await page.click('button[type="submit"]');

    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');

    // Should show user menu
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[name="email"]', 'user@example.com');
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Should show error message
    await expect(page.locator('text=Invalid credentials')).toBeVisible();

    // Should stay on login page
    await expect(page).toHaveURL('/login');
  });

  test('should sign out user', async ({ page }) => {
    // Sign in first
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@peopleflow.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');

    // Sign out
    await page.click('[data-testid="user-menu"]');
    await page.click('text=Sign Out');

    // Should redirect to home
    await expect(page).toHaveURL('/');

    // Should show sign in button
    await expect(page.locator('text=Sign In')).toBeVisible();
  });

  test('should protect dashboard route', async ({ page }) => {
    // Try to access protected route without auth
    await page.goto('/dashboard');

    // Should redirect to login
    await expect(page).toHaveURL('/login');
  });

  test('should persist session across page reloads', async ({ page }) => {
    // Sign in
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@peopleflow.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');

    // Reload page
    await page.reload();

    // Should still be authenticated
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
  });
});
```

### Running E2E Tests

```bash
# Run E2E tests headless
npx nx e2e web-e2e
npx nx e2e admin-e2e

# Run with UI (headed mode)
npx nx e2e admin-e2e --headed

# Run specific test file
npx nx e2e admin-e2e --spec=auth-flow.spec.ts

# Debug mode (opens browser DevTools)
npx nx e2e admin-e2e --debug

# Run in specific browser
npx nx e2e admin-e2e --browser=firefox
npx nx e2e admin-e2e --browser=webkit
```

### E2E Test Best Practices

1. **Use data-testid attributes**

   ```typescript
   // ✅ Good - stable selector
   await page.click('[data-testid="submit-button"]');

   // ❌ Bad - fragile selector
   await page.click('.btn.btn-primary.mt-4');
   ```

2. **Wait for elements explicitly**

   ```typescript
   // ✅ Good
   await expect(page.locator('#success-message')).toBeVisible();

   // ❌ Bad
   await page.waitForTimeout(3000);
   ```

3. **Use unique test data**

   ```typescript
   // Generate unique email to avoid conflicts
   const email = `test-${Date.now()}@example.com`;
   ```

4. **Test user journeys, not pages**
   - Focus on complete flows
   - Test critical paths first

5. **Keep tests independent**
   - Each test should work in isolation
   - Don't depend on test execution order

## Test Coverage

### Coverage Requirements

- **Business Logic:** 100% coverage
- **Domain Value Objects:** 100% coverage
- **Services/Repositories:** 100% coverage
- **UI Components:** Critical paths covered
- **Integration Points:** Covered by component tests

### Checking Coverage

```bash
# Run tests with coverage
npx nx test admin-api --coverage

# View coverage report
open coverage/apps/admin-api/index.html

# Coverage thresholds are enforced in jest.config.ts
```

### Coverage Configuration

**File:** `apps/admin-api/jest.config.ts`

```typescript
export default {
  coverageThresholds: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};
```

## Mocking Strategies

### When to Mock

- **Unit Tests:** Mock dependencies (repositories, external services)
- **Component Tests:** Use real infrastructure (MongoDB, Firebase)
- **E2E Tests:** Use real services or test environment

### Mock Examples

#### Mocking Repository

**File:** `apps/admin-api/src/infrastructure/repositories/__mocks__/user-repository.ts`

```typescript
export class MockUserRepository {
  users: any[] = [];

  async create(user: any) {
    this.users.push(user);
    return user;
  }

  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email) || null;
  }

  async findByFirebaseUID(uid: string) {
    return this.users.find((u) => u.firebaseUID === uid) || null;
  }
}
```

#### Mocking Firebase

```typescript
jest.mock('firebase-admin', () => ({
  auth: () => ({
    verifyIdToken: jest.fn().mockResolvedValue({ uid: 'test-uid' }),
    createSessionCookie: jest.fn().mockResolvedValue('session-cookie'),
  }),
}));
```

## Test Execution Strategy

### Pre-commit Hooks (Fast Feedback)

**Purpose:** Catch issues before they're committed

**File:** `.husky/pre-commit`

**What runs:**

- ✅ **Unit tests only** (excluding component and E2E tests)
- ✅ Linting and formatting (lint-staged)
- ✅ TypeScript type checking (affected projects)
- ✅ Secret detection (secretlint)
- ✅ Dependency audit (high severity, non-blocking)

**Execution time:** < 2 minutes (fast feedback loop)

```bash
# Pre-commit hook excludes slow tests
npx nx affected --target=test --exclude=admin-api-component-tests,admin-e2e,web-e2e
```

**Why exclude component and E2E tests:**

- Component tests require Docker (testcontainers startup ~10-20 seconds)
- E2E tests require browser setup and are slower (~1-5 minutes per suite)
- Pre-commit should be fast to maintain development flow
- These tests run in CI/CD where infrastructure is available

### CI/CD Pipeline (Comprehensive Validation)

**Purpose:** Full test suite with all test types

**File:** `.github/workflows/test.yml`

**What runs:**

1. **Unit tests** - All business logic tests
2. **Component tests** - Infrastructure integration tests (MongoDB, Firebase)
3. **E2E tests** - Full user journey tests with Playwright

**Execution strategy:**

```yaml
# Unit tests (fast, run in parallel)
- name: Run unit tests
  run: npx nx affected -t test --parallel=3 --exclude=admin-api-component-tests,admin-e2e,web-e2e

# Component tests (medium, require Docker)
- name: Run component tests
  run: npx nx affected -t test --projects=admin-api-component-tests

# E2E tests (slower, run sequentially)
- name: Install Playwright browsers
  run: npx playwright install --with-deps chromium

- name: Run E2E tests
  run: npx nx affected -t e2e-ci --parallel=1
```

**Full CI/CD workflow:**

```yaml
name: Test

on:
  pull_request:
    branches: [main]
  push:
    branches-ignore:
      - main

jobs:
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - uses: nrwl/nx-set-shas@v4
      - run: npx nx affected -t test --parallel=3 --exclude=admin-api-component-tests,admin-e2e,web-e2e

  component-tests:
    name: Component Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - uses: nrwl/nx-set-shas@v4
      - run: npx nx affected -t test --projects=admin-api-component-tests

  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - uses: nrwl/nx-set-shas@v4
      - run: npx playwright install --with-deps chromium
      - run: npx nx affected -t e2e-ci --parallel=1
```

**Job structure:**

- **3 parallel jobs** - Unit tests, Component tests, E2E tests run simultaneously
- **Independent execution** - Each job has its own runner and can fail independently
- **Better visibility** - See status of each test type separately in GitHub UI

**Trigger strategy:**

- ✅ Runs on pull requests to main (tests changes before merge)
- ✅ Runs on pushes to feature branches (continuous validation)
- ❌ Does NOT run on push to main after PR merge (avoids duplicate testing)

### Test Execution Summary

| Test Type       | Pre-commit | CI/CD  | Execution Time   | Infrastructure      |
| --------------- | ---------- | ------ | ---------------- | ------------------- |
| Unit Tests      | ✅ Yes     | ✅ Yes | Fast (~30s)      | None                |
| Component Tests | ❌ No      | ✅ Yes | Medium (~1-2min) | Docker required     |
| E2E Tests       | ❌ No      | ✅ Yes | Slow (~2-5min)   | Playwright browsers |

**Rationale:**

- **Fast pre-commit feedback** keeps developers productive
- **Comprehensive CI/CD coverage** ensures quality before merge
- **Infrastructure tests in CI** where Docker and browsers are available

## Debugging Tests

### Debugging Unit Tests

```bash
# Run tests with Node inspector
node --inspect-brk node_modules/.bin/jest --runInBand

# In VSCode, use launch configuration:
{
  "type": "node",
  "request": "launch",
  "name": "Jest Debug",
  "program": "${workspaceFolder}/node_modules/.bin/jest",
  "args": ["--runInBand", "--testPathPattern=email.spec.ts"],
  "console": "integratedTerminal"
}
```

### Debugging E2E Tests

```bash
# Run with UI
npx nx e2e admin-e2e --headed

# Run with browser DevTools
npx nx e2e admin-e2e --debug

# Pause on failures
npx nx e2e admin-e2e --headed --pause-on-failure
```

### Common Test Issues

**Issue:** Test timeout

```typescript
// Increase timeout for slow operations
it('should complete slow operation', async () => {
  // test code
}, 30000); // 30 second timeout
```

**Issue:** Flaky E2E tests

```typescript
// Use explicit waits
await expect(page.locator('#element')).toBeVisible({ timeout: 10000 });

// Retry failed tests
npx nx e2e admin-e2e --retries=2
```

**Issue:** Container startup fails

```bash
# Check Docker resources
docker system df
docker system prune

# Increase container startup timeout
beforeAll(async () => {
  container = await new MongoDBContainer().start();
}, 90000); // 90 second timeout
```

## Testing Checklist

Before committing code:

- [ ] All new business logic has unit tests
- [ ] Tests follow TDD (written first)
- [ ] Tests use TypeScript strict mode (no `any`)
- [ ] Test names are descriptive
- [ ] Tests are independent and isolated
- [ ] Coverage meets requirements (80%+)
- [ ] All tests pass locally
- [ ] Component tests pass (if infrastructure changed)
- [ ] E2E tests pass for affected flows
- [ ] No debug logs or `fdescribe`/`fit` in tests

---

**Last Updated:** 2026-01-16
**Version:** 1.0
