# Research: Firebase Authentication Flow with MongoDB Profile Storage

**Feature**: 001-firebase-auth-flow | **Date**: 2026-01-15

## Overview

This document captures research findings, technology choices, and best practices for implementing Firebase Authentication with MongoDB profile storage in an Nx monorepo. All technical decisions align with the project constitution and specification requirements.

## Technology Decisions

### 1. Firebase Admin SDK for Session Management

**Decision**: Use Firebase Admin SDK session cookies for authentication state shared across applications.

**Rationale**:
- **Built-in security**: Firebase handles token generation, validation, expiration, and rotation
- **Cross-domain compatibility**: Session cookies work across landing page, admin panel, and API servers under same domain
- **No custom JWT implementation**: Avoid reinventing authentication wheel with potential security flaws
- **Centralized validation**: Firebase Admin SDK provides server-side validation methods
- **Firebase Emulator support**: Local development without consuming production Firebase resources

**Alternatives considered**:
- **Custom JWT**: Rejected due to security complexity, need to implement refresh tokens, and maintenance burden
- **NextAuth.js**: Rejected because adds unnecessary abstraction layer and complicates multi-app session sharing
- **Passport.js**: Rejected as it's Express-focused and adds complexity for Fastify backend

**Best practices**:
- Session cookie `httpOnly: true` to prevent XSS attacks
- Session cookie `secure: true` in production (HTTPS only)
- Session cookie `sameSite: 'strict'` to prevent CSRF
- Session duration: 24 hours (configurable via environment variable)
- Validate session on every protected request (no client-side session trust)
- Use Firebase Admin SDK `verifySessionCookie()` for validation
- Implement session cookie refresh before expiration

**Implementation notes**:
```typescript
// admin-api/src/infrastructure/firebase/firebase-admin.ts
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const app = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  }),
});

export const auth = getAuth(app);

// Create session cookie after sign-in
export async function createSessionCookie(idToken: string): Promise<string> {
  const expiresIn = 60 * 60 * 24 * 1000; // 24 hours
  return await auth.createSessionCookie(idToken, { expiresIn });
}

// Validate session cookie on protected routes
export async function validateSessionCookie(sessionCookie: string) {
  return await auth.verifySessionCookie(sessionCookie, true);
}
```

---

### 2. MongoDB for User Profiles and RBAC

**Decision**: Use MongoDB with native driver for user profiles and RBAC configuration storage.

**Rationale**:
- **Document flexibility**: User profile metadata and RBAC permissions naturally map to JSON documents
- **Schema evolution**: Easy to add new profile fields or permission types without migrations
- **Performance**: Fast document retrieval by indexed firebaseUID
- **Atomic operations**: UpdateOne, FindOneAndUpdate for profile updates
- **Native TypeScript support**: Official MongoDB Node.js driver has excellent TypeScript types

**Alternatives considered**:
- **PostgreSQL**: Rejected because RBAC permissions (nested JSON) and extensible metadata are better suited to document model
- **Mongoose**: Rejected to avoid ORM overhead and schema rigidity; native driver provides sufficient type safety with TypeScript
- **Prisma**: Rejected for MongoDB due to limited MongoDB feature support and added abstraction layer

**Best practices**:
- **Connection pooling**: Single MongoClient instance shared across application
- **Indexes**: Compound indexes on frequently queried fields
  - `{ firebaseUID: 1 }` - unique index for user lookups
  - `{ email: 1 }` - unique index for email lookups
  - `{ role: 1 }` - index for RBAC role lookups
- **Validation**: MongoDB schema validation for data integrity
- **Transactions**: Use transactions for operations requiring atomicity (e.g., user registration creating Firebase + MongoDB records)
- **Projection**: Only fetch required fields to reduce network transfer
- **Error handling**: Wrap MongoDB operations in try-catch, handle connection failures gracefully

**Schema design**:
```typescript
// User Profile Collection
interface UserProfile {
  _id: ObjectId;
  firebaseUID: string;      // Indexed, unique
  email: string;            // Indexed, unique
  firstName: string;
  lastName: string;
  displayName: string;
  avatarURL: string;
  role: string;             // References RBAC role
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, unknown>; // Extensible
  status: 'active' | 'suspended' | 'deleted';
}

// RBAC Role Collection
interface RBACRole {
  _id: ObjectId;
  roleName: string;         // Unique: 'admin', 'user', 'guest'
  displayName: string;
  description: string;
  permissions: Array<{
    entity: string;         // 'users', 'profiles', 'jobs', etc.
    operations: ('read' | 'write' | 'list' | 'delete')[];
    conditions?: Record<string, unknown>; // Attribute-based constraints
  }>;
  createdAt: Date;
  updatedAt: Date;
}
```

