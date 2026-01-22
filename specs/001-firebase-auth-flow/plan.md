# Implementation Plan: Firebase Authentication Flow with MongoDB Profile Storage

**Branch**: `001-firebase-auth-flow` | **Date**: 2026-01-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-firebase-auth-flow/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement complete authentication system using Firebase Authentication for user identity management and MongoDB for profile storage. Core features include sign-up/sign-in/sign-out flows, session management with Firebase Admin SDK session cookies shared across applications, MongoDB-backed user profiles with RBAC (role-based access control), protected routes and API endpoints, and comprehensive event logging to GCP Cloud Logging. Technical approach emphasizes TDD with Jest unit tests, Playwright E2E tests, testcontainers for component testing, Zod validation schemas in shared libraries, and local development using Docker Compose (MongoDB) and Firebase Emulator Suite.

## Technical Context

**Language/Version**: TypeScript 5.9 (strict mode enforced)
**Primary Dependencies**: Next.js 16 (React 19), Fastify, Firebase Admin SDK, MongoDB native driver, Zod, Tailwind CSS 3, shadcn/ui
**Storage**: MongoDB (native driver, Docker Compose for local dev), Firebase Authentication (session cookies)
**Testing**: Jest (unit tests), Playwright (E2E), testcontainers (component tests with MongoDB/Firebase Emulator)
**Target Platform**: Web (Chrome/Firefox/Safari), Node.js 18+ (backend)
**Project Type**: Web monorepo (Next.js frontend apps + Fastify backend API)
**Performance Goals**: <200ms p95 API response time, <2s page load, 60 fps UI interactions
**Constraints**: Firebase session cookies shared across localhost ports (domain: 'localhost'), MongoDB native driver (no Mongoose), TDD mandatory for all business logic, strict TypeScript mode enforced
**Scale/Scope**: MVP authentication system (sign-up, sign-in, sign-out, RBAC), 3 apps (web, admin, admin-api), ~15-20 API endpoints, 7 user stories

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                           | Compliance | Notes                                                                                                                                                                       |
| ----------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I. Monorepo Organization**        | ✅ PASS    | Apps in `apps/` (web, admin, admin-api, admin-api-component-tests), shared libs in `libs/validation`. Clear single purpose per project. All independently buildable via Nx. |
| **II. Type Safety First**           | ✅ PASS    | TypeScript 5.9 strict mode enforced. No `any` types. All public APIs explicitly typed.                                                                                      |
| **III. Test-Driven Development**    | ✅ PASS    | Red-Green-Refactor cycle mandatory. Jest unit tests, Playwright E2E, testcontainers component tests. Target: 90% coverage, minimum 80%.                                     |
| **IV. Component Architecture**      | ✅ PASS    | Server components by default, `'use client'` only when necessary. shadcn/ui components in shared location. Business logic in `lib/` folders.                                |
| **V. Styling Discipline**           | ✅ PASS    | Tailwind CSS for all styling. No component-specific CSS files. shadcn/ui customized via source edits.                                                                       |
| **VI. Nx Task Conventions**         | ✅ PASS    | All tasks via Nx commands. Plugin-based task inference. Affected commands for validation.                                                                                   |
| **VII. API Routes & Data Fetching** | ✅ PASS    | Fastify route handlers in admin-api. Next.js App Router for frontend. TypeScript for request/response types.                                                                |
| **VIII. Clean Architecture**        | ✅ PASS    | Domain (entities, value objects), Application (facades, DTOs), Infrastructure (repositories, DB). Repository pattern for data access. Feature-based grouping.               |
| **IX. Functional Programming**      | ✅ PASS    | Immutable data structures. Pure functions. Composition over inheritance.                                                                                                    |
| **X. lib/ Folder Organization**     | ✅ PASS    | Validation logic in `libs/validation`. Zero React dependencies in `lib/`. Hooks in `hooks/` or co-located with components.                                                  |
| **XI. Accessibility (WCAG 2.2 AA)** | ✅ PASS    | Keyboard navigation, contrast ratios, semantic HTML, ARIA attributes. shadcn/ui components are accessible.                                                                  |
| **XII. Security**                   | ✅ PASS    | Zod validation for all input. Secrets via environment variables. Firebase Admin SDK for session validation. Parameterized MongoDB queries.                                  |
| **XIII. Code Style Standards**      | ✅ PASS    | TypeScript naming conventions. Single quotes for strings, double quotes for JSX. No comments (self-documenting code). Guard clauses and early returns.                      |

