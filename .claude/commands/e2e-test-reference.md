# E2E Testing Quick Reference

## Start Infrastructure (One-Time Setup)

Run these in separate terminals and keep them open:

```bash
# Terminal 1: Firebase Emulator
firebase emulators:start --only auth --project demo-test-project

# Terminal 2: MongoDB
docker-compose up -d mongodb

# Terminal 3: All Applications
npm run dev:apps
# Or manually:
# nx run @my-workspace/web:dev &
# nx run @my-workspace/admin:dev &
# nx run @my-workspace/admin-api:serve &
```

## Run Tests

```bash
# All admin E2E tests
nx e2e admin-e2e

# All web E2E tests
nx e2e web-e2e

# Specific test file
nx e2e admin-e2e --testFile=auth-flow.spec.ts

# With browser visible
nx e2e admin-e2e --headed

# Interactive debugging
nx e2e admin-e2e --debug

# Filter by name
nx e2e admin-e2e --grep "login"

# CI mode (2 workers, retries)
CI=true nx e2e admin-e2e
```

## View Results

```bash
# HTML report
open apps/admin-e2e/test-output/html-report/index.html

# JUnit XML
cat apps/admin-e2e/test-output/junit-results.xml

# Videos/Screenshots
ls apps/admin-e2e/test-output/results/
```

## Troubleshooting

### Services Not Running

```bash
# Check ports
lsof -i :9099   # Firebase
lsof -i :27017  # MongoDB
lsof -i :3001   # Admin app
lsof -i :3002   # Admin API

# If port in use, kill process
kill -9 $(lsof -t -i :9099)
```

### Test Timeout

```bash
# Run in headed mode to see what's happening
nx e2e admin-e2e --headed

# Check service health
curl http://localhost:9099/status  # Firebase
curl http://localhost:3002/health  # Admin API

# Verify MongoDB
docker-compose ps | grep mongodb
```

### Specific Test Failing

```bash
# Run just that test with debug
nx e2e admin-e2e --testFile=auth-flow.spec.ts --debug

# Run in headed mode
nx e2e admin-e2e --testFile=auth-flow.spec.ts --headed

# See verbose output
nx e2e admin-e2e --testFile=auth-flow.spec.ts --verbose
```

## Documentation

- **Complete Guide**: [E2E-SETUP.md](../E2E-SETUP.md)
- **Admin App**: [apps/admin-e2e/E2E-README.md](../../apps/admin-e2e/E2E-README.md)
- **Web App**: [apps/web-e2e/E2E-README.md](../../apps/web-e2e/E2E-README.md)
- **Implementation Details**: [.claude/IMPLEMENTATION-SUMMARY.md](../IMPLEMENTATION-SUMMARY.md)