**Implementation notes**:
```typescript
// admin-api/src/infrastructure/database/mongodb-connection.ts
import { MongoClient, Db } from 'mongodb';

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectToMongoDB(): Promise<Db> {
  if (db) return db;

  client = new MongoClient(process.env.MONGODB_URI!, {
    maxPoolSize: 10,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 5000,
  });

  await client.connect();
  db = client.db(process.env.MONGODB_DATABASE);

  // Create indexes
  await db.collection('users').createIndex({ firebaseUID: 1 }, { unique: true });
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('rbac_roles').createIndex({ roleName: 1 }, { unique: true });

  return db;
}

export async function disconnectFromMongoDB(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}
```

---

### 3. Fastify for Backend API

**Decision**: Use Fastify framework for admin-api backend application.

**Rationale**:
- **Performance**: Fastify is one of the fastest Node.js frameworks (benchmarks show 2-3x faster than Express)
- **TypeScript-first**: Excellent TypeScript support with schema-based type inference
- **Plugin architecture**: Clean separation of concerns with plugin system
- **Schema validation**: Built-in JSON Schema validation for request/response
- **OpenAPI support**: @fastify/swagger and @fastify/swagger-ui for OpenAPI generation
- **Low overhead**: Minimal abstraction, close to raw Node.js performance

**Alternatives considered**:
- **Express**: Rejected due to slower performance and weaker TypeScript support
- **NestJS**: Rejected to avoid heavy abstraction layer and Angular-like decorators
- **Hapi**: Rejected due to smaller ecosystem and more complex configuration

**Best practices**:
- **Plugin registration**: Organize routes, services, and middleware as Fastify plugins
- **Schema validation**: Define JSON schemas for all routes (input validation, type safety)
- **Error handling**: Centralized error handler plugin
- **CORS configuration**: Explicit origin whitelist, no wildcards in production
- **Rate limiting**: Use @fastify/rate-limit for API protection
- **Helmet integration**: Security headers via @fastify/helmet
- **Logging**: Use @fastify/logging with structured JSON logs
- **Graceful shutdown**: Handle SIGTERM/SIGINT signals properly

**Implementation notes**:
```typescript
// admin-api/src/main.ts
import Fastify from 'fastify';
import { fastifyHelmet } from '@fastify/helmet';
import { fastifyCors } from '@fastify/cors';
import { fastifyRateLimit } from '@fastify/rate-limit';

const server = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
  },
});

// Security plugins
await server.register(fastifyHelmet, {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
});

await server.register(fastifyCors, {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
});

await server.register(fastifyRateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

// Route plugins
await server.register(authRoutes, { prefix: '/api/auth' });
await server.register(usersRoutes, { prefix: '/api/users' });
await server.register(rbacRoutes, { prefix: '/api/rbac' });

// Graceful shutdown
const signals = ['SIGINT', 'SIGTERM'];
for (const signal of signals) {
  process.on(signal, async () => {
    await server.close();
    process.exit(0);
  });
}

await server.listen({ port: 3001, host: '0.0.0.0' });
```

---

### 4. OpenAPI 3.1 with Scalar for API Documentation

**Decision**: Use OpenAPI 3.1 specification with Scalar for interactive API documentation.

**Rationale**:
- **OpenAPI 3.1**: Industry standard for RESTful API documentation
- **Scalar**: Modern developer experience with beautiful dark-mode UI, powerful Try It functionality
- **TypeScript integration**: Generate TypeScript types from OpenAPI schema
- **Fastify compatibility**: @fastify/swagger generates OpenAPI spec from Fastify schemas
- **Developer productivity**: Try It feature allows testing endpoints directly in documentation

**Alternatives considered**:
- **Swagger UI**: Rejected due to outdated UI and less powerful Try It experience
- **Redoc**: Rejected because read-only (no Try It functionality), though excellent for static docs
- **Stoplight Elements**: Rejected due to larger bundle size and more complex setup

**Best practices**:
- **Schema-first**: Define OpenAPI schemas alongside Fastify route schemas
- **Examples**: Include realistic example requests and responses
- **Authentication**: Document Firebase session cookie requirement clearly
- **RBAC**: Document required permissions for each endpoint
- **Error responses**: Document all possible error codes (400, 401, 403, 500)
- **Versioning**: Include API version in base path (/api/v1/)

