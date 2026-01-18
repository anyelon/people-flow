# Tasks: Firebase Authentication Flow with MongoDB Profile Storage

**Input**: Design documents from `/specs/001-firebase-auth-flow/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Tests are included as part of TDD workflow following project constitution requirements.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**Updated (2026-01-15)**: Incorporated implementation clarifications:

- Firebase Emulator + MongoDB Docker for local development (fully offline)
- Logging: Console logger for development, GCP Cloud Logging for production (environment-based)
- Environment: Per-app `.env.sample` templates (web, admin, admin-api)
- Testing: TDD (red-green-refactor) for unit tests, component tests written after implementation
- Admin-API: Port 3001, serves both API endpoints and admin static files
- Session cookies: `domain: 'localhost'` for local development
- OpenAPI: Auto-generated from Fastify schemas using @fastify/swagger

**Updated (2026-01-16)**: Validation library decision:

- Zod for all validation (frontend forms, API requests, domain value objects)
- Single source of truth for validation logic and TypeScript types
- Eliminates duplication between frontend validators and backend value objects
- Integrates with React Hook Form for form validation

**Updated (2026-01-17)**: Admin app integration architecture:

- **Architecture Decision**: Both web app AND admin app have their own auth pages that call admin-api via REST APIs
- **Session Sharing**: Firebase session cookies (`domain: 'localhost'` in dev) enable seamless navigation between apps
- **Auth Flow**: Users can sign-up/sign-in from either app; session is shared automatically
- **Development Mode**: Admin app runs standalone (`nx dev admin` on port 4200); in production, admin-api serves admin static files on port 3001
- **FR-022/FR-040 Compliance**: Admin app MUST NOT contain backend logic; all auth operations delegate to admin-api via REST
- **Current State**: Phase 4 tasks (T089-T092) created mock localStorage auth as placeholder; Phase 4.5 adds proper admin-api integration

**Updated (2026-01-18)**: RBAC UI enhancements from spec update:

- **FR-036a**: Added tasks for "RBAC Management" left navigation menu item with conditional admin-only visibility
- **FR-036e/f**: Added tasks for "Create New Role" feature with validation (unique name, naming conventions, min permissions)
- **FR-036g/h**: RBAC seed script tasks (T053-T054) already present in Phase 2
- **New Tasks**: T184-T196 (13 tasks) added to Phase 8 for navigation menu, create role form, POST endpoint, and E2E tests
- **Total Task Count**: Updated from 212 to 225 tasks

**⚠️ Known Issue (D1)**: Phase 2 has duplicate task IDs (T013-T018) that conflict with Phase 1. These completed tasks should be renumbered in a future cleanup. New tasks use unique IDs to avoid further conflicts.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure for all 4 applications

- [x] T001 [P] Create validation shared library using Nx generator `nx g @nx/js:library validation` in libs/validation/
- [x] T002 [P] Create shared utilities library using Nx generator in libs/shared/
- [x] T003 Create admin-api Fastify application using Nx generator in apps/admin-api/
- [x] T004 Create admin-api-component-tests project using Nx generator in apps/admin-api-component-tests/
- [x] T005 [P] Configure TypeScript strict mode in apps/admin-api/tsconfig.json
- [x] T006 [P] Configure Jest for unit tests in apps/admin-api/jest.config.ts
- [x] T007 [P] Configure Jest for component tests in apps/admin-api-component-tests/jest.config.ts
- [x] T008 [P] Configure Jest for libs/validation/jest.config.ts
- [x] T009 [P] Install Zod in libs/validation/ (shared library)
- [x] T010 [P] Install Firebase Admin SDK, MongoDB driver, Fastify dependencies in apps/admin-api/
- [x] T011 [P] Install React Hook Form, @hookform/resolvers in apps/web/
- [x] T012 [P] Install testcontainers, Docker management dependencies in apps/admin-api-component-tests/
- [x] T013 [P] Create .env.sample template in apps/admin-api/.env.sample with Firebase Emulator, MongoDB Docker, logging config variables
- [x] T014 [P] Create .env.sample template in apps/web/.env.sample with Firebase Client SDK config
- [x] T015 [P] Create .env.sample template in apps/admin/.env.sample with Firebase Client SDK config
- [x] T016 [P] Configure ESLint rules for admin-api in apps/admin-api/.eslintrc.json
- [x] T017 Create project structure: domain/, application/, infrastructure/, lib/ in apps/admin-api/src/
- [x] T018 Create library structure: lib/schemas/ in libs/validation/src/

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### MongoDB Infrastructure

- [x] T013 Implement MongoDB connection with connection pooling in apps/admin-api/src/infrastructure/database/mongodb-connection.ts
- [x] T014 Create MongoDB schema validation for users collection in apps/admin-api/src/infrastructure/database/mongodb-connection.ts
- [x] T015 Create MongoDB schema validation for rbac_roles collection in apps/admin-api/src/infrastructure/database/mongodb-connection.ts
- [x] T016 Create MongoDB indexes (firebaseUID, email, role, roleName) in apps/admin-api/src/infrastructure/database/mongodb-connection.ts
- [x] T017 Implement MongoDB helper for component tests in apps/admin-api-component-tests/src/helpers/mongodb-helper.ts

### Firebase Admin SDK Infrastructure

- [x] T018 [P] Implement Firebase Admin SDK initialization in apps/admin-api/src/infrastructure/firebase/firebase-admin.ts
- [x] T019 [P] Implement session cookie creation function in apps/admin-api/src/infrastructure/firebase/firebase-admin.ts
- [x] T020 [P] Implement session cookie validation function in apps/admin-api/src/infrastructure/firebase/session-validator.ts
- [x] T021 [P] Write unit tests for session-validator in apps/admin-api/src/infrastructure/firebase/session-validator.spec.ts
- [x] T022 [P] Implement Firebase Emulator helper for component tests in apps/admin-api-component-tests/src/helpers/firebase-emulator-helper.ts

### Logging Infrastructure (Console Dev / GCP Prod)

- [x] T023 [P] Define logger interface (severity, message, userId, requestId) in apps/admin-api/src/infrastructure/logging/logger.interface.ts
- [x] T024 [P] Implement console logger for development in apps/admin-api/src/infrastructure/logging/console-logger.ts
- [x] T025 [P] Implement GCP Cloud Logging for production in apps/admin-api/src/infrastructure/logging/gcp-logger.ts
- [x] T026 [P] Write unit tests for console-logger in apps/admin-api/src/infrastructure/logging/console-logger.spec.ts
- [x] T027 [P] Write unit tests for gcp-logger in apps/admin-api/src/infrastructure/logging/gcp-logger.spec.ts

### Shared Validation Library (libs/validation/)

- [x] T028 [P] Create Zod auth schemas (email, password, firstName, lastName) with validation rules in libs/validation/src/lib/schemas/auth.schemas.ts
  - Email: RFC 5322 format with `.email()` and `.toLowerCase()` transform
  - Password: Min 8 chars, uppercase, lowercase, number, special character (FR-004)
  - FirstName/LastName: 1-50 chars, alphabetic + spaces/hyphens/apostrophes, `.trim()` transform (FR-003)
- [x] T029 [P] Write unit tests for auth schemas in libs/validation/src/lib/schemas/auth.schemas.spec.ts
- [x] T030 [P] Create Zod user entity schemas in libs/validation/src/lib/schemas/user.schemas.ts
- [x] T031 [P] Write unit tests for user schemas in libs/validation/src/lib/schemas/user.schemas.spec.ts
- [x] T032 [P] Create Zod RBAC schemas in libs/validation/src/lib/schemas/rbac.schemas.ts
- [x] T033 [P] Export all schemas from libs/validation/src/index.ts

### Domain Layer Foundations

- [x] T034 [P] Create Result type for error handling in libs/shared/src/lib/types/result.ts
- [x] T035 [P] Create User entity importing Zod schemas from @my-workspace/validation in apps/admin-api/src/domain/entities/user.entity.ts
- [x] T036 [P] Write unit tests for User entity in apps/admin-api/src/domain/entities/user.entity.spec.ts
- [x] T037 [P] Create RBAC Role entity importing Zod schemas from @my-workspace/validation in apps/admin-api/src/domain/entities/rbac-role.entity.ts
- [x] T038 [P] Write unit tests for RBAC Role entity in apps/admin-api/src/domain/entities/rbac-role.entity.spec.ts

### Repository Interfaces

- [x] T039 [P] Define UserRepository interface in apps/admin-api/src/domain/repositories/user-repository.interface.ts
- [x] T040 [P] Define RBACRepository interface in apps/admin-api/src/domain/repositories/rbac-repository.interface.ts

### Fastify Server Base

- [x] T041 Create Fastify server entry point in apps/admin-api/src/main.ts
- [x] T042 Configure Fastify plugins (helmet, cors, rate-limit) in apps/admin-api/src/main.ts
- [x] T043 [P] Implement error handler middleware in apps/admin-api/src/infrastructure/http/middlewares/error-handler.ts
- [x] T044 [P] Implement authentication middleware skeleton in apps/admin-api/src/infrastructure/http/middlewares/auth-middleware.ts
- [x] T045 [P] Implement RBAC middleware skeleton in apps/admin-api/src/infrastructure/http/middlewares/rbac-middleware.ts

### OpenAPI Documentation Base

- [x] T046 [P] Configure Fastify Swagger for OpenAPI generation in apps/admin-api/src/infrastructure/http/openapi/openapi-spec.ts
- [x] T047 [P] Configure Scalar UI for API documentation in apps/admin-api/src/infrastructure/http/openapi/scalar-config.ts

### Test Infrastructure

- [x] T048 [P] Create Docker helper for testcontainers in apps/admin-api-component-tests/src/helpers/docker-helper.ts
- [x] T049 [P] Create test server helper (Fastify instance for testing) in apps/admin-api-component-tests/src/helpers/test-server.ts
- [x] T050 [P] Create user fixtures for component tests in apps/admin-api-component-tests/src/fixtures/users.fixture.ts
- [x] T051 [P] Create role fixtures for component tests in apps/admin-api-component-tests/src/fixtures/roles.fixture.ts
- [x] T052 [P] Create permission fixtures for component tests in apps/admin-api-component-tests/src/fixtures/permissions.fixture.ts

### RBAC Seeding

- [x] T053 Implement RBAC role seeding script for initial roles (admin, user, guest) in apps/admin-api/src/infrastructure/database/seed-rbac.ts
- [x] T054 Create RBAC seed data with permissions per research.md in apps/admin-api/src/infrastructure/database/seed-rbac.ts

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - New User Registration (Priority: P1) 🎯 MVP

**Goal**: Allow new users to register with email/password, create profile in MongoDB, and automatically sign in

**Independent Test**: Visit sign-up page, enter valid credentials, verify account created in Firebase and MongoDB with session cookie

### Validation Layer (US1) - Import from libs/validation

**NOTE**: All Zod schemas are already created in libs/validation (Phase 2, T028-T033).
Frontend simply imports them via `@my-workspace/validation`.

- [x] T055 [US1] Verify libs/validation schemas are available and exported correctly
- [x] T056 [US1] Import auth schemas in apps/web from @my-workspace/validation

### Application Layer (US1)

- [x] T057 [P] [US1] Create SignUpRequest DTO using Zod schemas from @my-workspace/validation in apps/admin-api/src/application/dtos/sign-up.dto.ts
- [x] T058 [P] [US1] Create UserProfileResponse DTO in apps/admin-api/src/application/dtos/user-profile.dto.ts
- [x] T059 [US1] Write unit test for AuthService.signUp in apps/admin-api/src/application/services/auth-service.spec.ts
- [x] T060 [US1] Implement AuthService.signUp (Firebase + MongoDB transaction) with Zod validation in apps/admin-api/src/application/services/auth-service.ts
- [x] T061 [US1] Write unit test for UserService.createProfile in apps/admin-api/src/application/services/user-service.spec.ts
- [x] T062 [US1] Implement UserService.createProfile in apps/admin-api/src/application/services/user-service.ts

### Infrastructure Layer (US1)

- [x] T063 [US1] Write unit test for UserRepository.create in apps/admin-api/src/infrastructure/repositories/mongo-user-repository.spec.ts
- [x] T064 [US1] Implement UserRepository.create (MongoDB insert) in apps/admin-api/src/infrastructure/repositories/mongo-user-repository.ts
- [x] T065 [US1] Write unit test for UserRepository.findByFirebaseUID in apps/admin-api/src/infrastructure/repositories/mongo-user-repository.spec.ts
- [x] T066 [US1] Implement UserRepository.findByFirebaseUID in apps/admin-api/src/infrastructure/repositories/mongo-user-repository.ts
- [x] T067 [US1] Implement POST /api/auth/sign-up route with Zod validation from @my-workspace/validation in apps/admin-api/src/infrastructure/http/routes/auth.routes.ts
- [x] T068 [US1] Add OpenAPI schema for POST /api/auth/sign-up in apps/admin-api/src/infrastructure/http/routes/auth.routes.ts

### Frontend (US1)

- [x] T069 [P] [US1] Create sign-up page component in apps/web/src/app/(auth)/sign-up/page.tsx
- [x] T070 [P] [US1] Create sign-up form component with React Hook Form + Zod schemas from @my-workspace/validation in apps/web/src/app/(auth)/sign-up/components/SignUpForm.tsx
- [x] T071 [P] [US1] Implement auth API client for sign-up in apps/web/src/lib/api-client/auth-client.ts
- [x] T072 [P] [US1] Write unit test for auth-client.signUp in apps/web/src/lib/api-client/auth-client.spec.ts

### Component Tests (US1)

- [x] T073 [US1] Write component test for sign-up flow (Firebase + MongoDB) in apps/admin-api-component-tests/src/tests/auth.component.spec.ts
- [x] T074 [US1] Verify component test captures duplicate email error in apps/admin-api-component-tests/src/tests/auth.component.spec.ts
- [x] T075 [US1] Verify component test captures password validation error (FR-004: 8 chars, complexity) in apps/admin-api-component-tests/src/tests/auth.component.spec.ts

### E2E Tests (US1)

- [x] T076 [US1] Create sign-up page model in apps/web-e2e/src/page-models/sign-up-page-model.ts
- [x] T077 [US1] Write E2E test for successful sign-up flow in apps/web-e2e/src/auth/sign-up.spec.ts
- [x] T078 [US1] Write E2E test for duplicate email error in apps/web-e2e/src/auth/sign-up.spec.ts

**Checkpoint**: User Story 1 complete and testable - users can register and sign in

---

## Phase 4: User Story 4 - Admin Application Access Protection (Priority: P1)

**Goal**: Protect admin pages with authentication and RBAC checks, redirect unauthenticated users to sign-in

**Independent Test**: Attempt to access admin pages without authentication (redirect to sign-in), with different roles (verify RBAC)

**Note**: US4 and US5 can be implemented in parallel with US1 after foundational phase

### Application Layer (US4)

- [x] T081 [P] [US4] Write unit test for RBACService.checkPermission in apps/admin-api/src/application/services/rbac-service.spec.ts
- [x] T082 [P] [US4] Implement RBACService.checkPermission in apps/admin-api/src/application/services/rbac-service.ts
- [x] T083 [P] [US4] Write unit test for RBACService.getUserPermissions in apps/admin-api/src/application/services/rbac-service.spec.ts
- [x] T084 [P] [US4] Implement RBACService.getUserPermissions in apps/admin-api/src/application/services/rbac-service.ts

### Infrastructure Layer (US4)

- [x] T085 [US4] Write unit test for RBACRepository.findRoleByName in apps/admin-api/src/infrastructure/repositories/mongo-rbac-repository.spec.ts
- [x] T086 [US4] Implement RBACRepository.findRoleByName in apps/admin-api/src/infrastructure/repositories/mongo-rbac-repository.ts
- [x] T087 [US4] Complete auth-middleware implementation (validate session cookie) in apps/admin-api/src/infrastructure/http/middlewares/auth-middleware.ts
- [x] T088 [US4] Complete rbac-middleware implementation (check permissions) in apps/admin-api/src/infrastructure/http/middlewares/rbac-middleware.ts

### Frontend (US4) - Placeholder Implementation

**⚠️ NOTE**: Tasks T089-T092 created a **temporary mock implementation** using localStorage. This was done to establish the protected route structure. **Phase 4.5 replaces this with proper Firebase session cookie integration via admin-api REST calls** (required by FR-022, FR-040).

- [x] T089 [P] [US4] Create auth layout for admin app in apps/admin/src/app/layout.tsx (Implemented via ProtectedLayout)
- [x] T090 [P] [US4] Create placeholder session validation in apps/admin/src/lib/auth.ts (**TEMPORARY**: uses localStorage mock, to be replaced in Phase 4.5)
- [x] T091 [P] [US4] Create protected route wrapper component in apps/admin/src/app/components/protected-layout/index.tsx
- [x] T092 [P] [US4] Create admin dashboard page in apps/admin/src/app/page.tsx (Dashboard at root path)

### Component Tests (US4)

- [x] T093 [US4] Write component test for unauthenticated access (401) in apps/admin-api-component-tests/src/tests/us4-protected-routes.component.spec.ts
- [x] T094 [US4] Write component test for unauthorized role access (403) in apps/admin-api-component-tests/src/tests/us4-protected-routes.component.spec.ts
- [x] T095 [US4] Write component test for admin role access (200) in apps/admin-api-component-tests/src/tests/us4-protected-routes.component.spec.ts

### E2E Tests (US4)

- [x] T096 [US4] Create admin dashboard page model in apps/admin-e2e/src/page-models/dashboard-page-model.ts
- [x] T097 [US4] Write E2E test for unauthenticated redirect to sign-in in apps/admin-e2e/src/us4-protected-routes.e2e-spec.ts
- [x] T098 [US4] Write E2E test for admin role accessing dashboard in apps/admin-e2e/src/us4-protected-routes.e2e-spec.ts

**Checkpoint**: Admin pages protected with authentication and RBAC (placeholder implementation)

---

## Phase 4.5: Admin App Firebase Integration (Priority: P1) 🔥 CRITICAL

**Goal**: Replace mock localStorage auth in admin app with proper Firebase session cookie integration via admin-api REST calls

**Why This Phase**: Analysis revealed that Phase 4 created a placeholder mock auth that violates FR-022 (REST API communication) and FR-040 (no backend logic in frontend). This phase fixes the integration gap.

**Prerequisites**: Phase 4 complete (protected route structure exists), Phase 6 T108-T114 complete (sign-in endpoint exists)

**Architecture**:

- Admin app calls admin-api for all auth operations (sign-up, sign-in, sign-out, session validation)
- Firebase session cookies are stored by browser and sent automatically with requests
- Session validation checks cookie against admin-api `/api/auth/session` endpoint
- Shared session enables users authenticated on web app to access admin app seamlessly

### Admin App API Client (Required by FR-022)

- [x] T079A [P] [US4] Create base API client for admin app in apps/admin/src/lib/api-client/base-client.ts
  - Configure base URL to admin-api (http://localhost:3001 in dev)
  - Include credentials: 'include' for cookie handling
  - Handle common error responses (401, 403, 500)

- [x] T079B [P] [US4] Write unit tests for base-client in apps/admin/src/lib/api-client/base-client.spec.ts

- [x] T079C [P] [US4] Create auth API client for admin app in apps/admin/src/lib/api-client/auth-client.ts
  - signUp(email, password, firstName, lastName): POST /api/auth/sign-up
  - signIn(email, password): POST /api/auth/sign-in
  - signOut(): POST /api/auth/sign-out
  - getSession(): GET /api/auth/session (validate current session)

- [x] T079D [P] [US4] Write unit tests for auth-client in apps/admin/src/lib/api-client/auth-client.spec.ts

### Admin App Auth Pages (Required by FR-001, FR-007)

- [x] T079E [P] [US4] Create sign-in page for admin app in apps/admin/src/app/login/page.tsx
  - Client component with 'use client' directive
  - Uses React Hook Form + Zod schemas from @my-workspace/validation
  - Calls auth-client.signIn() on submit
  - Redirects to dashboard on success
  - Shows error messages on failure
  - **Note**: Implemented at /login instead of (auth)/sign-in; form inline in page

- [x] T079F [P] [US4] Create SignInForm component (integrated into login/page.tsx)
  - **Note**: Form logic integrated directly into page component

- [x] T079G [P] [US4] Create sign-up page for admin app in apps/admin/src/app/signup/page.tsx
  - Client component with 'use client' directive
  - Uses React Hook Form + Zod schemas from @my-workspace/validation
  - Calls auth-client.signUp() on submit
  - Redirects to dashboard on success
  - **Note**: Implemented at /signup instead of (auth)/sign-up; form inline in page

- [x] T079H [P] [US4] Create SignUpForm component (integrated into signup/page.tsx)
  - **Note**: Form logic integrated directly into page component

- [x] T079I [P] [US4] Auth redirect logic in ProtectedLayout
  - Redirects unauthenticated users to /login
  - **Note**: Using ProtectedLayout instead of (auth) route group layout

### Replace Mock Auth with Firebase Integration (Required by FR-040)

- [x] T079J [US4] Replace mock auth functions in apps/admin/src/lib/auth.ts with admin-api calls
  - Remove localStorage-based mock implementation
  - getCurrentUser(): Call auth-client.getSession() and cache result
  - isAuthenticated(): Check session validity via admin-api
  - login(): Delegate to auth-client.signIn()
  - logout(): Delegate to auth-client.signOut()

- [x] T079K [US4] Update ProtectedLayout to use Firebase session validation
  - Call getSession() on mount to validate session
  - Redirect to /login if session invalid (401)
  - Show loading state while validating

### Session Validation Endpoint (Admin-API)

- [x] T079L [US4] Implement GET /api/auth/session route in apps/admin-api/src/infrastructure/http/routes/auth.routes.ts
  - Validates Firebase session cookie from request
  - Returns user profile if session valid
  - Returns 401 if session invalid or missing

- [x] T079M [US4] Add OpenAPI schema for GET /api/auth/session

- [x] T079N [US4] Write component test for GET /api/auth/session in apps/admin-api-component-tests/src/tests/auth.component.spec.ts

### E2E Tests (Admin App Auth)

- [x] T079O [US4] Create sign-in page model for admin app in apps/admin-e2e/src/page-models/sign-in-page-model.ts

- [x] T079P [US4] Create sign-up page model for admin app in apps/admin-e2e/src/page-models/sign-up-page-model.ts

- [x] T079Q [US4] Write E2E test for admin app sign-in flow in apps/admin-e2e/src/auth-flow.spec.ts

- [x] T079R [US4] Write E2E test for admin app sign-up flow in apps/admin-e2e/src/auth-flow.spec.ts

- [x] T079S [US4] Write E2E test for session sharing (register on web, access admin) in apps/admin-e2e/src/session-sharing.spec.ts

**Checkpoint**: Admin app properly integrated with admin-api using Firebase session cookies - FR-022 and FR-040 compliance achieved

---

## Phase 5: User Story 5 - API Endpoint Protection (Priority: P1)

**Goal**: Protect all API endpoints with Firebase session validation and RBAC checks

**Independent Test**: Make API requests without auth (401), with wrong role (403), with correct role (200)

**Note**: US5 can be implemented in parallel with US1 and US4 after foundational phase

### Infrastructure Layer (US5)

- [x] T099 [P] [US5] Apply auth-middleware to all protected routes in apps/admin-api/src/infrastructure/http/routes/users.routes.ts
- [x] T100 [P] [US5] Apply rbac-middleware to role-restricted routes in apps/admin-api/src/infrastructure/http/routes/users.routes.ts
- [x] T101 [P] [US5] Apply auth-middleware to rbac routes in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts
- [x] T102 [P] [US5] Add OpenAPI security definitions to protected endpoints in apps/admin-api/src/infrastructure/http/openapi/openapi-spec.ts

### Logging (US5)

- [x] T103 [US5] Implement logging for unauthorized access attempts in apps/admin-api/src/infrastructure/http/middlewares/auth-middleware.ts
- [x] T104 [US5] Implement logging for RBAC permission denied in apps/admin-api/src/infrastructure/http/middlewares/rbac-middleware.ts

### Component Tests (US5)

- [x] T105 [P] [US5] Write component test for POST /api/users without auth (401) in apps/admin-api-component-tests/src/tests/users.component.spec.ts
- [x] T106 [P] [US5] Write component test for DELETE /api/users with user role (403) in apps/admin-api-component-tests/src/tests/users.component.spec.ts
- [x] T107 [P] [US5] Write component test for DELETE /api/users with admin role (200) in apps/admin-api-component-tests/src/tests/users.component.spec.ts

**Checkpoint**: All API endpoints protected with authentication and RBAC

---

## Phase 6: User Story 2 - Existing User Sign In (Priority: P2)

**Goal**: Allow existing users to sign in with email/password, create session cookie, and access platform

**Independent Test**: Sign in with valid credentials, verify session cookie created, access protected resources

**⚠️ DEPENDENCY**: Tasks T108-T114 (sign-in endpoint) are required prerequisites for Phase 4.5 (admin app integration). The sign-in endpoint must exist before admin app can authenticate users.

### Application Layer (US2)

- [x] T108 [P] [US2] Create SignInRequest DTO in apps/admin-api/src/application/dtos/sign-in.dto.ts
- [x] T109 [US2] Write unit test for AuthService.signIn in apps/admin-api/src/application/services/auth-service.spec.ts
- [x] T110 [US2] Implement AuthService.signIn (verify credentials, create session) in apps/admin-api/src/application/services/auth-service.ts

### Infrastructure Layer (US2)

- [x] T111 [US2] Implement POST /api/auth/sign-in route in apps/admin-api/src/infrastructure/http/routes/auth.routes.ts
- [x] T112 [US2] Add OpenAPI schema for POST /api/auth/sign-in in apps/admin-api/src/infrastructure/http/routes/auth.routes.ts

### Logging (US2)

- [x] T113 [US2] Implement logging for successful sign-in events in apps/admin-api/src/application/services/auth-service.ts
- [x] T114 [US2] Implement logging for failed sign-in attempts in apps/admin-api/src/application/services/auth-service.ts

### Frontend (US2)

**NOTE**: Web app is pure marketing (no auth). Admin app already has sign-in pages (Phase 4.5, T079E-T079F).

- [x] T115 [P] [US2] ~~Create sign-in page component in apps/web/~~ - NOT NEEDED (web is marketing only)
- [x] T116 [P] [US2] ~~Create sign-in form component in apps/web/~~ - NOT NEEDED (web is marketing only)
- [x] T117 [P] [US2] Implement auth API client for sign-in in apps/web/src/lib/api-client/auth-client.ts (kept for future use)
- [x] T118 [P] [US2] Write unit test for auth-client.signIn in apps/web/src/lib/api-client/auth-client.spec.ts

### Component Tests (US2)

- [x] T119 [US2] Write component test for successful sign-in in apps/admin-api-component-tests/src/tests/auth.component.spec.ts
- [x] T120 [US2] Write component test for invalid credentials (401) in apps/admin-api-component-tests/src/tests/auth.component.spec.ts
- [x] T121 [US2] Write component test for session cookie creation in apps/admin-api-component-tests/src/tests/session.component.spec.ts

### E2E Tests (US2)

**NOTE**: Web app is pure marketing (no auth). Admin app already has comprehensive E2E auth tests (Phase 4.5, T079Q-T079S).

- [x] T122 [US2] ~~Create sign-in page model in apps/web-e2e/~~ - NOT NEEDED (web is marketing only)
- [x] T123 [US2] ~~Write E2E test for successful sign-in flow in apps/web-e2e/~~ - NOT NEEDED (admin-e2e covers this)
- [x] T124 [US2] ~~Write E2E test for invalid credentials error in apps/web-e2e/~~ - NOT NEEDED (admin-e2e covers this)
- [x] T125 [US2] ~~Write E2E test for session sharing~~ - NOT NEEDED (admin-e2e T079S covers session sharing)

**Checkpoint**: ✅ Users can sign in via admin app and access platform - Phase 6 COMPLETE

---

## Phase 7: User Story 6 - User Profile Creation and Management (Priority: P2)

**Goal**: Allow users to view and update their profiles, admins to list all users

**Independent Test**: Sign in, view profile, update profile fields, verify changes persist

### Application Layer (US6)

- [x] T126 [P] [US6] Create UpdateProfileRequest DTO in apps/admin-api/src/application/dtos/user-profile.dto.ts
- [x] T127 [US6] Write unit test for UserService.getProfile in apps/admin-api/src/application/services/user-service.spec.ts (implemented as getUserById)
- [x] T128 [US6] Implement UserService.getProfile in apps/admin-api/src/application/services/user-service.ts (implemented as getUserById)
- [x] T129 [US6] Write unit test for UserService.updateProfile in apps/admin-api/src/application/services/user-service.spec.ts (implemented as updateUserProfile)
- [x] T130 [US6] Implement UserService.updateProfile in apps/admin-api/src/application/services/user-service.ts (implemented as updateUserProfile)
- [x] T131 [US6] Write unit test for UserService.listUsers in apps/admin-api/src/application/services/user-service.spec.ts
- [x] T132 [US6] Implement UserService.listUsers (pagination, filtering) in apps/admin-api/src/application/services/user-service.ts

### Infrastructure Layer (US6)

- [x] T133 [US6] Write unit test for UserRepository.update in apps/admin-api/src/infrastructure/database/repositories/mongo-user-repository.spec.ts
- [x] T134 [US6] Implement UserRepository.update in apps/admin-api/src/infrastructure/database/repositories/mongo-user-repository.ts
- [x] T135 [US6] Write unit test for UserRepository.findAll in apps/admin-api/src/infrastructure/database/repositories/mongo-user-repository.spec.ts
- [x] T136 [US6] Implement UserRepository.findAll (pagination, filtering) in apps/admin-api/src/infrastructure/database/repositories/mongo-user-repository.ts
- [x] T137 [US6] Implement GET /api/users/me route in apps/admin-api/src/infrastructure/http/routes/users.routes.ts
- [x] T138 [US6] Implement PATCH /api/users/me route in apps/admin-api/src/infrastructure/http/routes/users.routes.ts
- [x] T139 [US6] Implement GET /api/users route (admin-only) in apps/admin-api/src/infrastructure/http/routes/users.routes.ts
- [x] T140 [P] [US6] Add OpenAPI schema for GET /api/users/me in apps/admin-api/src/infrastructure/http/routes/users.routes.ts
- [x] T141 [P] [US6] Add OpenAPI schema for PATCH /api/users/me in apps/admin-api/src/infrastructure/http/routes/users.routes.ts
- [x] T142 [P] [US6] Add OpenAPI schema for GET /api/users in apps/admin-api/src/infrastructure/http/routes/users.routes.ts

### Frontend (US6)

- [x] T143 [P] [US6] Create user profile page in apps/admin/src/app/profile/page.tsx
- [x] T144 [P] [US6] Create profile update form component in apps/admin/src/app/components/profile/personal-section/index.tsx
- [x] T145 [P] [US6] Implement users API client in apps/admin/src/lib/api-client/users-client.ts
- [x] T146 [P] [US6] Write unit test for users-client in apps/admin/src/lib/api-client/users-client.spec.ts

### Component Tests (US6)

- [x] T147 [P] [US6] Write component test for GET /api/users/me in apps/admin-api-component-tests/src/tests/users.component.spec.ts
- [x] T148 [P] [US6] Write component test for PATCH /api/users/me in apps/admin-api-component-tests/src/tests/users.component.spec.ts
- [x] T149 [P] [US6] Write component test for GET /api/users (admin) in apps/admin-api-component-tests/src/tests/users.component.spec.ts
- [x] T150 [P] [US6] Write component test for GET /api/users (user role, 403) in apps/admin-api-component-tests/src/tests/users.component.spec.ts

### E2E Tests (US6)

- [x] T151 [US6] Create profile page model in apps/admin-e2e/src/page-models/profile-page-model.ts
- [x] T152 [US6] Write E2E test for viewing profile in apps/admin-e2e/src/profile.e2e-spec.ts
- [x] T153 [US6] Write E2E test for updating profile in apps/admin-e2e/src/profile.e2e-spec.ts

**Checkpoint**: Users can manage their profiles, admins can list all users

---

## Phase 8: User Story 7 - RBAC Permission Management (Priority: P2)

**Goal**: Admins can view and modify RBAC roles and permissions through admin UI

**Independent Test**: Sign in as admin, navigate to RBAC module, view roles, modify permissions, verify changes take effect

### Application Layer (US7)

- [x] T154 [P] [US7] Create RBACRoleResponse DTO in apps/admin-api/src/application/dtos/rbac-role.dto.ts
- [x] T155 [P] [US7] Create UpdateRBACRoleRequest DTO in apps/admin-api/src/application/dtos/rbac-role.dto.ts
- [x] T156 [US7] Write unit test for RBACService.listRoles in apps/admin-api/src/application/services/rbac-service.spec.ts
- [x] T157 [US7] Implement RBACService.listRoles in apps/admin-api/src/application/services/rbac-service.ts
- [x] T158 [US7] Write unit test for RBACService.getRole in apps/admin-api/src/application/services/rbac-service.spec.ts
- [x] T159 [US7] Implement RBACService.getRole in apps/admin-api/src/application/services/rbac-service.ts
- [x] T160 [US7] Write unit test for RBACService.updateRole in apps/admin-api/src/application/services/rbac-service.spec.ts
- [x] T161 [US7] Implement RBACService.updateRole (prevent removing last admin) in apps/admin-api/src/application/services/rbac-service.ts

### Infrastructure Layer (US7)

- [x] T162 [US7] Write unit test for RBACRepository.findAll in apps/admin-api/src/infrastructure/database/rbac-repository.spec.ts
- [x] T163 [US7] Implement RBACRepository.findAll in apps/admin-api/src/infrastructure/database/rbac-repository.ts
- [x] T164 [US7] Write unit test for RBACRepository.update in apps/admin-api/src/infrastructure/database/rbac-repository.spec.ts
- [x] T165 [US7] Implement RBACRepository.update in apps/admin-api/src/infrastructure/database/rbac-repository.ts
- [x] T166 [US7] Implement GET /api/rbac/roles route in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts
- [x] T167 [US7] Implement GET /api/rbac/roles/{roleName} route in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts
- [x] T168 [US7] Implement PATCH /api/rbac/roles/{roleName} route (admin-only) in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts
- [x] T169 [P] [US7] Add OpenAPI schema for GET /api/rbac/roles in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts
- [x] T170 [P] [US7] Add OpenAPI schema for GET /api/rbac/roles/{roleName} in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts
- [x] T171 [P] [US7] Add OpenAPI schema for PATCH /api/rbac/roles/{roleName} in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts

### Frontend (US7)

- [x] T172 [P] [US7] Create RBAC management page in apps/admin/src/app/rbac/page.tsx
- [x] T173 [P] [US7] Create permissions matrix component in apps/admin/src/app/rbac/components/PermissionsMatrix/index.tsx
- [x] T174 [P] [US7] Implement RBAC API client in apps/admin/src/lib/api-client/rbac-client.ts
- [x] T175 [P] [US7] Write unit test for rbac-client in apps/admin/src/lib/api-client/rbac-client.spec.ts

### Navigation & UI Enhancements (US7) - NEW from spec update 2026-01-18

- [x] T184 [P] [US7] Add "RBAC Management" menu item to admin left navigation in apps/admin/src/components/navigation/ with Shield icon and conditional rendering (admin-only)
- [x] T185 [P] [US7] Create CreateRoleForm component in apps/admin/src/app/rbac/components/CreateRoleForm/index.tsx with validation (unique name, alphanumeric+underscore, min 1 permission)
- [x] T186 [P] [US7] Add "Create New Role" button to RBAC page in apps/admin/src/app/rbac/page.tsx that opens CreateRoleForm modal
- [x] T187 [US7] Implement POST /api/rbac/roles endpoint in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts for creating new roles
- [x] T188 [P] [US7] Add OpenAPI schema for POST /api/rbac/roles in apps/admin-api/src/infrastructure/http/routes/rbac.routes.ts
- [x] T189 [US7] Write unit test for RBACService.createRole in apps/admin-api/src/application/services/rbac-service.spec.ts
- [x] T190 [US7] Implement RBACService.createRole with uniqueness validation in apps/admin-api/src/application/services/rbac-service.ts
- [x] T191 [US7] Write unit test for RBACRepository.create in apps/admin-api/src/infrastructure/database/rbac-repository.spec.ts
- [x] T192 [US7] Implement RBACRepository.create in apps/admin-api/src/infrastructure/database/rbac-repository.ts
- [x] T193 [US7] Add createRole method to RBAC API client in apps/admin/src/lib/api-client/rbac-client.ts
- [x] T194 [US7] Write E2E test for creating new role via UI in apps/admin-e2e/src/rbac/create-role.spec.ts
- [x] T195 [US7] Write E2E test for navigation menu item visibility (admin vs non-admin) in apps/admin-e2e/src/rbac/navigation.spec.ts
- [x] T196 [P] [US7] Write component test for POST /api/rbac/roles in apps/admin-api-component-tests/src/tests/rbac.component.spec.ts

### Component Tests (US7)

- [x] T176 [P] [US7] Write component test for GET /api/rbac/roles in apps/admin-api-component-tests/src/tests/rbac.component.spec.ts
- [x] T177 [P] [US7] Write component test for GET /api/rbac/roles/{roleName} in apps/admin-api-component-tests/src/tests/rbac.component.spec.ts
- [x] T178 [P] [US7] Write component test for PATCH /api/rbac/roles/{roleName} in apps/admin-api-component-tests/src/tests/rbac.component.spec.ts
- [x] T179 [P] [US7] Write component test for preventing last admin removal in apps/admin-api-component-tests/src/tests/rbac.component.spec.ts

### E2E Tests (US7)

- [x] T180 [US7] Create RBAC page model in apps/admin-e2e/src/page-models/rbac-page-model.ts
- [x] T181 [US7] Write E2E test for viewing RBAC matrix in apps/admin-e2e/src/rbac/view-rbac.spec.ts
- [x] T182 [US7] Write E2E test for modifying role permissions in apps/admin-e2e/src/rbac/modify-permissions.spec.ts
- [x] T183 [US7] Write E2E test for non-admin access denied in apps/admin-e2e/src/rbac/access-denied.spec.ts

**Checkpoint**:

- ✅ Core RBAC functionality complete (T154-T183): View/modify permissions matrix
- ⏳ Navigation & Create Role (T184-T196): In progress - adds left nav menu item and create new role feature per FR-036a/e/f

---

## Phase 9: User Story 3 - Authenticated User Sign Out (Priority: P3)

**Goal**: Allow users to sign out, revoke session cookie, terminate access across all apps

**Independent Test**: Sign in, sign out, verify session cookie revoked, cannot access protected resources

### Application Layer (US3)

- [x] T184 [US3] Write unit test for AuthService.signOut in apps/admin-api/src/application/services/auth-service.spec.ts
- [x] T185 [US3] Implement AuthService.signOut (revoke session cookie) in apps/admin-api/src/application/services/auth-service.ts

### Infrastructure Layer (US3)

- [x] T186 [US3] Implement POST /api/auth/sign-out route in apps/admin-api/src/infrastructure/http/routes/auth.routes.ts
- [x] T187 [US3] Add OpenAPI schema for POST /api/auth/sign-out in apps/admin-api/src/infrastructure/http/routes/auth.routes.ts

### Logging (US3)

- [x] T188 [US3] Implement logging for sign-out events in apps/admin-api/src/application/services/auth-service.ts

### Frontend (US3)

**Note**: Web app is pure marketing (no auth). Sign-out functionality exists only in admin app.

- [x] T189 [P] [US3] ~~Create sign-out button component~~ - NOT NEEDED (already exists in LeftNav component)
- [x] T190 [P] [US3] ~~Add sign-out button to admin layout~~ - ALREADY EXISTS in apps/admin/src/app/components/left-nav/index.tsx
- [x] T191 [P] [US3] ~~Implement auth API client for sign-out~~ - ALREADY EXISTS in apps/admin/src/lib/api-client/auth-client.ts

### Component Tests (US3)

- [x] T192 [US3] Write component test for POST /api/auth/sign-out in apps/admin-api-component-tests/src/tests/auth.component.spec.ts
- [x] T193 [US3] Write component test for session cookie invalidation in apps/admin-api-component-tests/src/tests/session.component.spec.ts

### E2E Tests (US3)

- [x] T194 [US3] ~~Write E2E test for sign-out from web app~~ - NOT NEEDED (web is marketing only, no authentication)
- [x] T195 [US3] Write E2E test for sign-out from admin app in apps/admin-e2e/src/auth/sign-out.spec.ts
- [x] T196 [US3] Write E2E test for session termination in apps/admin-e2e/src/session-termination.spec.ts

**Checkpoint**: Users can sign out and sessions are terminated across all apps

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T197 [P] Add comprehensive API documentation to Scalar UI in apps/admin-api/src/infrastructure/http/openapi/
- [ ] T198 [P] Add JSDoc comments to all public APIs in apps/admin-api/src/
- [ ] T199 [P] Optimize MongoDB queries with projection in apps/admin-api/src/infrastructure/database/
- [ ] T200 [P] Add request ID tracking for distributed tracing in apps/admin-api/src/infrastructure/http/middlewares/
- [ ] T201 [P] Implement password reset flow (FR-031) in apps/admin-api/src/infrastructure/http/routes/auth.routes.ts
- [ ] T202 [P] Add accessibility attributes (aria-labels, roles) to all forms in apps/web/src/ and apps/admin/src/
- [ ] T203 [P] Add keyboard navigation support for all interactive elements in apps/web/src/ and apps/admin/src/
- [ ] T204 [P] Verify WCAG 2.2 AA compliance using automated testing tools
- [ ] T205 [P] Run security audit (npm audit, OWASP checks)
- [ ] T206 [P] Verify all environment variables documented in quickstart.md
- [ ] T207 [P] Run performance benchmarks (sign-in <10s, profile retrieval <200ms, RBAC <50ms)
- [ ] T208 [P] Verify component test suite runs in <5 minutes
- [ ] T209 [P] Verify 90% test coverage target achieved (80% minimum)
- [ ] T210 Code cleanup and refactoring across all applications
- [ ] T211 Final review against all 54 functional requirements from spec.md
- [ ] T212 Final review against all 24 success criteria from spec.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-9)**: All depend on Foundational phase completion
  - US1, US4, US5 (P1) can proceed in parallel after Foundational
  - US2, US6, US7 (P2) can proceed in parallel after Foundational
  - US3 (P3) can proceed after Foundational
- **Phase 4.5 (Admin Firebase Integration)**: ⚠️ **CRITICAL DEPENDENCY** - Requires Phase 6 T108-T114 (sign-in endpoint) to be complete
- **Polish (Phase 10)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 4 (P1)**: Can start after Foundational (Phase 2) - Parallel with US1, US5
  - **Phase 4.5**: Depends on Phase 4 (structure) + Phase 6 T108-T114 (sign-in endpoint)
- **User Story 5 (P1)**: Can start after Foundational (Phase 2) - Parallel with US1, US4
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - **T108-T114 required for Phase 4.5**
- **User Story 6 (P2)**: Can start after Foundational (Phase 2) - Benefits from US1, US2 being complete
- **User Story 7 (P2)**: Can start after Foundational (Phase 2) - Independent
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Benefits from US1, US2 being complete

### Within Each User Story

- Unit tests MUST be written and FAIL before implementation (TDD)
- Domain layer before application layer
- Application layer before infrastructure layer
- Infrastructure layer before frontend
- Component tests after implementation
- E2E tests after frontend complete

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, P1 user stories (US1, US4, US5) can start in parallel
- P2 user stories (US2, US6, US7) can start in parallel after Foundational
- All tests within a story marked [P] can run in parallel
- All domain/application tasks marked [P] within a story can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1 (Registration)

```bash
# Domain layer (all parallel after foundational complete):
Task T049: Write unit test for name validation
Task T051: Write unit test for email validation
Task T053: Write unit test for password validation

