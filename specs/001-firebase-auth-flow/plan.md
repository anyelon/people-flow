# Implementation Plan: Firebase Authentication Flow with MongoDB Profile Storage

**Branch**: `001-firebase-auth-flow` | **Date**: 2026-01-15 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-firebase-auth-flow/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement comprehensive Firebase Authentication system with MongoDB profile storage, RBAC permissions, and component testing. System provides email/password authentication with session cookies shared across landing page, admin panel, and API servers. Backend implemented as separate Fastify application (admin-api on port 3001) with OpenAPI documentation auto-generated via Scalar. Component tests run against real MongoDB Docker containers for realistic validation.

**Updated (2026-01-15)**: Implementation clarifications incorporated - Firebase Emulator + MongoDB Docker for local development, admin-api serves admin frontend on port 3001, console logging in development mode, TDD for unit tests with component tests after implementation, OpenAPI auto-generated from Fastify schemas.

**Updated (2026-01-16)**: Validation architecture decision - Zod schemas in shared libs/ directory (libs/validation/) for reuse across all apps. NON-NEGOTIABLE: No validation code in app folders, always in shared libraries.

## Technical Context

**Language/Version**: TypeScript 5.9
**Primary Dependencies**: Firebase Admin SDK, MongoDB driver, Fastify, Next.js 16, React 19, Zod (validation), Console logging (dev) / GCP Cloud Logging SDK (prod), Scalar (OpenAPI docs), testcontainers (component testing)
**Storage**: MongoDB for user profiles and RBAC configuration, Firebase Authentication for user accounts and session management
**Validation**: Zod schemas for all input validation (frontend forms, API requests, domain value objects) with single source of truth
**Testing**: Jest for unit tests (TDD red-green-refactor), Jest + testcontainers + MongoDB Docker for component tests (written after implementation), Playwright for E2E tests
**Target Platform**: Web applications (Next.js for web/admin frontends, Fastify for admin-api backend), Docker containers for local development (Firebase Emulator + MongoDB) and testing
**Project Type**: Multi-app monorepo (web, admin, admin-api, admin-api-component-tests)
**Performance Goals**: Profile retrieval <200ms p95, sign-in <10s, 100 concurrent users without degradation, RBAC checks <50ms p99, component test suite <5min in CI
**Constraints**: Session synchronization across apps via Firebase session cookies (`domain: 'localhost'` in dev), 80% minimum test coverage (90% target), no frontend code in backend, zero React dependencies in lib/ folders, admin-api serves admin static files on port 3001
**Scale/Scope**: 4 applications, 7 user stories, 54 functional requirements, 24 success criteria, 3 initial RBAC roles (admin, user, guest) with generic RBAC system extensible for future entities

**Environment Setup (Updated)**:
- **Local Development**: Firebase Emulator Suite + MongoDB Docker (fully offline, no cloud credentials required)
- **Configuration**: Each app has `.env.local` file (web, admin, admin-api) with `.env.sample` templates
- **Session Cookies**: `domain: 'localhost'` for cross-app sharing during development
- **Logging**: Console logs with structured format in development, GCP Cloud Logging in production only
- **OpenAPI**: Auto-generated from Fastify route schemas using `@fastify/swagger`
- **Testing Strategy**: TDD (red-green-refactor) for unit tests mandatory, component tests written after working implementation
- **Migration**: Clean break from existing localStorage auth - no data migration

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Monorepo Organization ✅
- **apps/web**: Landing page Next.js application
- **apps/admin**: Admin panel Next.js application (static files served by admin-api in production)
- **apps/admin-api**: Backend Fastify application (isolated, no frontend code)
- **apps/admin-api-component-tests**: Component testing project (separate from admin-api)
- **libs/validation**: Shared Zod validation schemas (NON-NEGOTIABLE: all validation in libs/, never in apps/)
- **libs/shared**: Shared types, utilities, constants across all apps
- Clear single purpose for each application
- Follows Nx conventions for apps/ and libs/ directories
- Independently buildable and testable

### II. Type Safety First ✅
- TypeScript 5.9 with strict mode enabled
- All public APIs explicitly typed
- No `any` types except documented external library limitations
- Firebase Admin SDK types, MongoDB driver types, Fastify types

### III. Test-Driven Development ✅
- TDD mandatory for all business logic
- Red-Green-Refactor cycle enforced
- 80% minimum coverage, 90% target
- Component tests validate behavior against real MongoDB (not mocks)
- Behavior-driven testing through public APIs
- **Updated**: Unit tests follow TDD strictly, component tests written after implementation works