**Implementation notes**:
```typescript
// admin-api/src/infrastructure/http/openapi/openapi-spec.ts
import { fastifySwagger } from '@fastify/swagger';
import { fastifySwaggerUi } from '@fastify/swagger-ui';

await server.register(fastifySwagger, {
  openapi: {
    openapi: '3.1.0',
    info: {
      title: 'PeopleFlow Admin API',
      description: 'Authentication, user management, and RBAC API',
      version: '1.0.0',
    },
    servers: [
      { url: 'http://localhost:3001', description: 'Development' },
      { url: 'https://api.peopleflow.com', description: 'Production' },
    ],
    components: {
      securitySchemes: {
        sessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: 'session',
          description: 'Firebase Admin SDK session cookie',
        },
      },
    },
  },
});

// Scalar UI (instead of Swagger UI)
await server.register(fastifySwaggerUi, {
  routePrefix: '/docs',
  theme: {
    title: 'PeopleFlow Admin API',
  },
  uiConfig: {
    docExpansion: 'list',
    deepLinking: true,
  },
  transformSpecification: (swaggerObject) => {
    // Add Scalar-specific customizations
    return swaggerObject;
  },
});
```

---

### 5. testcontainers for Component Testing

**Decision**: Use testcontainers-node for managing MongoDB Docker containers in component tests.

**Rationale**:
- **Realistic testing**: Tests run against real MongoDB, not mocks
- **Automatic lifecycle**: Containers start/stop automatically with test suites
- **Isolation**: Each test suite gets clean MongoDB instance
- **CI/CD compatible**: Works in CI environments with Docker support
- **Same environment**: Dev, test, and prod use same MongoDB behavior

**Alternatives considered**:
- **mongodb-memory-server**: Rejected because it's slower to start and doesn't support all MongoDB features
- **Manual Docker setup**: Rejected because requires manual container management and cleanup
- **Mocked MongoDB**: Rejected because mocks don't catch database-specific bugs (queries, indexes, constraints)

**Best practices**:
- **Global setup**: Start container once per test suite, reuse for all tests
- **Database per test**: Create new database for each test, drop after test completes
- **Fixtures**: Seed test data consistently with fixture functions
- **Cleanup**: Ensure containers are stopped even if tests fail (try-finally blocks)
- **Timeout configuration**: Increase Jest timeout for Docker operations (60s+)
- **Parallel execution**: Use Jest --maxWorkers=1 to prevent container conflicts

**Implementation notes**:
```typescript
// admin-api-component-tests/src/helpers/mongodb-helper.ts
import { MongoDBContainer } from '@testcontainers/mongodb';
import { MongoClient, Db } from 'mongodb';

let container: MongoDBContainer;
let client: MongoClient;

export async function setupMongoDB(): Promise<Db> {
  // Start container (reuse if already running)
  if (!container) {
    container = await new MongoDBContainer('mongo:7').start();
  }

  // Connect
  const uri = container.getConnectionString();
  client = new MongoClient(uri);
  await client.connect();

  const db = client.db('test');

  // Create indexes
  await db.collection('users').createIndex({ firebaseUID: 1 }, { unique: true });
  await db.collection('rbac_roles').createIndex({ roleName: 1 }, { unique: true });

  return db;
}

export async function teardownMongoDB(): Promise<void> {
  if (client) {
    await client.close();
  }
  if (container) {
    await container.stop();
  }
}

export async function clearDatabase(db: Db): Promise<void> {
  const collections = await db.listCollections().toArray();
  for (const collection of collections) {
    await db.collection(collection.name).deleteMany({});
  }
}
```

---

### 6. GCP Cloud Logging for Structured Logging

**Decision**: Use @google-cloud/logging for structured event logging.

**Rationale**:
- **Structured logs**: JSON format with metadata (timestamp, user ID, IP, severity)
- **Queryable**: GCP Log Explorer enables complex queries and filtering
- **Retention**: Configurable log retention policies
- **Integration**: Works with GCP monitoring, alerting, and error reporting
- **Performance**: Async logging doesn't block request processing

**Alternatives considered**:
- **Winston**: Rejected because GCP Cloud Logging provides better integration with GCP infrastructure
- **Pino**: Rejected for same reason, though Pino is excellent for non-GCP environments
- **Console.log**: Rejected because unstructured, not queryable, no metadata

