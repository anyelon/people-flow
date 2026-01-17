# CI Testing Configuration

This document explains how tests run in GitHub Actions and how to ensure they work correctly.

## Overview

The project uses GitHub Actions for continuous integration with three separate test jobs:

1. **Unit Tests** - Fast, isolated tests for business logic
2. **Component Tests** - Integration tests with real MongoDB and Firebase Emulator
3. **E2E Tests** - End-to-end tests with Playwright

## GitHub Actions Workflow

**File**: `.github/workflows/test.yml`

### Job 1: Unit Tests

**What it tests**: Pure business logic in libraries and applications

**Requirements**:

- Node.js 20
- npm dependencies

**Runs**:

```bash
npx nx affected -t test --parallel=3 --configuration=ci --exclude=admin-api-component-tests,admin-e2e,web-e2e
```

**Projects tested**:

- `@my-workspace/admin-api` - API business logic
- `@my-workspace/data-access` - Data access libraries
- `@my-workspace/validation` - Validation utilities
- `@my-workspace/features` - Feature libraries
- `@my-workspace/shared` - Shared utilities
- `@my-workspace/admin` - Admin app (if has logic)
- `@my-workspace/utils` - Utility functions
- `@my-workspace/ui` - UI component library

**Duration**: ~1-2 minutes (cached)

### Job 2: Component Tests

**What it tests**: Integration between admin-api, MongoDB, and Firebase Authentication

**Requirements**:

- Node.js 20
- npm dependencies
- **Docker** (MongoDB container)
- **Docker Compose** (Firebase Emulator)

**Setup Steps**:

1. Checkout code
2. Install Node.js dependencies
3. **Start Docker services** (MongoDB + Firebase Emulator)
4. **Verify services are healthy**
5. Run component tests
6. **Cleanup Docker services** (always runs, even on failure)

**Docker Services**:

- **MongoDB**: `mongo:7.0` on port 27018
  - Database: `test_db`
  - Health check: `mongosh --eval "db.adminCommand('ping')"`
- **Firebase Emulator**: `andreysenov/firebase-tools:latest`
  - Auth Emulator: port 9099
  - Firestore Emulator: port 8080
  - UI: port 4000

**Runs**:

```bash
npx nx affected -t test --parallel=1 --configuration=ci --projects=admin-api-component-tests
```

**Duration**: ~3-5 minutes (Docker startup + tests)

**Important**: Component tests run sequentially (`--parallel=1`) because they share Docker services.

### Job 3: E2E Tests

**What it tests**: Full user workflows in the web application

**Requirements**:

- Node.js 20
- npm dependencies
- **Playwright** with Chromium browser

**Setup Steps**:

1. Checkout code
2. Install Node.js dependencies
3. **Install Playwright browsers** (chromium only for speed)
4. Run E2E tests (Playwright auto-starts Next.js dev server)

**Runs**:

```bash
npx nx affected -t e2e-ci --parallel=1
```

**Tests**:

- `landing-page.spec.ts` - Landing page rendering
- `login-flow.spec.ts` - Login UI validation
- `signup-flow.spec.ts` - Signup UI validation

**Duration**: ~2-3 minutes (includes Next.js startup)

**Important**: E2E tests use Playwright's built-in webServer configuration to automatically start and stop the Next.js dev server.

## How Tests Are Isolated

### Unit Tests

- No external dependencies
- All I/O operations are mocked
- Fast and deterministic

### Component Tests

- **Real MongoDB** running in Docker container
- **Real Firebase Emulator** running in Docker container
- **Real HTTP requests** to Fastify server
- **Isolated database** per test (cleanup in `afterEach`)
- Tests set environment variables programmatically:
  ```typescript
  process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';
  process.env.FIREBASE_PROJECT_ID = 'test-project';
  ```

### E2E Tests

- **Real Next.js app** running on `http://localhost:3000`
- **Real browser** (Chromium via Playwright)
- **No backend dependencies** (tests are UI-only)
- Tests use client-side validation only

## Environment Variables

### Component Tests (Set by Tests)

```bash
FIREBASE_AUTH_EMULATOR_HOST=localhost:9099
FIRESTORE_EMULATOR_HOST=localhost:8080
FIREBASE_PROJECT_ID=test-project
GCLOUD_PROJECT=test-project
```

### E2E Tests

```bash
BASE_URL=http://localhost:3000  # Default, configurable
```

**No secrets required** - all tests use emulators and local containers.

## Troubleshooting CI Failures

### Component Tests Fail: "ECONNRESET" or "Connection refused"

**Cause**: Docker services not ready or not accessible

**Solution**:

1. Check "Start Docker services" step completed successfully
2. Check "Verify Docker services are healthy" step passed
3. Verify ports are not blocked (27018, 9099, 8080)

**Debug in CI**:

```yaml
- name: Debug Docker services
  run: |
    docker ps
    docker logs admin-api-test-mongodb
    docker logs admin-api-test-firebase
    curl -v http://localhost:9099/
```