### IV. Component Architecture ✅
- Server components by default (Next.js App Router)
- Client components only when necessary ('use client' directive)
- Business logic extracted to lib/ folders (zero React dependencies)
- Self-contained components managing own state and side effects
- Props explicitly typed with React.ComponentPropsWithoutRef

### V. Styling Discipline ✅
- Tailwind CSS utility classes for all styling
- shadcn/ui components for UI primitives
- cn() utility for conditional class merging
- No component-specific CSS files

### VI. Nx Task Conventions ✅
- All tasks executable via Nx commands
- Task inference from plugins preferred
- Affected commands for efficient CI/CD
- Nx generators for creating apps/libraries

### VII. API Routes & Data Fetching ✅
- Admin-api uses Fastify route handlers (not Next.js API routes)
- Proper HTTP status codes and TypeScript types
- Server-side data fetching in Next.js server components
- RESTful HTTP APIs for frontend-backend communication

### VIII. Clean Architecture ✅
- **Domain Layer**: User entity, validator, RBAC types, result types (admin-api/src/domain/)
- **Application Layer**: User facade, authentication service, RBAC service, DTOs (admin-api/src/application/)
- **Infrastructure Layer**: MongoDB repository, Firebase Admin SDK integration, logging (console/GCP), Fastify routes (admin-api/src/infrastructure/)
- Dependencies point inward: Infrastructure → Application → Domain
- Repository pattern for data access
- DTO pattern for API requests/responses (never expose domain entities)

### IX. Functional Programming ✅
- Immutable data structures (spread operators, no push())
- Pure functions for business logic
- Composition for code reuse
- Array functional methods when logic is simple

