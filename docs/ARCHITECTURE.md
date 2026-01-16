# Architecture Documentation

## System Overview

PeopleFlow is a modern HR and talent management platform built as an Nx monorepo with a clear separation between frontend applications, backend API, and shared component library.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Applications                       │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────┐           ┌────────────────────┐       │
│  │   Web App       │           │   Admin App        │       │
│  │  (Next.js 16)   │           │  (Next.js 16)      │       │
│  │  Port: 3000     │           │  Port: 3002        │       │
│  │                 │           │                    │       │
│  │  - Landing page │           │  - Dashboard       │       │
│  │  - Marketing    │           │  - User management │       │
│  │  - Job search   │           │  - RBAC admin      │       │
│  └─────────────────┘           └────────────────────┘       │
│                                                               │
└──────────────────┬────────────────────────────┬─────────────┘
                   │                            │
                   │  Firebase Session Cookies  │
                   │  (domain: localhost)       │
                   │                            │
┌──────────────────┴────────────────────────────┴─────────────┐
│                    Admin API (Fastify)                       │
│                      Port: 3001                              │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Middlewares                                         │   │
│  │  - Firebase Session Validation                       │   │
│  │  - RBAC Authorization                                │   │
│  │  - Error Handling                                    │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Routes (OpenAPI 3.1 documented)                     │   │
│  │  - /api/auth/* - Authentication endpoints            │   │
│  │  - /api/users/* - User profile management            │   │
│  │  - /api/rbac/* - Role and permission management      │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Domain Layer                                         │   │
│  │  - Value Objects (Email, Password)                    │   │
│  │  - Entities (User, Role, Permission)                  │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Infrastructure Layer                                 │   │
│  │  - MongoDB Repositories                               │   │
│  │  - Firebase Admin Client                              │   │
│  │  - Logging Service                                    │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
└───────────────────────┬───────────────────────┬─────────────┘
                        │                       │
                        │                       │
        ┌───────────────▼──────┐    ┌──────────▼─────────────┐
        │ Firebase              │    │  MongoDB               │
        │ Authentication        │    │                        │
        │                       │    │  - users               │
        │ - User accounts       │    │  - rbac_roles          │
        │ - Session management  │    │  - rbac_permissions    │
        └───────────────────────┘    └────────────────────────┘
```

## Application Components

### Web App (Next.js)

**Location:** `apps/web`
**Port:** 3000
**Purpose:** Public-facing marketing website

**Key Features:**
- Landing page with hero section
- Job search functionality
- Find Talent pages
- Theme toggle (light/dark mode)
- Responsive design

**Technology Stack:**
- Next.js 16 with App Router
- React 19
- Tailwind CSS + shadcn/ui
- TypeScript strict mode

### Admin App (Next.js)

**Location:** `apps/admin`
**Port:** 3002
**Purpose:** Admin dashboard for managing HR operations

**Key Features:**
- Firebase Authentication integration
- Protected routes with session validation
- Dashboard with analytics widgets
- User profile management
- 14 admin modules (Dashboard, Admin Panel, Jobs, People, etc.)
- RBAC-based UI access control

**Technology Stack:**
- Next.js 16 with App Router
- React 19
- Firebase Authentication client SDK
- Tailwind CSS + shadcn/ui
- TypeScript strict mode

**Authentication Flow:**
1. User signs in via Firebase Authentication
2. Firebase session cookie created and stored
3. Next.js middleware validates session on each request
4. User profile loaded from MongoDB via admin-api
5. RBAC permissions checked for route access

### Admin API (Fastify)

**Location:** `apps/admin-api`
**Port:** 3001
**Purpose:** RESTful API backend for authentication and data management

**Architecture Layers:**

#### 1. Routes Layer
- Defines API endpoints
- Request/response schemas (JSON Schema)
- OpenAPI documentation integration
- Route handlers delegate to services

**Example Routes:**
- `POST /api/auth/signup` - User registration
- `POST /api/auth/signin` - User authentication
- `POST /api/auth/signout` - Session termination
- `GET /api/users/:id` - Get user profile
- `PUT /api/users/:id` - Update user profile
- `GET /api/rbac/roles` - List RBAC roles (admin only)

#### 2. Middlewares
- **Authentication Middleware:** Validates Firebase session cookies
- **RBAC Middleware:** Checks user permissions for routes
- **Error Handling Middleware:** Standardized error responses
- **Logging Middleware:** Request/response logging

#### 3. Domain Layer
- **Value Objects:** Email, Password (with validation)
- **Entities:** User, UserProfile, Role, Permission
- **Business Logic:** Validation rules, business constraints

#### 4. Infrastructure Layer
- **MongoDB Repositories:** Data persistence abstractions
- **Firebase Admin Client:** Session validation
- **Logging Service:** Console (dev) / GCP Cloud Logging (prod)

**Technology Stack:**
- Fastify web framework
- Firebase Admin SDK
- MongoDB native driver
- OpenAPI 3.1 with Scalar
- TypeScript strict mode

## Data Architecture

### MongoDB Collections

#### users Collection
```typescript
{
  _id: ObjectId,
  firebaseUID: string,     // Firebase Authentication UID
  email: string,           // User email (unique)
  firstName: string,       // User first name
  lastName: string,        // User last name
  displayName: string,     // Derived from firstName + lastName
  avatarURL: string,       // Profile picture URL
  role: string,            // RBAC role reference
  metadata: {              // Extensible user metadata
    preferences: object,
    customFields: object
  },
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `firebaseUID` (unique)
- `email` (unique)
- `role`

#### rbac_roles Collection
```typescript
{
  _id: ObjectId,
  name: string,            // Role name (e.g., 'admin', 'user', 'guest')
  description: string,     // Role description
  permissions: string[],   // Array of permission IDs
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `name` (unique)

#### rbac_permissions Collection
```typescript
{
  _id: ObjectId,
  name: string,            // Permission name (e.g., 'users:write', 'jobs:read')
  entity: string,          // Entity type (users, jobs, people, etc.)
  action: string,          // Action type (read, write, list, delete)
  description: string,     // Permission description
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `name` (unique)
- `entity`, `action` (compound)

### Firebase Authentication

**Purpose:** User account management and session handling

**Features Used:**
- Email/password authentication
- Session cookies for server-side validation
- Built-in security (rate limiting, account lockout)
- User management APIs

**Session Flow:**
1. User authenticates with Firebase client SDK
2. Firebase returns ID token
3. Backend exchanges ID token for session cookie
4. Session cookie stored in browser (httpOnly, secure)
5. All requests include session cookie
6. Backend validates session cookie with Firebase Admin SDK

## Authentication & Authorization

### Authentication Flow

```
┌──────────┐                                    ┌──────────────┐
│  Client  │                                    │   Firebase   │
│  (Web/   │                                    │     Auth     │
│  Admin)  │                                    └──────────────┘
└────┬─────┘                                            │
     │                                                  │
     │  1. User submits email/password                 │
     ├─────────────────────────────────────────────────►
     │                                                  │
     │  2. Firebase validates credentials              │
     │     and returns ID token                        │
     ◄─────────────────────────────────────────────────┤
     │                                                  │
     │  3. Send ID token to admin-api                  │
     ├────────────────────►┌──────────────┐            │
     │                     │  Admin API   │            │
     │                     │  (Fastify)   │            │
     │                     └──────┬───────┘            │
     │                            │                    │
     │                            │  4. Verify ID token│
     │                            ├────────────────────►
     │                            │                    │
     │                            │  5. Token valid    │
     │                            ◄────────────────────┤
     │                            │                    │
     │  6. Create session cookie  │                    │
     ◄────────────────────────────┤                    │
     │                            │                    │
     │  7. Subsequent requests    │                    │
     │     include session cookie │                    │
     ├────────────────────────────►                    │
     │                            │                    │
     │                            │  8. Validate cookie│
     │                            ├────────────────────►
     │                            │                    │
     │                            │  9. Session valid  │
     │                            ◄────────────────────┤
     │                            │                    │
     │  10. Response with data    │                    │
     ◄────────────────────────────┤                    │
     │                            │                    │
```

### RBAC Authorization

**Permission Model:**
- **Users** have a **Role**
- **Roles** have multiple **Permissions**
- **Permissions** define actions on entities

**Permission Format:** `{entity}:{action}`

Examples:
- `users:read` - Can read user data
- `users:write` - Can create/update users
- `jobs:list` - Can list jobs
- `rbac:admin` - Can manage roles and permissions

**Built-in Roles:**

1. **admin**
   - All permissions
   - Can manage RBAC configuration
   - Can access all admin modules

2. **user**
   - Can view most entities
   - Can modify own profile
   - Limited access to admin features

3. **guest**
   - Read-only access
   - Cannot modify any data
   - Limited admin access

**Authorization Check Flow:**

```typescript
// In admin-api middleware
async function checkPermission(
  request: FastifyRequest,
  requiredPermission: string
): Promise<boolean> {
  // 1. Get user from validated session
  const user = request.user; // Set by auth middleware

  // 2. Load user's role from MongoDB
  const role = await rolesRepository.findByName(user.role);

  // 3. Check if role has required permission
  return role.permissions.includes(requiredPermission);
}
```

## Development Environment

### Docker Compose Services

**MongoDB:**
- Port: 27017
- Database: `auth-dev`
- Volume: `mongodb_data` (persisted)
- Health checks enabled

**Mongo Express:**
- Port: 8081
- Web-based MongoDB admin interface
- Useful for debugging data

**Firebase Emulator Suite:**
- Authentication Emulator
- Used for local development
- No cloud credentials needed

### Environment Configuration

Each application has `.env.sample` template:

**apps/web/.env.local:**
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
# ... other Firebase client config
```

**apps/admin/.env.local:**
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_API_URL=http://localhost:3001
# ... other Firebase client config
```

**apps/admin-api/.env.local:**
```
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/auth-dev
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY=...
# ... other Firebase Admin SDK config
LOG_LEVEL=debug
```

### Startup Process

**`./start-dev.sh` Script:**

1. Checks Docker availability
2. Starts MongoDB via Docker Compose
3. Waits for MongoDB health check (30s timeout)
4. Starts all apps in parallel:
   - `web` on port 3000
   - `admin` on port 3002
   - `admin-api` on port 3001
5. Traps Ctrl+C to gracefully shut down all services

## Testing Strategy

### Unit Tests (Jest)

**Location:** `*.spec.ts` files co-located with source

**Coverage Requirements:**
- All business logic must have unit tests (TDD)
- Domain value objects: 100% coverage
- Services and repositories: 100% coverage
- Utilities: 100% coverage

**Example:**
```typescript
// apps/admin-api/src/domain/value-objects/email.spec.ts
describe('Email', () => {
  it('should create valid email', () => {
    const result = Email.create('user@example.com');
    expect(result.success).toBe(true);
  });

  it('should reject invalid email format', () => {
    const result = Email.create('invalid-email');
    expect(result.success).toBe(false);
  });
});
```

### Component Tests (testcontainers)

**Location:** `apps/admin-api-component-tests`

**Purpose:** Test infrastructure integration (MongoDB, Firebase)

**Test Flow:**
1. Start Docker containers (MongoDB, Firebase Emulator)
2. Run tests against real services
3. Stop and clean up containers

**Example:**
```typescript
describe('User Repository Component Tests', () => {
  let mongoContainer: StartedMongoDBContainer;
  let mongoClient: MongoClient;

  beforeAll(async () => {
    // Start MongoDB container
    mongoContainer = await new MongoDBContainer().start();
    mongoClient = await MongoClient.connect(
      mongoContainer.getConnectionString()
    );
  });

  afterAll(async () => {
    await mongoClient.close();
    await mongoContainer.stop();
  });

  it('should create and retrieve user', async () => {
    // Test with real MongoDB
  });
});
```

### E2E Tests (Playwright)

**Location:** `apps/web-e2e`, `apps/admin-e2e`

**Purpose:** Test complete user flows through the UI

**Example Flows:**
- User registration → automatic sign-in → redirect to dashboard
- User login → dashboard access → sign out
- Protected route access → redirect to login if unauthenticated

## API Documentation

### OpenAPI 3.1 Specification

**Generated from:** Fastify route schemas
**UI:** Scalar (http://localhost:3001/docs)

**Features:**
- Interactive "Try It" functionality
- Request/response examples
- Schema validation
- Authentication testing

**Example Schema Definition:**
```typescript
// apps/admin-api/src/routes/auth.ts
fastify.post('/api/auth/signup', {
  schema: {
    body: {
      type: 'object',
      required: ['email', 'password', 'firstName', 'lastName'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 6 },
        firstName: { type: 'string', minLength: 1, maxLength: 50 },
        lastName: { type: 'string', minLength: 1, maxLength: 50 }
      }
    },
    response: {
      201: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          data: {
            type: 'object',
            properties: {
              uid: { type: 'string' },
              email: { type: 'string' }
            }
          }
        }
      }
    }
  }
}, async (request, reply) => {
  // Handler implementation
});
```

## Logging Architecture

### Development Logging

**Provider:** Console
**Format:** Human-readable text with colors

**Configuration:**
```typescript
const logger = {
  info: (msg: string, meta?: object) => console.log(`[INFO] ${msg}`, meta),
  error: (msg: string, meta?: object) => console.error(`[ERROR] ${msg}`, meta),
  warn: (msg: string, meta?: object) => console.warn(`[WARN] ${msg}`, meta),
  debug: (msg: string, meta?: object) => console.debug(`[DEBUG] ${msg}`, meta)
};
```

### Production Logging

**Provider:** GCP Cloud Logging
**Format:** Structured JSON

**Benefits:**
- Centralized log aggregation
- Advanced querying and filtering
- Log retention and archiving
- Integration with GCP monitoring

**Example Structured Log:**
```json
{
  "severity": "INFO",
  "timestamp": "2026-01-16T10:30:00.000Z",
  "message": "User signed in successfully",
  "userId": "abc123",
  "email": "user@example.com",
  "ipAddress": "192.168.1.1"
}
```

## Deployment Considerations

### Production Deployment (Future)

**Hosting Options:**
- **Next.js Apps:** Vercel, AWS Amplify, or self-hosted
- **Fastify API:** Cloud Run, ECS, or Kubernetes
- **MongoDB:** MongoDB Atlas (managed)
- **Firebase:** Firebase Production Project

**Environment Differences:**

| Aspect | Development | Production |
|--------|------------|------------|
| MongoDB | Docker local | MongoDB Atlas |
| Firebase | Emulator | Real project |
| Logging | Console | GCP Cloud Logging |
| Session Domain | `localhost` | `yourdomain.com` |
| HTTPS | Not required | Required |

## Security Considerations

### Session Security

- **httpOnly cookies:** Prevents XSS attacks
- **secure flag:** HTTPS only in production
- **sameSite:** CSRF protection
- **Short TTL:** Sessions expire (configurable)

### API Security

- All endpoints require authentication except `/api/auth/signup` and `/api/auth/signin`
- RBAC checks on all protected routes
- Input validation with JSON Schema
- Rate limiting (Firebase built-in)
- No stack traces exposed in production errors

### Database Security

- Connection strings in environment variables
- MongoDB authentication enabled
- Network isolation (Docker network)
- Regular backups (production)

## Performance Considerations

### Caching Strategy

- User profiles cached in session
- RBAC permissions cached per request
- MongoDB indexes on frequently queried fields

### Database Optimization

- Indexes on `firebaseUID`, `email`, `role`
- Compound indexes on permission lookups
- Connection pooling for MongoDB

### API Performance

- Fastify is one of the fastest Node.js frameworks
- Async/await throughout for non-blocking I/O
- Minimal middleware overhead
- OpenAPI docs generated at startup (not per-request)

## Monitoring & Observability

### Development Monitoring

- Console logs for debugging
- Mongo Express for database inspection
- Scalar API docs for API testing
- Browser DevTools for frontend debugging

### Production Monitoring (Future)

- GCP Cloud Logging for centralized logs
- APM tools (New Relic, Datadog, etc.)
- Uptime monitoring
- Error tracking (Sentry, etc.)
- Performance metrics (response times, error rates)

## Troubleshooting Guide

### Common Issues

**Issue:** MongoDB connection refused
**Solution:** Ensure Docker is running and MongoDB container is started (`npm run docker:up`)

**Issue:** Firebase authentication errors
**Solution:** Check `.env` files have correct Firebase configuration

**Issue:** Port already in use
**Solution:** Kill process on conflicting port or change port in `.env`

**Issue:** Session not persisted across apps
**Solution:** Verify `domain: 'localhost'` in session cookie configuration

**Issue:** Component tests failing
**Solution:** Ensure Docker has sufficient resources and testcontainers can start containers

---

**Last Updated:** 2026-01-16
**Version:** 1.0