### Component Tests Fail: "Jest did not exit"

**Cause**: Tests not cleaning up connections

**Solution**: Verify `afterAll` hooks call cleanup:

```typescript
afterAll(async () => {
  if (testServer) {
    await testServer.stop(); // Closes Fastify and MongoDB
  }
  if (mongoContainer) {
    await mongoContainer.stop();
  }
});
```

### E2E Tests Fail: "Navigation timeout"

**Cause**: Next.js dev server not starting or too slow

**Solution**:

1. Check Playwright webServer configuration in `playwright.config.ts`
2. Increase timeout: `timeout: 60_000` (60 seconds)
3. Check build succeeds: `npx nx build web`

### Unit Tests Fail: "Cannot find module"

**Cause**: Missing build dependencies

**Solution**: Ensure affected projects build first:

```yaml
- name: Build affected projects
  run: npx nx affected -t build --parallel=3
```

## Running Tests Locally to Match CI

### All Tests (Matches CI)

```bash
# Unit tests
npx nx run-many -t test --all --exclude=admin-api-component-tests,admin-e2e,web-e2e

# Component tests (requires Docker)
cd apps/admin-api-component-tests
npm run docker:up
npm test
npm run docker:down

# E2E tests
npx nx e2e web-e2e
```

### Simulate CI Environment

```bash
# Clean install (no cache)
rm -rf node_modules
npm ci

# Run affected tests (simulates PR)
npx nx affected -t test --base=origin/main --head=HEAD
```

## Best Practices for CI

### 1. Keep Tests Fast

- Unit tests should complete in < 2 minutes
- Component tests should complete in < 5 minutes
- E2E tests should complete in < 3 minutes

### 2. Ensure Cleanup

- Always use `if: always()` for cleanup steps
- Close all connections in `afterAll` hooks
- Remove Docker volumes after tests: `docker-compose down -v`

### 3. Use Health Checks

- Verify services are ready before running tests
- Use `--wait` flag in docker-compose for reliability
- Add explicit verification steps (mongosh ping, curl Firebase)

### 4. Cache Dependencies

- Use `cache: 'npm'` in setup-node action
- Nx caches test outputs automatically
- Docker layers are cached by GitHub Actions

### 5. Run Tests in Parallel (When Safe)

- Unit tests: `--parallel=3` ✅ (no shared state)
- Component tests: `--parallel=1` ⚠️ (shared Docker services)
- E2E tests: `--parallel=1` ⚠️ (shared dev server)

## Monitoring and Debugging

### View Test Results

- GitHub Actions UI shows each job's status
- Failed tests show full stack traces
- Artifacts can be uploaded for debugging:
  ```yaml
  - name: Upload test results
    if: failure()
    uses: actions/upload-artifact@v4
    with:
      name: test-results
      path: coverage/
  ```

### Check Docker Logs in CI

```yaml
- name: Show Docker logs
  if: failure()
  run: |
    docker logs admin-api-test-mongodb
    docker logs admin-api-test-firebase
```

### Check Playwright Traces

```yaml
- name: Upload Playwright report
  if: failure()
  uses: actions/upload-artifact@v4
  with:
    name: playwright-report
    path: apps/web-e2e/test-output/
```

## Adding New Tests

### New Unit Test

1. Create `*.spec.ts` file in same directory as code
2. Test will automatically run in "Unit Tests" job
3. No CI configuration needed

### New Component Test

1. Add test to `apps/admin-api-component-tests/src/tests/`
2. Ensure test uses MongoDB and Firebase helpers
3. Test will automatically run in "Component Tests" job
4. Verify Docker services are sufficient (may need new service)

### New E2E Test

1. Add test to `apps/web-e2e/src/`
2. Follow Page Object Model pattern
3. Test will automatically run in "E2E Tests" job
4. Verify `webServer` configuration in `playwright.config.ts`

## Cost Optimization

### GitHub Actions Minutes

- Public repos: Unlimited
- Private repos: 2,000 minutes/month (free tier)

### Reduce CI Time

1. Use `nx affected` (only test changed code)
2. Cache npm dependencies
3. Use Nx computation cache
4. Run unit tests in parallel
5. Use chromium only for E2E (not firefox/webkit)

### Current Job Times

- Unit Tests: ~1-2 min
- Component Tests: ~3-5 min
- E2E Tests: ~2-3 min
- **Total**: ~6-10 min per CI run

## Summary

✅ **Unit Tests**: Fast, isolated, no dependencies
✅ **Component Tests**: Real integrations with Docker services
✅ **E2E Tests**: Real browser with Next.js dev server
✅ **All jobs run in parallel** for speed
✅ **Proper cleanup** ensures no resource leaks
✅ **Health checks** prevent flaky tests
✅ **No secrets required** - all tests use emulators

The CI pipeline is fully automated and requires no manual intervention. All tests are designed to run reliably in GitHub Actions with Docker support.
