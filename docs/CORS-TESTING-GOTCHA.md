# CORS Testing Gotcha - Why Tests Don't Catch CORS Issues

## The Problem

CORS preflight requests were failing when the admin app (localhost:3001) tried to make requests to admin-api (localhost:3002). The browser would show errors like:

```
Access to fetch at 'http://localhost:3002/api/users/me' from origin 'http://localhost:3001'
has been blocked by CORS policy: Request header field cookie is not allowed by
Access-Control-Allow-Headers in preflight response.
```

## Root Cause

The CORS configuration in `apps/admin-api/src/main.ts` was too restrictive:

```typescript
// ❌ BEFORE (Too restrictive)
await fastify.register(cors, {
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'], // ← Missing headers!
});
```

When browsers make requests with cookies (`credentials: true`), they send additional headers like:

- `Cookie` - for sending session cookies
- `Accept` - content negotiation
- `Origin` - source of the request
- `X-Requested-With` - identifying AJAX requests

The CORS preflight (OPTIONS request) checks if these headers are allowed. Since our configuration only allowed `Content-Type` and `Authorization`, the preflight failed.

## The Fix

Updated CORS configuration to include necessary headers:

```typescript
// ✅ AFTER (Permissive for development)
await fastify.register(cors, {
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Cookie', // ← Added for session cookies
    'X-Requested-With', // ← Added for AJAX identification
    'Accept', // ← Added for content negotiation
    'Origin', // ← Added for CORS origin header
  ],
  exposedHeaders: ['Set-Cookie'], // ← Allow client to read Set-Cookie
});
```

## Why Tests Didn't Catch This

### Component Tests (`apps/admin-api-component-tests`)

**Don't test CORS at all** because they use Fastify's internal injection mechanism:

```typescript
// This bypasses the HTTP layer completely - NO CORS!
const response = await testServer.getInstance().inject({
  method: 'GET',
  url: '/api/users/me',
  headers: { Cookie: `session=${sessionToken}` },
});
```

Component tests:

- Call route handlers directly
- Skip middleware processing (but auth middleware still runs)
- Skip CORS preflight checks
- Skip HTTP parsing

**Why this is actually good**: Component tests focus on business logic and database integration, not HTTP concerns.

### E2E Tests (`apps/admin-e2e`)

**DO test CORS**, but only when configured correctly:

```typescript
// E2E tests use real HTTP requests between different origins
const baseUrl = 'http://localhost:3001'; // admin app
const apiUrl = 'http://localhost:3002'; // admin-api

// This DOES trigger CORS because it's a cross-origin request
await page.request.get(`${apiUrl}/api/users/me`, {
  headers: { Cookie: `session=${sessionToken}` },
});
```

**Current setup in `playwright.config.ts`**:

```typescript
webServer: [
  {
    command: 'npx nx run @my-workspace/admin:dev',
    url: 'http://localhost:3001',
  },
  {
    command: 'npx nx run @my-workspace/admin-api:serve',
    url: 'http://localhost:3002/health',
  },
],
```

This starts both servers on different ports, which DOES test CORS.

## Why E2E Tests Might Miss CORS Issues

Even though E2E tests run on different origins, CORS issues can still slip through:

1. **Tests using the admin app's proxy** - If the admin app has a Next.js API route that proxies requests to admin-api, CORS doesn't apply (same-origin from browser's perspective)

2. **Playwright's `page.request` API** - This makes requests directly from the test context, not through the browser, potentially bypassing some browser CORS checks

3. **Test data setup** - Tests often make API calls during setup using `page.request`, which might use different headers than the actual app

4. **Development CORS settings** - `origin: true` allows all origins in development, so misconfigured `allowedHeaders` is the only thing that causes failures

## Recommendations

### 1. Manual Browser Testing

**Always test cross-origin requests manually during development:**

1. Start both servers:

   ```bash
   nx run admin:dev        # localhost:3001
   nx run admin-api:serve  # localhost:3002
   ```

2. Open browser DevTools → Network tab

3. Navigate admin app and watch for CORS errors

4. Look for preflight OPTIONS requests

### 2. CORS Test Coverage

Add explicit CORS tests to E2E suite:

```typescript
test('CORS preflight allows requests from admin app', async ({ page }) => {
  // Make a cross-origin request that triggers preflight
  const response = await page.request.patch('http://localhost:3002/api/users/me', {
    headers: {
      Origin: 'http://localhost:3001',
      'Content-Type': 'application/json',
    },
    data: { firstName: 'Test' },
  });

  // Should not fail with CORS error
  expect(response.status()).not.toBe(0); // 0 = network error (CORS blocked)
});
```

### 3. Production CORS Configuration

For production, be explicit about allowed origins:

```typescript
await fastify.register(cors, {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || [],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Set-Cookie'],
});
```

### 4. Logging CORS Issues

Add logging to catch CORS configuration issues early:

```typescript
fastify.addHook('onRequest', async (request, reply) => {
  if (request.method === 'OPTIONS') {
    fastify.log.info(
      {
        method: 'OPTIONS',
        origin: request.headers.origin,
        requestHeaders: request.headers['access-control-request-headers'],
      },
      'CORS preflight request',
    );
  }
});
```

## Key Takeaways

1. **Component tests bypass HTTP** - They won't catch CORS issues
2. **E2E tests DO test CORS** - But only when servers run on different origins
3. **Manual browser testing is essential** - For catching CORS misconfigurations
4. **Be permissive in development** - Allow all common headers
5. **Be strict in production** - Explicitly list allowed origins and headers
6. **Watch for preflight OPTIONS requests** - They reveal CORS configuration issues

## Port Configuration

Current setup:

- **Web app (marketing)**: localhost:3000 - NO authentication
- **Admin app (Next.js)**: localhost:3001 - All user features
- **Admin-API (Fastify)**: localhost:3002 - REST API backend

CORS applies to: admin app (3001) → admin-api (3002)
