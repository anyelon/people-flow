# E2E Testing Setup & Infrastructure Guide

## Quick Start (5 minutes)

### 1. Start Infrastructure Services

```bash
# Terminal 1: Firebase Emulator
firebase emulators:start --only auth --project demo-test-project

# Terminal 2: MongoDB
docker-compose up -d mongodb

# Terminal 3: All Applications
npm run dev:apps
```

### 2. Run E2E Tests

```bash
# Admin app tests (comprehensive)
nx e2e admin-e2e

# Web app tests (smoke only)
nx e2e web-e2e

# All tests
nx run-many --target=e2e --all
```

---

## Complete Setup Guide

### System Requirements

- Node.js 18+ (LTS)
- Docker & Docker Compose
- Firebase CLI (`npm install -g firebase-tools`)
- 4GB RAM minimum for local development

### Step 1: Install Firebase CLI

```bash
npm install -g firebase-tools
firebase --version
```

### Step 2: Start Firebase Emulator

```bash
# Terminal 1
firebase emulators:start --only auth --project demo-test-project

# Expected output:
# ✓  Auth Emulator started at http://localhost:9099
```

**Important**: Keep this terminal open while running tests

### Step 3: Start MongoDB

```bash
# Terminal 2
docker-compose up -d mongodb

# Verify it's running
docker-compose ps | grep mongodb

# Expected: "Up" status
```

### Step 4: Start Applications

```bash
# Terminal 3 - Option A: Use convenience script
npm run dev:apps

# Option B: Start manually in separate terminals
nx run @my-workspace/web:dev          # localhost:3000
nx run @my-workspace/admin:dev        # localhost:3001
nx run @my-workspace/admin-api:serve  # localhost:3002
```

### Step 5: Run E2E Tests

```bash
# In a new terminal
nx e2e admin-e2e
```

---

## Test Suites

### Admin App E2E (`apps/admin-e2e`)

**Comprehensive testing** of authenticated features:

- Authentication flows (signup, login, logout)
- User profiles (view, update)
- RBAC management (view, create, modify)
- Session management (cookies, sharing)
- Accessibility (WCAG 2.2 AA)

**Test Count**: 68+
**Duration**: 3-5 minutes
**Dependencies**: Firebase Emulator, MongoDB, all 3 apps

**Run**:

```bash
nx e2e admin-e2e              # All tests
nx e2e admin-e2e --headed    # With browser visible
nx e2e admin-e2e --debug     # Interactive debugging
```

See: `apps/admin-e2e/E2E-README.md`

### Web App E2E (`apps/web-e2e`)

**Smoke testing** of marketing site:

- Landing page loads
- Navigation works
- Links functional
- No console errors

**Test Count**: ~10
**Duration**: 30-60 seconds
**Dependencies**: Web app only

**Run**:

```bash
nx e2e web-e2e
nx e2e web-e2e --headed
```

See: `apps/web-e2e/E2E-README.md`

---

## Architecture

### Service Dependencies

```
┌─────────────────────────────────────────────┐
│         E2E Test Runner (Playwright)        │
└────────┬──────────┬──────────┬──────────────┘
         │          │          │
         ▼          ▼          ▼
    ┌────────┐ ┌────────┐ ┌──────────┐
    │ Web    │ │ Admin  │ │ Admin    │
    │ App    │ │ App    │ │ API      │
    │:3000   │ │:3001   │ │:3002     │
    └────────┘ └────┬───┘ └────┬─────┘
                     │          │
         ┌───────────┴──────────┤
         │                      │
         ▼                      ▼
    ┌──────────────┐       ┌─────────┐
    │ Firebase     │       │ MongoDB │
    │ Emulator     │       │:27017   │
    │:9099         │       └─────────┘
    └──────────────┘
```

### Global Setup Flow

```
1. Playwright starts
   ├─ Verifies Firebase Emulator is running
   ├─ Verifies MongoDB is running
   ├─ Cleans up previous test users
   └─ Creates admin and user test accounts

2. Tests execute
   ├─ Public page tests (no auth)
   ├─ Authenticated tests (use test users)
   └─ Accessibility tests (axe-core)

3. Cleanup
   └─ Tests clean up their own data
```

