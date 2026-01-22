# Web App E2E Testing Guide

## Overview

The web app uses **Playwright** for smoke testing the marketing website. This is a **read-only** test suite that verifies the marketing site loads correctly and key navigation works.

**Test Stats**:

- **Total Tests**: ~10
- **Coverage**: Landing page, basic navigation
- **Purpose**: Smoke tests (quick validation, not deep feature testing)

---

## Prerequisites

No external services required! The web app E2E tests:

- ✅ Don't require Firebase
- ✅ Don't require MongoDB
- ✅ Only test the marketing website
- ✅ Only verify static content loads

---

## Running E2E Tests

### Run All Tests

```bash
# Local execution
nx e2e web-e2e

# CI execution
CI=true nx e2e web-e2e
```

### Run Tests in Different Modes

```bash
# Headed mode (see browser)
nx e2e web-e2e --headed

# Debug mode (step through)
nx e2e web-e2e --debug
```

---

## Test Organization

### Test Files

```
apps/web-e2e/src/
└── smoke.spec.ts  # Landing page and basic navigation
```

### What Gets Tested

- Landing page loads successfully
- Navigation elements are visible
- Links work correctly
- No JavaScript errors in console

---

## Quick Start

```bash
# 1. Ensure web app is running
nx run @my-workspace/web:dev

# 2. Run smoke tests
nx e2e web-e2e

# 3. View results
open apps/web-e2e/test-output/html-report/index.html
```

---

## Troubleshooting

### Problem: Web App Not Starting

```bash
# Ensure app runs on port 3000
nx run @my-workspace/web:dev

# Verify port 3000 is accessible
curl http://localhost:3000
```

### Problem: Navigation Tests Fail

```bash
# Run in headed mode to see what's happening
nx e2e web-e2e --headed

# Check that all routes exist on marketing site
```

---

## When to Add Tests

Add E2E tests for marketing site when:

- ✅ Major page added (pricing, about, etc.)
- ✅ Critical navigation path changes
- ✅ New external links added

Don't add tests for:

- ❌ Internal state changes (use unit tests)
- ❌ Component rendering (use component tests)
- ❌ Complex business logic (doesn't apply to marketing site)

---

## Next Steps

For comprehensive E2E testing of **authenticated features**, see `admin-e2e/E2E-README.md`