### X. lib/ Folder Organization ✅
- **admin-api/src/lib/**: Validation, formatters, utilities (zero React dependencies)
- **web/src/lib/**: Business logic for landing page
- **admin/src/lib/**: Business logic for admin panel
- No React hooks, components, or JSX in lib/ folders
- Component-local utils.ts for single-component logic

### XI. Accessibility (WCAG 2.2 AA) ✅
- Keyboard operable sign-in/sign-up/sign-out flows
- Form labels with htmlFor, error messages with aria-invalid + aria-describedby
- Focus indicators with :focus-visible
- Semantic HTML (no div onClick)
- Skip links for keyboard navigation
- Touch targets 44×44px minimum

### XII. Security ✅
- Input validation: email, firstName, lastName, password (client and server)
- Firebase Authentication handles rate limiting and account lockout
- Session cookies validated on every protected request
- Environment variables for all secrets (Firebase config, MongoDB connection)
- CORS configured explicitly (no wildcard in production)
- No stack traces in production API responses
- Parameterized queries for MongoDB operations

### XIII. Code Style Standards ✅
- camelCase functions, PascalCase types, kebab-case files
- Single quotes for strings, double quotes for JSX attributes
- Early returns and guard clauses (no nested if/else)
- Self-documenting code with clear names
- JSDoc for public APIs

## Project Structure

### Documentation (this feature)

```text
specs/001-firebase-auth-flow/
├── spec.md              # Feature specification (updated with clarifications)
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   ├── openapi.yaml    # OpenAPI 3.1 specification
│   └── types.ts        # Shared TypeScript types
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
libs/                              # Shared libraries (reusable across all apps)
├── validation/                    # Zod validation schemas (NON-NEGOTIABLE: all validation here)
│   ├── src/
│   │   ├── lib/
│   │   │   ├── schemas/
│   │   │   │   ├── auth.schemas.ts         # Email, password, name Zod schemas
│   │   │   │   ├── auth.schemas.spec.ts    # Schema validation tests
│   │   │   │   ├── user.schemas.ts         # User entity schemas
│   │   │   │   └── rbac.schemas.ts         # RBAC schemas
│   │   │   └── index.ts                    # Public API exports
│   │   └── index.ts                        # Library entry point
│   ├── jest.config.ts
│   ├── tsconfig.json
│   ├── tsconfig.lib.json
│   └── project.json
│
├── shared/                        # Shared utilities, types, constants
│   ├── src/
│   │   ├── lib/
│   │   │   ├── types/
│   │   │   │   └── result.ts               # Result type for error handling
│   │   │   ├── utils/
│   │   │   └── constants/
│   │   └── index.ts
│   ├── jest.config.ts
│   └── tsconfig.json
│
apps/
├── web/                           # Landing page Next.js application
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/           # Auth route group
│   │   │   │   ├── sign-in/
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   └── components/
│   │   │   │   ├── sign-up/
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   └── components/
│   │   │   │   └── layout.tsx
│   │   │   └── page.tsx          # Landing page
│   │   ├── components/           # Shared web components
│   │   │   └── ui/               # shadcn/ui components
│   │   ├── lib/                  # Business logic (zero React dependencies)
│   │   │   ├── api-client/
│   │   │   │   ├── auth-client.ts
│   │   │   │   └── auth-client.spec.ts
│   │   │   └── utils.ts          # cn() helper
│   │   │   # NOTE: Validation schemas are in libs/validation, not here!
│   │   ├── __tests__/            # Test utilities
│   │   │   └── fixtures.ts
│   │   └── .env.sample           # Environment variable template
│   ├── jest.config.ts
│   └── .env.local                # Local environment config (gitignored)
│
├── admin/                         # Admin panel Next.js application
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/           # Auth route group (reuse from web)
│   │   │   ├── dashboard/
│   │   │   │   ├── page.tsx
│   │   │   │   └── components/
│   │   │   ├── rbac/             # RBAC management module
│   │   │   │   ├── page.tsx
│   │   │   │   └── components/
│   │   │   │       └── PermissionsMatrix/
│   │   │   └── layout.tsx        # Admin layout with nav
│   │   ├── components/           # Shared admin components
│   │   │   └── ui/               # shadcn/ui components
│   │   ├── lib/                  # Business logic (zero React dependencies)
│   │   │   ├── api-client/
│   │   │   │   ├── admin-client.ts
│   │   │   │   ├── rbac-client.ts
│   │   │   │   └── users-client.ts
│   │   │   └── utils.ts
│   │   ├── __tests__/
│   │   └── .env.sample           # Environment variable template
│   ├── jest.config.ts
│   └── .env.local                # Local environment config (gitignored)
│
├── admin-api/                     # Backend Fastify application (PORT 3001)
│   ├── src/
│   │   ├── domain/               # Core business logic (Clean Architecture)
│   │   │   ├── entities/
│   │   │   │   ├── user.entity.ts
│   │   │   │   ├── user.entity.spec.ts
│   │   │   │   ├── rbac-role.entity.ts
│   │   │   │   └── rbac-role.entity.spec.ts
│   │   │   ├── repositories/
│   │   │   │   ├── user-repository.interface.ts
│   │   │   │   └── rbac-repository.interface.ts
│   │   │   # NOTE: Validation schemas are in libs/validation, entities import from there!
│   │   ├── application/          # Use cases and orchestration
│   │   │   ├── services/
│   │   │   │   ├── auth-service.ts
│   │   │   │   ├── auth-service.spec.ts
│   │   │   │   ├── user-service.ts
│   │   │   │   ├── user-service.spec.ts
│   │   │   │   ├── rbac-service.ts
│   │   │   │   └── rbac-service.spec.ts
│   │   │   ├── dtos/
│   │   │   │   ├── sign-up.dto.ts
│   │   │   │   ├── sign-in.dto.ts
│   │   │   │   ├── user-profile.dto.ts
│   │   │   │   └── rbac-role.dto.ts
│   │   │   └── facades/
│   │   │       ├── auth-facade.ts
│   │   │       └── auth-facade.spec.ts
│   │   ├── infrastructure/       # External systems integration
│   │   │   ├── database/
│   │   │   │   ├── mongodb-connection.ts
│   │   │   │   ├── user-repository.ts
│   │   │   │   ├── user-repository.spec.ts
│   │   │   │   ├── rbac-repository.ts
│   │   │   │   └── rbac-repository.spec.ts
│   │   │   ├── firebase/
│   │   │   │   ├── firebase-admin.ts
│   │   │   │   ├── session-validator.ts
│   │   │   │   └── session-validator.spec.ts
│   │   │   ├── logging/
│   │   │   │   ├── console-logger.ts    # Development logging
│   │   │   │   ├── gcp-logger.ts        # Production logging
│   │   │   │   └── logger.interface.ts  # Abstraction
│   │   │   └── http/
│   │   │       ├── routes/
│   │   │       │   ├── auth.routes.ts
│   │   │       │   ├── users.routes.ts
│   │   │       │   └── rbac.routes.ts
│   │   │       ├── middlewares/
│   │   │       │   ├── auth-middleware.ts
│   │   │       │   ├── rbac-middleware.ts
│   │   │       │   └── error-handler.ts
│   │   │       └── openapi/
│   │   │           ├── openapi-spec.ts      # Auto-generated from schemas
│   │   │           └── scalar-config.ts
│   │   ├── lib/                  # Utilities (zero React dependencies)
│   │   │   ├── validation/
│   │   │   ├── formatters/
│   │   │   └── constants.ts
│   │   ├── __tests__/            # Test utilities
│   │   │   ├── fixtures/
│   │   │   └── test-helpers.ts
│   │   ├── main.ts               # Fastify server entry point
│   │   └── .env.sample           # Environment variable template
│   ├── jest.config.ts
│   ├── tsconfig.json
│   └── .env.local                # Local environment config (gitignored)
│
└── admin-api-component-tests/    # Component testing project
    ├── src/
    │   ├── helpers/
    │   │   ├── docker-helper.ts
    │   │   ├── mongodb-helper.ts
    │   │   ├── firebase-emulator-helper.ts
    │   │   └── test-server.ts
    │   ├── fixtures/
    │   │   ├── users.fixture.ts
    │   │   ├── roles.fixture.ts
    │   │   └── permissions.fixture.ts
    │   └── tests/
    │       ├── auth.component.spec.ts
    │       ├── users.component.spec.ts
    │       ├── rbac.component.spec.ts
    │       └── session.component.spec.ts
    ├── jest.config.ts
    └── tsconfig.json
```

**Structure Decision**: Multi-app monorepo structure selected because:
1. **apps/web** and **apps/admin** are separate Next.js applications with distinct user audiences and requirements
2. **apps/admin-api** is backend Fastify application isolated from frontends (constitution requirement: no frontend code in backend). Serves admin static files on port 3001 in production.
3. **apps/admin-api-component-tests** is separate testing project following web/web-e2e pattern for component testing with Docker
4. Clean Architecture enforced within admin-api: domain/ (entities, value objects), application/ (services, DTOs), infrastructure/ (database, Firebase, HTTP routes)
5. Business logic in lib/ folders with zero React dependencies
6. Each app independently buildable, testable, and deployable via Nx targets
7. **Updated**: Logging abstraction allows console logging in development, GCP Cloud Logging in production without code changes

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations. All constitution principles satisfied:
- 4 applications justified: web (landing), admin (panel served by admin-api in prod), admin-api (backend + static file server on port 3001), admin-api-component-tests (testing)
- Clean Architecture appropriate for complex authentication/authorization domain
- Repository pattern justified for database abstraction and testability
- Multi-app structure aligns with separation of concerns and independent deployment
- **Updated**: Logging abstraction and environment-specific configuration (Firebase Emulator vs production, console vs GCP logging) add minimal justified complexity for development experience and production requirements

## Implementation Clarifications (2026-01-15 and 2026-01-16)

The following decisions were made during implementation planning to resolve ambiguities:

1. **Development Environment**: Firebase Emulator Suite + MongoDB Docker for fully offline local development
2. **Admin-API Configuration**: Port 3001, serves both API endpoints and admin static files (single server deployment)
3. **Session Cookie Domain**: `domain: 'localhost'` for local development cross-app sharing
4. **Environment Variables**: Per-app `.env.local` files with `.env.sample` templates following Next.js conventions
5. **RBAC Scope**: Generic RBAC system with users/profiles/rbac_roles fully implemented, extensible for future entities (jobs, people, etc.)
6. **Logging Strategy**: Console logging with structured format in development, GCP Cloud Logging SDK in production only
7. **Password Reset**: Deferred to Phase 10 (polish), focus MVP on core auth flows first
8. **Migration from localStorage**: Clean break, remove existing auth entirely (temporary/insecure)
9. **Testing Strategy**: TDD (red-green-refactor) for unit tests mandatory, component tests written after working implementation
10. **OpenAPI Documentation**: Auto-generated from Fastify route schemas using `@fastify/swagger` for accuracy and maintainability
11. **Validation Library**: Zod for all validation (frontend forms, API requests, domain value objects) with single source of truth for validation logic and TypeScript types. **NON-NEGOTIABLE**: All validation schemas MUST be in `libs/validation/` shared library, never in app folders. This ensures reusability across all apps from day one, even if initially used by only one app. Apps import schemas via `@my-workspace/validation`. **(2026-01-16)**

These clarifications are documented in `spec.md` under "Session 2026-01-15 (Implementation Planning)" and "Session 2026-01-16 (Validation Library)" sections.