---

## Configuration

### Playwright Config

**admin-e2e/playwright.config.ts**:

```typescript
// Local: 1 worker, no retries, immediate feedback
// CI: 2 workers, 2 retries, 15-minute timeout

workers: isCI ? 2 : 1;
retries: isCI ? 2 : 1;
timeout: isCI ? 60000 : 30000;
```

### Service Health Checks

**Global Setup** (`global-setup.ts`):

- Verifies Firebase Emulator is responding
- Verifies MongoDB is accessible
- Provides clear error messages if services missing
- Cleans up old test data
- Creates fresh test users

---

## Running Tests

### Local Development

```bash
# All tests
nx e2e admin-e2e

# Specific test file
nx e2e admin-e2e --testFile=auth-flow.spec.ts

# Headed mode (see browser)
nx e2e admin-e2e --headed

# Debug mode (interactive)
nx e2e admin-e2e --debug

# Filter by name
nx e2e admin-e2e --grep "login"
```

### CI Environment

Tests automatically:

- Start with 2 workers (parallel)
- Retry failed tests 2x
- Collect artifacts on failure
- Generate HTML and JUnit reports

```bash
# Simulate CI locally
CI=true nx e2e admin-e2e

# View HTML report
open apps/admin-e2e/test-output/html-report/index.html
```

---

## Troubleshooting

### Services Not Running

**Error**: `Failed to connect to Firebase Auth Emulator at localhost:9099`

**Fix**:

```bash
# Check what's running
lsof -i :9099  # Firebase
lsof -i :27017 # MongoDB
lsof -i :3001  # Admin app
lsof -i :3002  # Admin API

# Start missing services
firebase emulators:start --only auth --project demo-test-project
docker-compose up -d mongodb
```

### Port Already in Use

```bash
# Kill process on port
kill -9 $(lsof -t -i :3001)

# Or change port in config and environment variables
```

### Tests Timeout

**Common Causes**:

1. Firebase Emulator not running → Check port 9099
2. MongoDB not running → Check docker-compose
3. Admin app not responding → Check port 3001
4. Network issues → Try restarting services

**Debug**:

```bash
# Run with verbose output
nx e2e admin-e2e --verbose

# Run in headed mode to see browser
nx e2e admin-e2e --headed

# Check service health
curl http://localhost:9099/status
curl http://localhost:3002/health
```

### Login Tests Fail

**Error**: `TimeoutError: page.waitForURL('/') timeout 30000ms exceeded`

**Causes**:

- Firebase Emulator not ready
- Test users not created
- Admin app not responding

**Fix**:

1. Verify Firebase Emulator running: `curl http://localhost:9099/status`
2. Check MongoDB is running: `docker-compose ps`
3. Run global setup manually: `npx playwright test --globalSetup`
4. Check logs for setup errors

---

## Best Practices

### Test Organization

✅ **Do**:

- Use **Page Object Models** for UI interactions
- Write tests that describe **user behavior**
- Use **role-based selectors** (getByRole, getByLabel)
- Generate **unique test data** for each test
- Keep tests **independent** (no dependencies)

❌ **Don't**:

- Use **CSS selectors** or **XPath**
- Test **implementation details**
- Hardcode test data
- Create test dependencies
- Skip global setup

### Selector Quality

```typescript
// ✅ Resilient
page.getByRole('button', { name: /sign in/i });
page.getByLabel(/email/i);

// ❌ Fragile
page.querySelector('input[type="email"]');
page.locator('//button[contains(text(), "Submit")]');
```

### Test Data

```typescript
// ✅ Unique per test
const testUser = {
  email: `test.${Date.now()}.${Math.random().toString(36).substring(2, 9)}@example.com`,
};

// ❌ Hardcoded (causes conflicts)
const testUser = { email: 'test@example.com' };
```

---

## Advanced Topics

### Custom Test Configuration