**Best practices**:
- **Severity levels**: ERROR (failures), WARN (suspicious activity), INFO (success events), DEBUG (detailed traces)
- **Structured data**: Include userId, requestId, ipAddress, userAgent, duration
- **Sanitize**: Never log passwords, session tokens, or sensitive PII
- **Sampling**: Consider sampling high-volume events to control costs
- **Labels**: Use resource labels for filtering by environment, service, version

**Implementation notes**:
```typescript
// admin-api/src/infrastructure/logging/gcp-logger.ts
import { Logging } from '@google-cloud/logging';

const logging = new Logging({
  projectId: process.env.GCP_PROJECT_ID,
});

const log = logging.log('peopleflow-admin-api');

export interface LogEntry {
  severity: 'ERROR' | 'WARNING' | 'INFO' | 'DEBUG';
  message: string;
  userId?: string;
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
  duration?: number;
  error?: Error;
}

export async function logEvent(entry: LogEntry): Promise<void> {
  const metadata = {
    severity: entry.severity,
    resource: {
      type: 'global',
    },
  };

  const data = {
    message: entry.message,
    userId: entry.userId,
    requestId: entry.requestId,
    ipAddress: entry.ipAddress,
    userAgent: entry.userAgent,
    duration: entry.duration,
    error: entry.error?.stack,
    timestamp: new Date().toISOString(),
  };

  const logEntry = log.entry(metadata, data);
  await log.write(logEntry);
}
```

---

### 7. Next.js 16 App Router Patterns

**Decision**: Use Next.js 16 App Router with server components by default.

**Rationale**:
- **Performance**: Server components reduce client bundle size
- **SEO**: Server-side rendering improves search engine indexing
- **Simplicity**: No need for separate API routes for data fetching
- **Streaming**: Suspense and streaming improve perceived performance
- **File-based routing**: Intuitive route structure in app/ directory

**Best practices**:
- **Server components default**: Only add 'use client' when necessary (forms, interactivity)
- **Route groups**: Use (auth) route group for sign-in/sign-up pages
- **Layout composition**: Shared layouts for consistent nav/footer
- **Loading states**: Use loading.tsx for streaming suspense
- **Error boundaries**: Use error.tsx for error handling
- **Metadata**: Define metadata for SEO in layout/page files
- **Dynamic routes**: Use [id] for dynamic segments

**Implementation notes**:
```text
apps/web/src/app/
├── (auth)/
│   ├── sign-in/
│   │   └── page.tsx         # Server component
│   ├── sign-up/
│   │   └── page.tsx         # Server component
│   └── layout.tsx            # Auth layout (no nav)
├── layout.tsx                # Root layout
├── page.tsx                  # Landing page (server component)
└── loading.tsx               # Global loading state
```

---

### 8. Clean Architecture Implementation

**Decision**: Enforce Clean Architecture in admin-api with strict layer separation.

**Rationale**:
- **Testability**: Domain logic testable without database or HTTP
- **Maintainability**: Clear boundaries reduce coupling
- **Flexibility**: Easy to swap infrastructure (e.g., MongoDB → PostgreSQL)
- **Team collaboration**: Clear ownership of layers

**Layer responsibilities**:
- **Domain**: Pure business logic (entities, value objects, validators, result types)
- **Application**: Use cases, orchestration, DTOs, facades
- **Infrastructure**: MongoDB, Firebase, GCP, Fastify routes, middleware

**Dependency rule**: Infrastructure → Application → Domain (dependencies point inward)

**Implementation notes**:
```text
admin-api/src/
├── domain/
│   ├── entities/           # Core business entities
│   ├── value-objects/      # Immutable value types (Email, Password)
│   ├── repositories/       # Repository interfaces (NOT implementations)
│   └── types/              # Domain types (Result, DomainError)
├── application/
│   ├── services/           # Business logic orchestration
│   ├── dtos/               # Data transfer objects
│   └── facades/            # Facade pattern for complex operations
└── infrastructure/
    ├── database/           # MongoDB repository implementations
    ├── firebase/           # Firebase Admin SDK integration
    ├── logging/            # GCP Cloud Logging implementation
    └── http/               # Fastify routes, middleware
```

---

## Dependencies and Versions