**Constitution Violations**: None

**Justifications Required**: None - feature fully complies with all constitution principles.

## Project Structure

### Documentation (this feature)

```text
specs/001-firebase-auth-flow/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
├── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
├── checklists/          # Feature-specific checklists
│   ├── ux.md           # UX/UI checklist
│   ├── test.md         # Testing checklist
│   └── security.md     # Security checklist
└── PHASE-8-STATUS.md   # Implementation status tracking
```

### Source Code (repository root)

**Nx Monorepo Structure** (Web application with separate backend API):

```text
apps/
├── web/                 # Next.js 16 marketing website (localhost:3000)
│   ├── src/
│   │   ├── app/        # Next.js App Router
│   │   ├── components/ # React components
│   │   └── lib/        # Business logic utilities
│   └── specs/          # Jest tests
│
├── admin/              # Next.js 16 admin dashboard (localhost:3001)
│   ├── src/
│   │   ├── app/        # App Router (auth pages, dashboard, profile, RBAC)
│   │   ├── components/ # UI components (forms, tables, navigation)
│   │   ├── lib/        # API clients, utilities, auth helpers
│   │   └── hooks/      # React hooks (useAuth, useProfile, useRBAC)
│   └── specs/          # Jest unit tests
│
├── admin-api/          # Fastify REST API backend (localhost:3002)
│   ├── src/
│   │   ├── domain/     # Domain layer (entities, value objects, validators)
│   │   ├── application/ # Application layer (facades, DTOs, use cases)
│   │   ├── infrastructure/ # Infrastructure (repositories, DB, middleware)
│   │   ├── routes/     # Fastify route handlers (auth, users, profiles, RBAC)
│   │   ├── middleware/ # Authentication, RBAC, error handling
│   │   ├── config/     # Firebase, MongoDB, OpenAPI configuration
│   │   └── main.ts     # Application entry point
│   └── specs/          # Jest unit tests
│
├── admin-e2e/          # Playwright E2E tests for admin
│   └── src/
│       ├── page-models/  # Page Object Model classes
│       ├── auth/         # Authentication E2E tests
│       ├── profile/      # Profile management E2E tests
│       └── rbac/         # RBAC E2E tests
│
└── admin-api-component-tests/ # Component tests with testcontainers
    └── src/
        ├── repositories/  # Repository integration tests
        ├── routes/        # API route integration tests
        └── helpers/       # Test helpers (MongoDB, Firebase Emulator)

libs/
└── validation/         # Shared Zod validation schemas
    ├── src/
    │   └── lib/
    │       └── schemas/ # Email, password, name, auth schemas
    └── specs/           # Validation tests

scripts/
├── seed-rbac.ts        # RBAC role seeding script
└── create-admin.ts     # Admin user creation script

docker/
└── docker-compose.yml  # MongoDB, Mongo Express, Firebase Emulator
```

**Structure Decision**: Web application structure using Nx monorepo conventions. Frontend apps (`web`, `admin`) use Next.js 16 App Router with server components by default. Backend (`admin-api`) uses Fastify with Clean Architecture (Domain/Application/Infrastructure layers). Component tests isolated in separate project for infrastructure validation. Shared validation logic in `libs/validation` library following NON-NEGOTIABLE principle. Docker Compose for local MongoDB and Firebase Emulator infrastructure.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

**No violations** - this section is intentionally left empty as all constitution checks passed.