Edit `playwright.config.ts` to:

- Change browser (chromium, firefox, webkit)
- Adjust timeouts
- Add more reporters
- Configure video/screenshot capture

### Parallel Execution

Tests run with 2 workers in CI:

```bash
# Simulate CI locally
CI=true nx e2e admin-e2e

# Specify number of workers
npx playwright test --workers=4
```

### Visual Regression Testing

Future enhancement (not implemented yet):

```typescript
// Planned
await expect(page).toHaveScreenshot('dashboard.png');
```

### Performance Testing

Track test execution times:

```bash
# Verbose reporter shows durations
npx playwright test --reporter=verbose
```

---

## CI/CD Integration

### GitHub Actions

Tests run automatically on:

- Push to main/PR branches
- Manual workflow trigger

### Configuration

`.github/workflows/test.yml`:

- Runs E2E tests with 2 workers
- Collects artifacts on failure
- Generates reports for visibility
- Retries failed tests 2x

### View Results

```bash
# After CI run:
# 1. Check GitHub Actions tab
# 2. Download artifacts
# 3. Open html-report/index.html
```

---

## Performance

### Test Execution Times

**Target Times**:

- Admin E2E: 3-5 minutes (68 tests, 2 workers)
- Web E2E: 30-60 seconds (~10 tests)
- Global Setup: 30-60 seconds

**Optimization**:

- Parallel execution (2 workers) → 40-50% faster
- Unique test users → Prevents conflicts
- Proper waits → Prevents flakiness

### Improving Speed

```bash
# Run fewer tests
nx e2e admin-e2e --testFile=auth-flow.spec.ts

# Disable videos/screenshots locally
# (Already off in playwright.config.ts for local)

# Use headed mode locally (faster than headless)
nx e2e admin-e2e --headed
```

---

## Maintenance

### Updating Tests

When UI changes:

```bash
# Run tests in headed mode
nx e2e admin-e2e --headed

# Update selectors in page models
# (All tests automatically benefit)
```

### Debugging Failures

```bash
# 1. Run locally to reproduce
nx e2e admin-e2e --headed

# 2. Check test output
open apps/admin-e2e/test-output/html-report/index.html

# 3. View videos/traces
ls apps/admin-e2e/test-output/results/

# 4. Use inspector for detailed debugging
nx e2e admin-e2e --debug
```

### Adding New Tests

```typescript
// Use existing page models as examples
import { LoginPageModel } from './page-models/login-page-model';

test('new test', async ({ page }) => {
  const loginPage = new LoginPageModel(page, '');
  await loginPage.goto();
  // ... test logic
});
```

---

## Resources

- **Playwright Docs**: https://playwright.dev
- **Page Object Model**: https://playwright.dev/docs/pom
- **Best Practices**: https://playwright.dev/docs/best-practices
- **WCAG 2.2**: https://www.w3.org/WAI/WCAG22/quickref/
- **axe-core**: https://www.deque.com/axe/core-documentation/

---

## Summary

| Aspect            | Status            | Details                      |
| ----------------- | ----------------- | ---------------------------- |
| **Tests**         | ✅ 68+            | Comprehensive coverage       |
| **Services**      | ✅ Health-checked | Firebase + MongoDB verified  |
| **Selectors**     | ✅ Resilient      | Role-based POM pattern       |
| **CI/CD**         | ✅ Integrated     | GitHub Actions ready         |
| **Documentation** | ✅ Complete       | Detailed guides for each app |
| **Accessibility** | ✅ WCAG 2.2 AA    | axe-core testing             |

## Quick Reference

```bash
# Start all services (in separate terminals)
firebase emulators:start --only auth --project demo-test-project
docker-compose up -d mongodb
npm run dev:apps

# Run tests
nx e2e admin-e2e                # All tests
nx e2e admin-e2e --headed      # With browser
nx e2e admin-e2e --debug       # Interactive
CI=true nx e2e admin-e2e       # CI mode

# View results
open apps/admin-e2e/test-output/html-report/index.html
```