Task T050: Implement name validator
Task T052: Implement email validator
Task T054: Implement password validator

# Application layer DTOs (parallel):
Task T055: Create SignUpRequest DTO
Task T056: Create UserProfileResponse DTO

# Frontend (parallel):
Task T067: Create sign-up page component
Task T068: Create sign-up form component
Task T069: Implement auth API client for sign-up

# Component tests (parallel):
Task T071: Write component test for sign-up flow
Task T072: Verify duplicate email error test
Task T073: Verify password validation error test
```

---

## Implementation Strategy

### MVP First (P1 User Stories Only)

1. Complete Phase 1: Setup (~18 tasks)
2. Complete Phase 2: Foundational (~39 tasks) - CRITICAL
3. Complete Phase 3: User Story 1 (Registration) (~28 tasks)
4. Complete Phase 4: User Story 4 (Admin Page Protection) (~18 tasks) - placeholder auth
5. Complete Phase 5: User Story 5 (API Protection) (~9 tasks)
6. Complete Phase 6: T108-T114 only (Sign-in endpoint) (~7 tasks) - **REQUIRED for Phase 4.5**
7. Complete Phase 4.5: Admin Firebase Integration (~19 tasks) - **CRITICAL for FR-022/FR-040 compliance**
8. **STOP and VALIDATE**: Test all P1 stories independently
9. Deploy/demo MVP with authentication, registration, and access control

**MVP Scope**: ~126 tasks covering core authentication and security (P1 only, including Phase 4.5)

**⚠️ Revised Execution Order**: Phase 4 creates placeholder structure, but Phase 4.5 (which requires Phase 6 sign-in endpoint) must complete for proper Firebase integration. This is a critical path that cannot be parallelized.

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 (P1) → Test independently → Deploy/Demo (registration works!)
3. Add User Story 4 (P1) → Test independently → Deploy/Demo (pages protected with mock auth!)
4. Add User Story 5 (P1) → Test independently → Deploy/Demo (APIs protected!)
5. Add Phase 6 T108-T114 (sign-in endpoint) → **REQUIRED for Phase 4.5**
6. Add Phase 4.5 (Admin Firebase Integration) → Test independently → Deploy/Demo (admin properly integrated!)
7. **MVP COMPLETE** → Full authentication system with Firebase session cookies working
8. Add remaining User Story 2 tasks (P2) → Test independently → Deploy/Demo (sign-in enhanced!)
9. Add User Story 6 (P2) → Test independently → Deploy/Demo (profiles manageable!)
10. Add User Story 7 (P2) → Test independently → Deploy/Demo (RBAC configurable!)
11. Add User Story 3 (P3) → Test independently → Deploy/Demo (sign-out complete!)
12. Polish phase → Final production-ready system

### Parallel Team Strategy

With multiple developers after Foundational phase completes:

**Week 1 (P1 Focus)**:

- Developer A: User Story 1 (Registration)
- Developer B: User Story 4 (Admin Page Protection)
- Developer C: User Story 5 (API Protection)

**Week 2 (P2 Focus)**:

- Developer A: User Story 2 (Sign In)
- Developer B: User Story 6 (Profile Management)
- Developer C: User Story 7 (RBAC Management)

**Week 3 (P3 + Polish)**:

- Developer A: User Story 3 (Sign Out)
- Developer B: Polish & Documentation
- Developer C: E2E Testing & Performance

---

## Task Summary

**Total Tasks**: 244 (updated 2026-01-18)

**By Phase**:

- Phase 1 (Setup): 18 tasks (added .env.sample templates for web, admin, admin-api)
- Phase 2 (Foundational): 39 tasks (added logging abstraction: console logger + GCP logger + interface)
- Phase 3 (US1 - Registration): 28 tasks
- Phase 4 (US4 - Admin Protection): 18 tasks (placeholder implementation)
- Phase 4.5 (Admin Firebase Integration): **19 tasks** (added 2026-01-17 - fixes C1-C4 gaps)
- Phase 5 (US5 - API Protection): 9 tasks
- Phase 6 (US2 - Sign In): 18 tasks (prerequisite for Phase 4.5)
- Phase 7 (US6 - Profile Management): 28 tasks
- Phase 8 (US7 - RBAC Management): **43 tasks** (updated 2026-01-18: +13 tasks for navigation menu, create role feature per FR-036a/e/f)
- Phase 9 (US3 - Sign Out): 13 tasks
- Phase 10 (Polish): 16 tasks

**By Priority**:

- P1 (MVP): Setup + Foundational + US1 + US4 + US4.5 + US5 = 126 tasks (~52%)
- P2: US2 + US6 + US7 = 89 tasks (~36%)
- P3: US3 = 13 tasks (~5%)
- Polish: 16 tasks (~7%)

**Parallel Opportunities**: 127 tasks marked [P] can run in parallel within their phase

**Independent Test Criteria**: Each user story phase ends with a checkpoint for independent validation

**⚠️ Critical Path for Admin Integration**:

1. Phase 6: T108-T114 (sign-in endpoint) - MUST complete first
2. Phase 4.5: T079A-T079S (admin app integration) - depends on sign-in endpoint

---

## Notes

- [P] tasks = different files, no dependencies - can run in parallel
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- TDD mandatory: write tests FIRST, ensure they FAIL, then implement
- Commit after each task or logical group of related tasks
- Stop at any checkpoint to validate story independently before proceeding
- Component tests validate behavior against real MongoDB (not mocks)
- E2E tests validate complete user journeys across applications
- Follow Clean Architecture: domain → application → infrastructure → frontend
- All tasks include exact file paths from plan.md structure