### Core Dependencies
```json
{
  "dependencies": {
    "firebase-admin": "^12.0.0",
    "mongodb": "^6.3.0",
    "fastify": "^4.25.0",
    "@fastify/swagger": "^8.14.0",
    "@fastify/swagger-ui": "^2.1.0",
    "@fastify/helmet": "^11.1.1",
    "@fastify/cors": "^8.5.0",
    "@fastify/rate-limit": "^9.1.0",
    "@google-cloud/logging": "^11.0.0",
    "next": "~16.0.1",
    "react": "^19.0.0"
  },
  "devDependencies": {
    "@testcontainers/mongodb": "^10.5.0",
    "testcontainers": "^10.5.0",
    "@types/node": "20.19.9",
    "typescript": "~5.9.2",
    "jest": "^30.0.2",
    "@playwright/test": "^1.36.0"
  }
}
```

### Version constraints
- **TypeScript**: 5.9.x (strict mode enabled)
- **Node.js**: 20.x LTS (stable, long-term support)
- **MongoDB**: 7.x (latest stable, supports transactions)
- **Next.js**: 16.0.x (App Router stable)
- **React**: 19.x (latest stable)

---

## Development Environment Setup

### Prerequisites
- Node.js 20.x LTS
- Docker Desktop (for MongoDB and Firebase Emulator)
- Firebase CLI (`npm install -g firebase-tools`)
- GCP account with Cloud Logging enabled (production)

### Local development stack
1. **Firebase Emulator**: `firebase emulators:start --only auth`
2. **MongoDB Docker**: `docker run -d -p 27017:27017 mongo:7`
3. **Admin API**: `npx nx serve admin-api`
4. **Web app**: `npx nx serve web`
5. **Admin app**: `npx nx serve admin`

### Environment variables
```env
# Firebase
FIREBASE_PROJECT_ID=peopleflow-dev
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# MongoDB
MONGODB_URI=mongodb://localhost:27017
MONGODB_DATABASE=peopleflow

# GCP
GCP_PROJECT_ID=peopleflow-production

# API
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
LOG_LEVEL=debug
```

---

## Security Considerations

### Authentication flow security
1. **HTTPS only**: Production MUST use HTTPS for all communication
2. **HttpOnly cookies**: Session cookies MUST have httpOnly flag (prevent XSS)
3. **Secure cookies**: Session cookies MUST have secure flag in production
4. **SameSite strict**: Session cookies MUST have sameSite=strict (prevent CSRF)
5. **Token rotation**: Session cookies expire after 24 hours, require re-authentication
6. **Rate limiting**: Firebase handles account lockout, API has rate limiting (100 req/min)

### Input validation
- **Email**: RFC 5322 validation (regex + type check)
- **Name**: Alphabetic + spaces + hyphens + apostrophes, 1-50 chars
- **Password**: 8+ chars, uppercase, lowercase, number, special char
- **Sanitization**: Escape HTML entities before rendering user input

### Database security
- **Parameterized queries**: Always use MongoDB query builders (never string concatenation)
- **Least privilege**: MongoDB user has only necessary permissions
- **Connection encryption**: Use TLS for MongoDB connections in production
- **Backup**: Regular automated backups with point-in-time recovery

---

## Performance Optimization

### API performance targets
- **Sign-in**: <10 seconds end-to-end (spec requirement)
- **Profile retrieval**: <200ms p95 (spec requirement)
- **RBAC check**: <50ms p99 (spec requirement)
- **Concurrent users**: 100 without degradation (spec requirement)

### Optimization strategies
1. **MongoDB indexes**: Compound indexes on firebaseUID, email, role
2. **Connection pooling**: Reuse MongoDB connections (min: 2, max: 10)
3. **Projection**: Fetch only required fields from MongoDB
4. **Parallel operations**: Use Promise.all() for independent operations
5. **Caching**: Consider Redis for RBAC permission lookups (Phase 2 optimization)

### Monitoring
- **GCP Monitoring**: Track API latency, error rates, throughput
- **MongoDB Atlas**: Monitor slow queries, index usage
- **Firebase Console**: Track authentication success/failure rates

---

## Summary

All technology choices documented with rationale, alternatives, and best practices. No open questions or NEEDS CLARIFICATION items remain. Ready to proceed to Phase 1: Design & Contracts.

**Key decisions**:
1. Firebase Admin SDK session cookies (security, cross-app compatibility)
2. MongoDB native driver (flexibility, performance)
3. Fastify backend (performance, TypeScript support)
4. OpenAPI 3.1 + Scalar (developer experience)
5. testcontainers (realistic component testing)
6. GCP Cloud Logging (structured, queryable logs)
7. Next.js 16 App Router (performance, SEO)
8. Clean Architecture (testability, maintainability)
