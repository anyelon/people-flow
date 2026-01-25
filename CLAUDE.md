# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Nx monorepo with Next.js 16, React 19, and TypeScript. Testing setup includes Jest for unit tests and Playwright for e2e tests.

**Current Apps:**

- `web`: Next.js marketing website (apps/web) - localhost:3000
- `web-e2e`: Playwright e2e tests for web app
- `admin`: Next.js admin dashboard (apps/admin) - localhost:3002
- `admin-e2e`: Playwright e2e tests for admin app
- `admin-api`: Fastify REST API backend (apps/admin-api) - localhost:3001
- `admin-api-component-tests`: Component tests with testcontainers

### Applications

Apps go under the /apps directory

- **web**: Next.js 16 marketing website (localhost:3000)
  - **Purpose**: Pure marketing site - landing pages, pricing, about, etc.
  - **NO authentication** - serves as gateway directing users to admin app
  - React 19, TypeScript, Tailwind CSS, shadcn/ui
  - Server-side rendering with Next.js App Router

- **admin**: Next.js 16 admin dashboard (localhost:3002)
  - **Purpose**: The actual application where ALL users (regular users AND admins) authenticate and use the platform
  - **Has authentication**: Sign-up, sign-in, and all authenticated features
  - React 19
  - Firebase Authentication integration
  - Protected routes with session validation
  - RBAC-based UI access control

- **admin-api**: Fastify REST API backend (localhost:3001)
  - Firebase Admin SDK for session validation
  - MongoDB native driver for data persistence
  - Domain-driven design with value objects
  - OpenAPI 3.1 docs with Scalar UI
  - Middleware: authentication, RBAC, error handling
  - Structured logging (Console dev, GCP Cloud Logging prod)

- **admin-api-component-tests**: Component testing suite
  - testcontainers for MongoDB and Firebase Emulator
  - Realistic database and authentication testing
  - Separate from unit tests for infrastructure validation

### Technology Stack

- **Nx 22.3.3**: Monorepo tooling with plugin-based task inference
- **Next.js 16**: React framework with App Router (web, admin apps)
- **Fastify**: Fast, low-overhead web framework (admin-api)
- **React 19**: UI library
- **TypeScript 5.9**: Type safety (strict mode enforced)
- **Zod**: TypeScript-first schema validation with type inference
- **Tailwind CSS 3**: Utility-first CSS framework
- **shadcn/ui**: Accessible and customizable component library
- **Firebase Authentication**: User authentication with Admin SDK for session validation
- **MongoDB**: Database for user profiles and RBAC configuration (native driver)
- **OpenAPI 3.1**: API specification with Scalar UI for documentation
- **GCP Cloud Logging**: Structured logging for production (Console for dev)
- **Docker Compose**: Local development environment (MongoDB, Firebase Emulator)
- **Jest**: Unit testing with React Testing Library
- **Playwright**: E2e testing
- **testcontainers**: Component testing with real Docker containers
- **ESLint**: Linting with Next.js and React plugins

## Core Philosophy

**TEST-DRIVEN DEVELOPMENT IS NON-NEGOTIABLE.** Every single line of application business logic must be written in response to a failing test. No exceptions. This is not a suggestion or a preference - it is the fundamental practice that enables all other principles in this document. Use a combination of unit tests for scenario isolation and integration or e2e tests for broader interaction between components.

I follow Test-Driven Development (TDD) with a strong emphasis on behavior-driven testing and functional programming principles. All work should be done in small, incremental changes that maintain a working state throughout development.

### Quick Reference

**Key Principles:**

- Write tests first (TDD) for all business logic
- Test behavior, not implementation
- No `any` types or type assertions
- Immutable data only
- Small, pure functions
- TypeScript strict mode always
- Use real schemas/types in tests, never redefine them

**Preferred Tools:**

- **Language**: TypeScript (strict mode)
- **Testing**: Jest for unit tests, Playwright for e2e
- **State Management**: Prefer immutable patterns

## Code Style

### Functional Programming

I follow a "functional light" approach:

- **No data mutation** - work with immutable data structures
- **Pure functions** wherever possible
- **Composition** as the primary mechanism for code reuse
- Avoid heavy FP abstractions (no need for complex monads or pipe/compose patterns) unless there is a clear advantage to using them
- Use array functional methods (`map`, `filter`, `reduce`) when logic is simple, otherwise fallback to imperative loops for clarity and performance

```typescript
// Example: Immutable data structures and functional composition

interface User {
  id: number;
  name: string;
  isActive: boolean;
  score: number;
}

const users: User[] = [
  { id: 1, name: 'Alice', isActive: true, score: 85 },
  { id: 2, name: 'Bob', isActive: false, score: 92 },
  { id: 3, name: 'Charlie', isActive: true, score: 78 },
];

// ✅ Pure function for transformation (no side effects, no mutation)
function activateUser(user: User): User {
  return { ...user, isActive: true }; // Returns NEW object
}

// ✅ Array functional method for simple transformation
function activateAll(users: User[]): User[] {
  return users.map(activateUser);
}

// ✅ Imperative loop for complex accumulation/logic
function sumActiveScores(users: User[]): number {
  let totalScore = 0;
  for (const user of users) {
    if (user.isActive) {
      totalScore += user.score;
    }
  }
  return totalScore;
}

// Composition
const updatedUsers = activateAll(users);
const totalScore = sumActiveScores(updatedUsers);
```

### Code Structure

- **No nested if/else statements** - use early returns, guard clauses, or composition
- **Avoid deep nesting** in general (max 2 levels)
- Keep functions small and focused on a single responsibility
- Prefer flat, readable code over clever abstractions
- **Always include curly braces** within conditional statements even when it is a single statement

```typescript
// ❌ Bad: Missing braces
if (isValid) return true;

// ✅ Good: Always include braces
if (isValid) {
  return true;
}
```

### Naming Conventions

- **Functions**: `camelCase`, verb-based (e.g., `calculatePrice`, `validateUser`)
- **Types**: `PascalCase` (e.g., `UserCreateRequest`, `ProductResponse`)
- **Constants**: `UPPER_SNAKE_CASE` for true constants, `camelCase` for configuration
- **Files**:
  - **React component folders**: `PascalCase` (e.g., `Button/`, `UserProfile/`) - improves VSCode search
  - **React hook files**: `camelCase` starting with `use` (e.g., `useUser.ts`, `useMediaQuery.ts`)
  - **Everything else**: `kebab-case` (e.g., `fetch-factory.ts`, `user-validator.ts`)
- **Unit Test files**: `*.spec.ts` or `*.test.ts`

### Formatting

- **Single quotes** (`'`) for TypeScript/JavaScript strings
- **Double quotes** (`"`) for JSX attributes (HTML-like syntax)
- **Include trailing commas** where valid (Prettier standard)
- **Imports**: Group imports logically (Node libs, external, internal)

**Good:**

```typescript
// Single quotes for regular strings
const name = 'My App';
import { useState } from 'react';

// Double quotes for JSX attributes
<Button data-testid="share-button" variant="primary">

// Trailing commas
const config = {
  name: 'App',
  version: '1.0.0', // ← trailing comma
};
```

**Avoid:** Double quotes for regular strings, single quotes for JSX attributes

```typescript
const name = "My App";  // Use single quotes
<Button data-testid='share-button'>  // Use double quotes
```

### No Comments in Code

Code should be self-documenting through clear naming and structure. Comments indicate the code is not clear enough. Extract magic numbers to named constants, conditions to boolean functions, and use descriptive names. **Exception**: JSDoc for public APIs is acceptable.

### Prefer Options Objects

Use options objects for functions with 2+ parameters or any optional parameters. Destructure at the start with sensible defaults. Single-parameter pure functions and well-established patterns (map, filter, reduce) can use positional parameters.

## Development Workflow

### TDD Process - THE FUNDAMENTAL PRACTICE

**CRITICAL**: TDD is not optional. Every feature, every bug fix, every change MUST follow this process:

Follow Red-Green-Refactor strictly:

1. **Red**: Write a failing test for the desired behavior. NO PRODUCTION CODE until you have a failing test.
2. **Green**: Write the MINIMUM code to make the test pass. Resist the urge to write more than needed.
3. **Refactor**: Assess the code for improvement opportunities. If refactoring would add value, clean up the code while keeping tests green. If the code is already clean and expressive, move on.

**Common TDD Violations to Avoid:**

- Writing production code without a failing test first
- Writing multiple tests before making the first one pass
- Writing more production code than needed to pass the current test
- Skipping the refactor assessment step when code could be improved
- Adding functionality "while you're there" without a test driving it

**Remember**: If you're typing production code and there isn't a failing test demanding that code, you're not doing TDD.

#### TDD Example Workflow

**Red** → Write failing test for `validateUser(user).success` → **Green** → Write minimal implementation → **Red** → Add test for email validation → **Green** → Add conditional → **Refactor** → Extract `validateEmail` helper and `ValidationResult` type for clarity.

### Refactoring - The Critical Third Step

Evaluating refactoring opportunities is not optional - it's the third step in the TDD cycle. After achieving a green state and committing your work, you MUST assess whether the code can be improved. However, only refactor if there's clear value - if the code is already clean and expresses intent well, move on to the next test.

#### What is Refactoring?

Refactoring means changing the internal structure of code without changing its external behavior. The public API remains unchanged, all tests continue to pass, but the code becomes cleaner, more maintainable, or more efficient. Remember: only refactor when it genuinely improves the code - not all code needs refactoring.

#### When to Refactor

- **Always assess after green**: Once tests pass, before moving to the next test, evaluate if refactoring would add value
- **When you see duplication**: But understand what duplication really means (see DRY below)
- **When names could be clearer**: Variable names, function names, or type names that don't clearly express intent
- **When structure could be simpler**: Complex conditional logic, deeply nested code, or long functions
- **When patterns emerge**: After implementing several similar features, useful abstractions may become apparent

**Remember**: Not all code needs refactoring. If the code is already clean, expressive, and well-structured, commit and move on. Refactoring should improve the code - don't change things just for the sake of change.

#### Refactoring Guidelines

1. **Commit before refactoring** - Always have a safe point to return to
2. **Abstract based on semantic meaning** - Only when code shares the same business purpose. Duplicate code is far cheaper than the wrong abstraction. Ask: "If the rules for one change, should the others change too?"
3. **DRY is about knowledge, not code** - Similar-looking validators for different domains (age vs rating) are NOT DRY violations. Same business rule in two places IS a DRY violation
4. **Maintain external APIs** - Extract internal functions, never break existing consumers
5. **Verify after refactoring** - All tests and static analysis must pass. Commit refactoring separately from features

#### Refactoring Checklist

- [ ] Refactoring improves the code (if not, skip it)
- [ ] All tests pass without modification
- [ ] Static analysis passes
- [ ] No new public APIs added
- [ ] Duplication removed was knowledge, not just code
- [ ] No speculative abstractions created

### Commit Guidelines

- Each commit should represent a complete, working change
- Use conventional commits format:
  ```
  feat: add user validation
  fix: correct email formatting
  refactor: extract validation logic
  test: add edge cases for user creation
  ```
- Include test changes with feature changes in the same commit

### Pull Request Standards

- Every PR must have all tests passing
- All linting and quality checks must pass
- Work in small increments that maintain a working state
- PRs should be focused on a single feature or fix
- Include description of the behavior change, not implementation details

## Working with Claude

### Expectations

When working with my code:

1. **ALWAYS FOLLOW TDD** - No production code without a failing test. This is not negotiable.
2. **Think deeply** before making any edits
3. **Understand the full context** of the code and requirements
4. **Ask clarifying questions** when requirements are ambiguous
5. **Think from first principles** - don't make assumptions
6. **Assess refactoring after every green** - Look for opportunities to improve code structure, but only refactor if it adds value
7. **Keep project docs current** - update them whenever you introduce meaningful changes
   **At the end of every change, update CLAUDE.md with anything useful you wished you'd known at the start**.
   This is CRITICAL - Claude should capture learnings, gotchas, patterns discovered, or any context that would have made the task easier if known upfront. This continuous documentation ensures future work benefits from accumulated knowledge

### Code Changes

When suggesting or making changes:

- **Start with a failing test** - always. No exceptions.
- After making tests pass, always assess refactoring opportunities (but only refactor if it adds value)
- After refactoring, verify all tests and static analysis pass, then commit
- Respect the existing patterns and conventions
- Maintain test coverage for all behavior changes
- Keep changes small and incremental
- Ensure all TypeScript strict mode requirements are met
- Provide rationale for significant design decisions

**If you find yourself writing production code without a failing test, STOP immediately and write the test first.**

### Communication

- Be explicit about trade-offs in different approaches
- Explain the reasoning behind significant design decisions
- Flag any deviations from these guidelines with justification
- Suggest improvements that align with these principles
- When unsure, ask for clarification rather than assuming

## Example Patterns

### Error Handling

Use Result types (`{ success: true; data: T } | { success: false; error: E }`) or early returns with exceptions. Define custom errors extending `Error` for business logic failures (e.g., `NotFoundError`, `ValidationError`).

```typescript
// Result pattern
export type Result<TData, TError = Error> = { success: true; data: TData } | { success: false; error: TError };

// Example usage
async function getUser(userId: string): Promise<Result<User>> {
  const user = await db.users.findById(userId);

  if (!user) {
    return { success: false, error: new Error('User not found') };
  }

  return { success: true, data: user };
}
```

### API Error Responses

- Return consistent, structured JSON error objects
- **Never expose stack traces** in production API responses
- Always await promises or handle rejections
- Return field-specific validation errors with clear messages

Guard clauses at function start, return success case at end.

### Testing Behavior

Test through the public API, not implementation. Validation code gets 100% coverage by testing through the processor that uses it. Never test internal methods directly.

## Common Patterns to Avoid

- **Mutation**: Use spread (`[...items, item]`) not `push()`
- **Nested conditionals**: Use guard clauses (`if (!user) return;`)
- **Large functions**: Compose small functions

## Project-Specific Patterns

### Shared Validation Library (NON-NEGOTIABLE)

**All validation schemas MUST be in libs/validation, never in individual apps**. This shared library architecture is mandatory even when validation is initially used by only one app. Use Zod for all validation with TypeScript type inference.

```typescript
// libs/validation/src/lib/schemas/auth.schemas.ts
export const emailSchema = z.string().trim().toLowerCase().email();
export const passwordSchema = z.string().min(8).regex(/[A-Z]/).regex(/[a-z]/)...;

// Infer TypeScript types from schemas
export type SignUpFormInput = z.infer<typeof signUpFormSchema>;
```

**Key principles:**

- **Single source of truth**: All apps use same validation rules
- **Type safety**: Zod schemas provide TypeScript types via `z.infer<>`
- **Data normalization**: Use `.trim()`, `.toLowerCase()` transforms
- **Consistent errors**: Zod provides structured error messages
- **Reusability**: Import schemas from `@my-workspace/validation`

### Next.js Server Components and Server Actions

**Server Components by default, Client Components only when needed**. Next.js 16 App Router defaults to Server Components which execute on the server, have access to httpOnly cookies, and eliminate client-side loading spinners. Use Server Actions (`'use server'`) for data mutations from Client Components.

#### When to Use Server Components vs Client Components

**Use Server Components (default) when:**

- Page needs to fetch data on initial load (no loading spinner!)
- Need access to httpOnly session cookies
- Want to reduce JavaScript bundle size sent to client
- No interactivity required (static content, layouts, headers)
- SEO is important (server-rendered HTML)

**Use Client Components (`'use client'`) when:**

- Need React hooks (useState, useEffect, useContext, etc.)
- Need browser APIs (window, localStorage, etc.)
- Need event handlers (onClick, onChange, etc.)
- Need to maintain client-side state
- Component contains interactive UI elements (forms, tabs, modals)

#### Server Actions Pattern

Server Actions allow Client Components to call server-side functions directly without creating API routes. They always run on the server with access to cookies and environment variables.

```typescript
// lib/server/profile-actions.ts
'use server';

import { cookies } from 'next/headers';
import { getConfig } from '@my-workspace/config';

const config = getConfig();
const API_BASE_URL = config.urls.api;

export async function getProfileServerSide() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session');

  const response = await fetch(`${API_BASE_URL}/api/users/me`, {
    headers: { Cookie: `session=${sessionCookie.value}` },
    cache: 'no-store',
  });

  return await response.json();
}

export async function updateProfileAction(data: UpdateData) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session');

  const response = await fetch(`${API_BASE_URL}/api/users/me`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `session=${sessionCookie.value}`,
    },
    body: JSON.stringify(data),
  });

  return await response.json();
}
```

#### Migration Pattern: Page with Client Component

When migrating pages with client-side data fetching to Server Components:

1. **Server Component Page**: Fetch data server-side, pass to Client Component
2. **Client Component Content**: Contains interactive UI (tabs, forms)
3. **Server Actions**: Replace client API calls for mutations

```typescript
// app/profile/page.tsx (Server Component)
import { getProfileServerSide } from '@/lib/server/profile-actions';
import { ProfileContent } from './profile-content';

export default async function ProfilePage() {
  const user = await getProfileServerSide();
  return <ProfileContent initialUser={user} />;
}

// app/profile/profile-content.tsx (Client Component)
'use client';

import { PersonalSection } from '../components/profile/personal-section';

export function ProfileContent({ initialUser }) {
  return (
    <div>
      <Tabs>
        <TabsContent value="personal">
          <PersonalSection initialUser={initialUser} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// components/profile/personal-section/index.tsx (Client Component)
'use client';

import { updateProfileAction } from '@/lib/server/profile-actions';

export function PersonalSection({ initialUser }) {
  const [user, setUser] = useState(initialUser);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await updateProfileAction({ firstName, lastName });
    if (result.success) {
      setUser(result.user);
    }
  };

  // No loading state needed - data provided via props!
  return <form onSubmit={handleSubmit}>...</form>;
}
```

#### Key Benefits

- **No loading spinners**: Data fetched server-side before page renders
- **Smaller bundles**: Server Components don't send code to client
- **Better SEO**: Fully rendered HTML on first load
- **Simpler code**: No useEffect for initial data fetching
- **Secure**: Session cookies only accessible server-side
- **Type-safe**: Share types between server and client code

#### Environment Variables

**CRITICAL**: With Server Components, environment variables are accessed server-side. Use lazy initialization for shared libraries that might be imported by Client Components:

```typescript
// ❌ BAD: Module-level config call fails in Client Components
const config = getConfig();
const API_BASE_URL = config.urls.api;

// ✅ GOOD: Lazy initialization defers until runtime
let API_BASE_URL: string | null = null;

function getApiBaseUrl(): string {
  if (!API_BASE_URL) {
    const config = getConfig();
    API_BASE_URL = config.urls.api;
  }
  return API_BASE_URL;
}
```

This eliminates the need for `NEXT_PUBLIC_*` environment variables which expose values to the client.

#### Migration Candidates

Good candidates for Server Component migration:

- Dashboard page (fetch user stats server-side)
- Settings page (fetch settings server-side)
- Any page with `useEffect` for initial data fetch
- Any page showing loading spinner on mount

### Component Testing Strategy

**TDD for unit tests, component tests after implementation**. Component tests involve Docker containers (MongoDB, Firebase Emulator) which adds complexity and reduces speed. Follow TDD strictly for business logic (unit tests), but write component tests after implementation is working to validate infrastructure integration.

### Domain Value Objects

Use value objects for domain validation (Email, Password). Value objects delegate validation to shared Zod schemas and encapsulate domain logic. Example: `Email.create(string)` validates with Zod schema and returns `Result<Email>` with validation errors if invalid.

### Dual Logging Strategy

**Console logging in development, GCP Cloud Logging in production**. Determined by environment variable. Unblocks local development (no GCP credentials needed) while supporting production observability requirements.

### Firebase Session Management

**Session cookies shared across applications** using `domain: 'localhost'` for local development. Firebase Admin SDK validates sessions in both Next.js middleware (frontend) and Fastify middleware (backend). Session cookies are more secure than client-side tokens and work across different ports.

### RBAC Implementation

**Permission-based authorization**: Users have roles, roles have permissions. Permissions define actions on entities (read, write, list). Store RBAC configuration in MongoDB for flexibility. Check permissions in middleware before allowing access to resources.

### MongoDB Integration

**Native driver over Mongoose**. Provides full control, better TypeScript integration, and avoids ORM overhead. Use repository pattern to encapsulate database operations. Define clear interfaces for repositories to enable testing and swapping implementations.

### API Documentation

**Auto-generate OpenAPI from Fastify schemas**. Define schemas once using JSON Schema, get both validation and documentation automatically. Use `@fastify/swagger` with Scalar for modern developer experience. Avoids documentation drift from implementation.

### Environment Variables

**Each app has `.env.sample` template**. Following Next.js conventions, each app maintains its own environment config. Provides clear setup instructions and prevents missing configuration issues.

### Development Startup

**Single command starts everything**: `./start-dev.sh` starts Docker services (MongoDB), waits for health checks, then starts all apps in parallel. Provides consistent developer experience and reduces setup friction.

## Common Patterns to Avoid

### Port Configuration Gotchas

- **admin-api runs on port 3001** (serves both API and admin frontend static files in production)
- **admin runs on port 3002** (development only)
- **web runs on port 3000**
- Ensure `.env` files have correct ports to avoid conflicts

### Component Test Isolation

**Do not share Docker containers across tests**. Each test suite should start/stop its own containers to ensure isolation and prevent test pollution. Use testcontainers lifecycle hooks.

### Firebase Emulator vs Production

**Different connection methods for emulator vs production**. In development, use `connectAuthEmulator()` for client SDK and set `FIREBASE_AUTH_EMULATOR_HOST` for Admin SDK. In production, use real Firebase project. Handle both cases in configuration.

## Summary

The key is to write clean, testable, functional code that evolves through small, safe increments. Every change should be driven by a test that describes the desired behavior, and the implementation should be the simplest thing that makes that test pass. When in doubt, favor simplicity and readability over cleverness.

## Skills Reference

For detailed technology-specific guidelines, refer to these skill files in `.claude/skills/`:

- **[validation-skill.md](./.claude/skills/validation-skill.md)**: Zod schemas, shared library architecture, type inference, error handling, testing strategies
- **[clean-architecture-skill.md](./.claude/skills/clean-architecture-skill.md)**: Domain/Application/Infrastructure layers, SOLID principles, Repository/DTO patterns
- **[nextjs-skill.md](./.claude/skills/nextjs-skill.md)**: Next.js 16 App Router, environment variables, performance optimization, shadcn/ui
- **[react-skill.md](./.claude/skills/react-skill.md)**: Component patterns, hooks, file structure, `lib/` folder principles, self-contained components
- **[testing-skill.md](./.claude/skills/testing-skill.md)**: Behavior-driven testing, Jest, Playwright E2E, Page Object Model, test organization
  - **See Also**: [E2E-SETUP.md](./E2E-SETUP.md) for comprehensive E2E infrastructure guide
  - **See Also**: [apps/admin-e2e/E2E-README.md](./apps/admin-e2e/E2E-README.md) for admin app E2E testing guide
- **[typescript-skill.md](./.claude/skills/typescript-skill.md)**: Strict mode, type definitions, TSDoc documentation, no `any` policy
- **[nx-monorepo-skill.md](./.claude/skills/nx-monorepo-skill.md)**: Shared libraries, dependency rules, Nx commands, workspace management
- **[security-skill.md](./.claude/skills/security-skill.md)**: Input validation, secrets management, API security, dependency security
- **[accessibility-skill.md](./.claude/skills/accessibility-skill.md)**: WCAG 2.2 AA compliance, keyboard navigation, ARIA patterns
- **[performance-skill.md](./.claude/skills/performance-skill.md)**: Concurrency, database optimization, API best practices, caching

## Active Technologies

- TypeScript 5.9, React 19, Next.js 16 (002-profile-gender-dob)
- MongoDB document updates on existing User collection: (002-profile-gender-dob)

**Backend Stack:**

- Fastify web framework for admin-api REST API
- Firebase Admin SDK for session validation
- MongoDB native driver for data persistence
- Zod for schema validation with TypeScript type inference
- Domain value objects (Email, Password) delegating to Zod schemas
- GCP Cloud Logging (production) / Console (development)

**Frontend Stack:**

- Next.js 16 with App Router for web and admin apps
- React 19
- Firebase Authentication client SDK
- TypeScript 5.9 (strict mode)
- Tailwind CSS 3 + shadcn/ui

**Infrastructure:**

- Docker Compose for MongoDB and Firebase Emulator
- OpenAPI 3.1 with Scalar for API documentation
- testcontainers for component testing
- GitHub Actions CI/CD with Dependabot

**Authorization:**

- Role-Based Access Control (RBAC)
- MongoDB stores users, roles, and permissions
- Permission checks in middleware (frontend and backend)

## Recent Changes

**2026-01-24** - RBAC Automatic Seeding on Application Startup:

- **Critical Fix**: Added automatic RBAC role seeding to Fastify initialization in [main.ts:101-109](apps/admin-api/src/main.ts#L101-L109)
- **Problem Solved**: Previously, RBAC roles (admin, user, guest) were only seeded in test environments (E2E tests, component tests)
  - Development environment started with empty RBAC database
  - New users assigned "user" role that didn't exist
  - No admin role existed, preventing role creation and management
  - Classic chicken-and-egg problem: need admin to create roles, but no admin exists
- **Solution**: Application now checks if `rbac_roles` collection is empty on startup and seeds default roles automatically
  - Runs after MongoDB connection, before Firebase Admin SDK initialization
  - Uses existing `seedRBACRoles()` function from [seed-rbac.ts](apps/admin-api/src/infrastructure/database/seed-rbac.ts)
  - Only inserts roles that don't already exist (idempotent operation)
  - Logs seeding status and fails startup if seeding fails
- **Default Roles Created**:
  - **admin**: Full system access (read, write, list, delete on all entities)
  - **user**: View-only + modify own profile
  - **guest**: View-only public data
- **Key Learning**: Application infrastructure (RBAC, permissions) must be initialized before accepting user requests
  - Seeding on startup ensures development environment matches test and production environments
  - Prevents silent failures where users have invalid roles

**2026-01-22** - Profile Extended Fields Feature (002-profile-gender-dob):

- **Implementation Complete**: Added gender, date of birth, phone number, and address fields to user profiles
- **Phase 1 - Shared Utilities** (T015-T016):
  - Created `phone-formatter.ts` utility with E.164 parsing and formatting (30 tests)
    - `parseE164ToUI()`: Extracts country code and national number from E.164 format
    - `formatUIToE164()`: Combines country and national number to E.164
    - `normalizePhoneInput()`: Removes formatting characters while preserving + sign
    - Uses libphonenumber-js for validation and country detection
  - Created `address-normalizer.ts` utility with country-specific validation (27 tests)
    - `normalizeAddress()`: Unicode NFC normalization, trimming, case standardization
    - `validateAddressFields()`: Country-specific rules (US, CA, AU, IN require state)
    - `formatAddressForAPI()`: Form data to Address object conversion with validation
- **Phase 2 - Backend Integration** (T007-T012):
  - Extended User domain entity with 5 new optional fields
  - Updated MongoDB schema validation with JSON Schema rules
  - Extended PATCH /api/users/me endpoint with Zod validation
  - Updated UserService and DTOs to include new fields
  - Added 15 comprehensive component tests
- **Phase 3 - Frontend Components** (T013-T015):
  - Created `ProfilePersonalInfo` component with gender select and DOB input
  - Created `ProfileContactInfo` component with phone and address form
  - Updated `PersonalSection` to integrate both components
  - Server Actions already support all new fields
- **Phase 4 - Testing** (T020):
  - Added 8 comprehensive E2E tests for profile form workflows
  - Tests cover: adding all fields, partial fields, validation, cancel functionality

**Key Patterns Established**:

1. **Conditional UI Rendering**: Gender description field only shows when "Prefer to describe" selected

   ```typescript
   const showGenderDescription = gender === 'prefer-to-describe';
   {showGenderDescription && <Input id="genderDescription" required={showGenderDescription} />}
   ```

2. **E.164 Phone Format**: All phone numbers stored in international E.164 format
   - UI: User enters "(415) 555-2671"
   - Normalized: "4155552671"
   - API: "+14155552671" (E.164)
   - Uses libphonenumber-js for parsing and validation

3. **Address "All or Nothing" Constraint**: If any address field provided, all required fields must be provided
   - Required: country, street, city, postalCode
   - Optional: street2 (apartment/suite)
   - Conditionally required: state (US, CA, AU, IN only)
   - Validation enforced at both frontend and backend

4. **Country-Specific Validation**: Address validation adapts based on selected country
   - US/CA/AU/IN: Require state/province field
   - GB/DE/JP/SG: State optional
   - Postal code format validated per country (regex patterns)

5. **Result Type Pattern**: Consistent error handling across utilities

   ```typescript
   type Result<T, E = Error> = { success: true; data: T } | { success: false; error: E };
   ```

6. **Partial Updates with Change Tracking**: Form only sends changed fields to API
   - Compare each field with original user state
   - Only add to updates object if value changed
   - Reduces payload size and prevents unnecessary database writes

**Key Learnings**:

- **Address Type Optionality**: The Address type from @my-workspace/validation has all fields optional, so normalization functions must handle undefined properly
- **Unicode NFC Normalization**: Applied to street, city, and other text fields to ensure consistent string representation
- **State Management for Optional Fields**: Use `field || ''` for controlled inputs, `undefined` for omitted fields in API calls
- **Conditional Form Validation**: Gender description becomes required only when gender is "prefer-to-describe"
- **ISO Standards**:
  - Country codes: ISO 3166-1 alpha-2 (US, GB, CA)
  - Phone numbers: E.164 format (+[country][number])
  - Date of birth: ISO 8601 format (YYYY-MM-DD)

**Frontend Component Architecture**:

- `profile/page.tsx` (Server Component): Fetches data server-side, passes to ProfileContent
- `profile/profile-content.tsx` (Client Component): Tabs container, passes initialUser to sections
- `components/profile/personal-section/` (Client Component): Manages state, handles save/cancel
- `components/profile/profile-personal-info/` (Presentational): Gender and DOB fields
- `components/profile/profile-contact-info/` (Presentational): Phone and address fields
- `lib/server/profile-actions.ts` (Server Actions): getProfileServerSide, updateProfileAction

**Testing Coverage**:

- 30 unit tests (phone-formatter.spec.ts)
- 27 unit tests (address-normalizer.spec.ts)
- 15 component tests (users.component.spec.ts - extended fields)
- 4 component tests (users.component.spec.ts - partial updates)
- 2 component tests (users.component.spec.ts - data round-trip)
- 8 E2E tests (profile-form.spec.ts - initial setup)
- 4 E2E tests (profile-form.spec.ts - updates)
- Total: 90 new tests

**Phase 4 - Update Existing Information** (T022-T025):

1. **Partial Updates**: Form intelligently sends only changed fields to API
   - Compares each field with initial user state
   - Only includes changed fields in PATCH request payload
   - Backend merges changes with existing profile data
   - Prevents accidental field resets

2. **Field Preservation**: Unchanged fields remain intact across updates
   - Updating phone doesn't reset gender or address
   - Updating address city/postal preserves street and state
   - Multiple fields can be updated together
   - Component tests verify field isolation

3. **Data Round-Trip Integrity**: Server preserves data through multiple requests
   - POST → GET → POST → GET cycle tested
   - All fields maintain exact values without corruption
   - Special characters (Unicode) preserved with NFC normalization
   - Optional fields (genderDescription) correctly cleared when omitted

4. **Clear vs Update Behavior**:
   - Sending field with value → Update
   - Omitting field from payload → No change (preserve existing)
   - Sending field with undefined → Implementation-specific (currently preserves)
   - Note: shadcn/ui Select doesn't have built-in "clear" option yet

**Key Update Patterns**:

```typescript
// Frontend: Only send changed fields
const updates: Partial<UpdateData> = {};
if (gender !== user.gender) {
  updates.gender = gender;
}
if (phone !== user.phoneNumber) {
  updates.phoneNumber = phone;
}
await updateProfileAction(updates);

// Backend: Merge updates with existing data
const updateResult = await user.updateProfile({
  ...existingFields,
  ...updates, // Only includes changed fields
});
```

**Phase 5 - Real-Time Validation Feedback (US3)** (T026-T029):

1. **Field-Level Validation Utility** (T026, T028):
   - Created `profile-field-validator` with dedicated validation functions
   - `validateDateOfBirth`: Future date, age < 13, age > 130 checks
   - `validateGenderDescription`: Required when "prefer-to-describe", max 100 chars
   - `validatePhoneNumber`: E.164 format validation using libphonenumber-js
   - `validateAddress`: "All or nothing" validation (complete address or none)
   - Returns `{ isValid: boolean; error?: string }` for UI display

2. **onBlur Validation Pattern** (T026, T027):
   - Validation triggers when user leaves field (blur event)
   - Only validates if field has content (respects optional fields)
   - Error clears immediately when user fixes the issue
   - Parent component receives validation state via callback

3. **Error Display** (T026, T027):
   - Red border on invalid fields (`border-destructive`)
   - Error message below field in red text (`text-destructive`)
   - Replaces hint text when error present
   - Accessible with `aria-invalid` and `aria-describedby`

4. **Save Button Control** (T026, T027):
   - Parent component aggregates validation state from all child components
   - Save button disabled when any validation error present
   - Prevents form submission with invalid data
   - User gets immediate feedback

5. **E2E Validation Tests** (T029):
   - 7 test scenarios covering all validation rules
   - Tests verify error display, button state, error clearing
   - Tests follow user journey: enter invalid → see error → fix → error clears

**Validation Architecture**:

```typescript
// Utility layer (apps/admin/src/lib/profile-field-validator.ts)
export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export function validateDateOfBirth(dateOfBirth: string): ValidationResult {
  // Uses shared Zod schema from @my-workspace/validation
  // Returns user-friendly error messages
}

// Component layer (ProfilePersonalInfo)
const [dateOfBirthError, setDateOfBirthError] = useState<string | undefined>();

const handleDateOfBirthBlur = () => {
  if (dateOfBirth && dateOfBirth.trim()) {
    const result = validateDateOfBirth(dateOfBirth);
    setDateOfBirthError(result.isValid ? undefined : result.error);
  } else {
    setDateOfBirthError(undefined);
  }
};

// Notify parent of validation state
useEffect(() => {
  const hasErrors = dateOfBirthError !== undefined || genderDescriptionError !== undefined;
  onValidationChange?.(!hasErrors);
}, [dateOfBirthError, genderDescriptionError, onValidationChange]);

// JSX with error display
<Input
  value={dateOfBirth || ''}
  onChange={(e) => handleDateOfBirthChange(e.target.value)}
  onBlur={handleDateOfBirthBlur}
  className={dateOfBirthError ? 'border-destructive' : undefined}
  aria-invalid={dateOfBirthError ? 'true' : 'false'}
  aria-describedby={dateOfBirthError ? 'dateOfBirth-error' : 'dateOfBirth-hint'}
/>
{dateOfBirthError ? (
  <p id="dateOfBirth-error" className="text-sm text-destructive">
    {dateOfBirthError}
  </p>
) : (
  <p id="dateOfBirth-hint" className="text-sm text-muted-foreground">
    Must be between 13 and 130 years old
  </p>
)}

// Parent component (PersonalSection)
const [isPersonalInfoValid, setIsPersonalInfoValid] = useState(true);
const [isContactInfoValid, setIsContactInfoValid] = useState(true);

<ProfilePersonalInfo
  {...props}
  onValidationChange={setIsPersonalInfoValid}
/>
<ProfileContactInfo
  {...props}
  onValidationChange={setIsContactInfoValid}
/>

<Button
  type="submit"
  disabled={saving || !isPersonalInfoValid || !isContactInfoValid}
>
  {saving ? 'Saving...' : 'Save Changes'}
</Button>
```

**Key Validation Patterns**:

1. **Optional Field Validation**: Only validate if field has content

   ```typescript
   if (phoneNumber && phoneNumber.trim()) {
     const result = validatePhoneNumber(phoneNumber);
     setPhoneError(result.isValid ? undefined : result.error);
   } else {
     setPhoneError(undefined); // Clear error if empty (optional)
   }
   ```

2. **Immediate Error Clearing**: Clear error on change if user is fixing

   ```typescript
   const handlePhoneChange = (value: string) => {
     onPhoneNumberChange(value);
     if (phoneError && value) {
       const result = validatePhoneNumber(value);
       setPhoneError(result.isValid ? undefined : result.error);
     }
   };
   ```

3. **Address "All or Nothing"**: If any field provided, all required fields must be complete
   ```typescript
   const hasAnyField = address.country || address.street || address.city || address.postalCode;
   if (!hasAnyField) {
     return { isValid: true }; // Empty address is valid
   }
   // Otherwise validate all required fields
   ```

**Test Coverage for Phase 5**:

- 30 unit tests (profile-field-validator utility)
- 10 unit tests (validatePhoneInput in phone-formatter)
- 7 E2E tests (validation feedback scenarios)
- **Total: 47 new validation tests**

**Backend API Validation & Error Display** (T030, T031):

1. **Backend Validation Tests** (T030):
   - Component tests exist in `users.component.spec.ts` (lines 1022-1264)
   - Tests verify API returns 400 with VALIDATION_ERROR for:
     - Invalid gender value
     - Missing gender description when "prefer-to-describe" selected
     - Invalid DOB format (MM/DD/YYYY instead of YYYY-MM-DD)
     - DOB age < 13 years
     - DOB age > 130 years
     - Invalid phone number format (not E.164)
     - Incomplete address (missing required fields)
     - Invalid country code (not ISO 3166-1 alpha-2)
   - Backend returns first validation error with clear message
   - Error format: `{ error: { message, code: "VALIDATION_ERROR", statusCode: 400 } }`

2. **Frontend Error Display** (T031):
   - PersonalSection component displays API errors in red Card (lines 228-234)
   - Success messages displayed in green Card (lines 236-242)
   - Errors from updateProfileAction automatically shown to user
   - Error clears when form is resubmitted successfully
   - Pattern: Backend validation is last line of defense (frontend prevents most errors)

**Key Learning - Validation Layers**:

- **Frontend validation**: Real-time feedback on blur, prevents submission of invalid data
- **Backend validation**: Source of truth, catches edge cases and bypass attempts
- **Double validation**: Frontend improves UX, backend ensures data integrity
- Frontend and backend use same shared Zod schemas from `@my-workspace/validation`
- Users rarely see backend validation errors due to frontend prevention

**2026-01-22** (critical fix) - Next.js Dev Mode Overlay Blocking E2E Tests:

- **Issue**: E2E tests failing in GitHub Actions with 9 sign-out/logout test failures
  - Tests: logout redirect, session termination, protected route access, duplicate email prevention
  - Root cause identified: Next.js dev mode overlay (N button) blocking Playwright clicks on logout button
- **Solution**: Disable Next.js dev mode overlay via environment variable
  - Added `NEXT_DISABLE_DEV_MODE_OVERLAY: 'true'` to webServer env in both playwright.config.ts files
  - Applied to both admin-e2e and web-e2e Playwright configurations
  - Ensures interactive elements like buttons are not obscured by dev UI
- **Testing Impact**:
  - Fixes all 9 failing sign-out/logout related E2E tests
  - Prevents future test failures from dev UI interference
  - Does not affect actual Next.js application behavior
- **Key Learning - E2E Testing with Next.js Dev Server**:
  - Next.js dev mode UI can interfere with Playwright test interactions
  - Dev mode overlay appears on all pages in development, potentially blocking clicks
  - Always disable dev overlay when running E2E tests (`NEXT_DISABLE_DEV_MODE_OVERLAY=true`)
  - This is a development-only concern and doesn't affect production builds

**2026-01-22** - CI Environment Configuration & Test Workflow Fixes:

- **Root Cause**: docker-compose.test.yml had mismatched configuration:
  - MongoDB: Using `test_db` instead of `peopleflow-test` (ciConfig expects `peopleflow-test`)
  - Firebase: Using `test-project` instead of `demo-test-project` (ciConfig expects `demo-test-project`)
- **Critical Fix**: Updated docker-compose.test.yml to match ciConfig values
  - Changed MONGO_INITDB_DATABASE to `peopleflow-test`
  - Changed Firebase project to `demo-test-project`
  - Added FIREBASE_PROJECT_ID environment variable
- **Why Tests Failed in GH Actions**:
  - Each fresh GH Actions run started Docker with wrong configuration
  - No logging made it impossible to identify the mismatch
  - Local development might have had old state or different setup
- **Comprehensive Logging Added**:
  - Docker service startup verification with configuration display
  - MongoDB database listing to verify correct database
  - Firebase Emulator port verification
  - Environment file creation logging
  - E2E test project discovery
  - Exit codes and test summaries
- **Workflow Improvements**:
  - Changed from `nx affected` to `nx run-many` to run all tests every time
  - Simplified global environment variables to only essential values
  - All .env files now use `APP_ENV=ci` to load centralized configuration

**Key Learnings for CI Configuration**:

- Docker Compose environment setup MUST match the hardcoded configuration values (ciConfig.ts)
- When configuration is centralized (APP_ENV=ci), all dependent systems must be aware
- Lack of logging makes CI failures extremely difficult to debug
- A fresh GH Actions environment reveals configuration mismatches that local development masks

**2026-01-22** (continued) - Next.js Module Resolution Fix:

- **Component Tests Failure**: `Module not found: Can't resolve '@my-workspace/config'`
- **Root Cause**: Next.js Server Actions (profile-actions.ts) were importing `@my-workspace/config`
  - @my-workspace/config is a Node.js-only library that can't be bundled by Next.js
  - Fresh CI environment exposed the issue (local development might have cached resolutions)
- **Solution**: Use environment variables instead of config library imports
  - profile-actions.ts now uses `process.env.NEXT_PUBLIC_API_URL` with `APP_ENV` fallback
  - Follows same pattern as base-client.ts to avoid module bundling issues
  - Works across local dev (via .env) and CI (via workflow creation)

**Key Learning - Next.js Module Resolution**:

- Never import Node.js-only libraries in Next.js apps (including Server Actions)
- Use environment variables for configuration instead
- What works locally due to caching may fail in fresh CI builds
- Server Actions still participate in Next.js bundler - they can't import arbitrary Node modules

**2026-01-22** (continued) - Component Test Configuration Alignment:

- **Issue**: Component tests failing because they used hardcoded Firebase project ID `test-project`
  - But docker-compose.test.yml was updated to use `demo-test-project` (from ciConfig)
  - Mismatch caused all sign-in/session tests to return 400 errors
- **Solution**: Updated all component test files to use `demo-test-project`
  - Firebase emulator must have same project ID as test configuration
  - Tests create users in Firebase with specific project ID context
- **Critical Learning**: When updating shared infrastructure (docker-compose, ciConfig), ALL dependent code must be aligned
  - Component tests are self-contained but still depend on correct configuration
  - Mismatches between docker-compose and test setup are invisible until tests run
  - No warnings are given - just cryptic 400 errors from auth endpoints

**Key Learning - Configuration Consistency**:

- Infrastructure configuration (docker-compose) must match application configuration (ciConfig)
- Test configuration must match both
- Configuration values hardcoded in multiple places create brittleness
- Consider centralizing configuration or adding validation that catches mismatches

**2026-01-21** - Server Components Migration & Lazy Config Initialization:

- **Phase 1 - Lazy Config Initialization**: Eliminated `NEXT_PUBLIC_APP_ENV` requirement
  - Converted `base-client.ts` from module-level to lazy initialization of `getConfig()`
  - Removed `NEXT_PUBLIC_APP_ENV` fallback from `config.ts` (server-side only now)
  - Updated `.env.sample` files in admin and web apps to remove `NEXT_PUBLIC_APP_ENV`
  - All 71 tests passing with lazy initialization pattern
- **Phase 2 - Profile Page Server Component Migration**: First implementation of Server Components + Server Actions pattern
  - Created `lib/server/profile-actions.ts` with `getProfileServerSide()` and `updateProfileAction()`
  - Converted `profile/page.tsx` to async Server Component that fetches data server-side
  - Extracted `profile-content.tsx` Client Component for interactive tabs
  - Updated `PersonalSection` to receive `initialUser` prop instead of fetching in useEffect
  - Eliminated loading spinner - data loads instantly server-side before page renders
  - Server Actions replace client-side API calls for form submission
- **Phase 3 - Documentation**: Comprehensive Server Component guidance added to CLAUDE.md
  - "When to Use Server Components vs Client Components" decision guide
  - Server Actions pattern with code examples
  - Migration pattern: Page with Client Component
  - Environment variables and lazy initialization guidance
  - Benefits and migration candidates
- **Key Benefits Achieved**:
  - No more `NEXT_PUBLIC_*` environment variables needed for internal config
  - Instant page loads without loading spinners (server-side data fetching)
  - Smaller client bundles (Server Components don't send code to browser)
  - More secure (session cookies only accessible server-side)
  - Simpler code (no useEffect for initial data fetching)
- **Key Learnings**:
  - Lazy initialization pattern required for shared libraries that might be imported by Client Components
  - Server Actions eliminate need for separate API client code in many cases
  - Profile page migration proves pattern for dashboard and settings pages
  - TypeScript and all tests pass cleanly with Server Component pattern

**2026-01-19** - E2E Testing Infrastructure Critical Fixes:

- **CRITICAL FIX**: Added service health verification to global setup
  - Verifies Firebase Emulator running before tests execute
  - Verifies MongoDB accessible before test user creation
  - Provides clear error messages if services unavailable (prevents silent failures)
  - 30-second retry logic with exponential backoff for startup timing issues
- **Accessibility Tests Refactored**: Updated to use LoginPageModel (POM pattern)
  - Replaced fragile CSS attribute selectors with role-based selectors
  - Now uses getByLabel() and getByRole() for resilience
  - Ensures tests use proper accessible selectors (better for accessibility testing)
- **Comprehensive E2E Documentation**: Created 3 detailed guides
  - `E2E-SETUP.md` (root): Complete infrastructure and architecture guide
  - `apps/admin-e2e/E2E-README.md`: Admin app E2E test guide with best practices
  - `apps/web-e2e/E2E-README.md`: Web app smoke test guide
- **Root Cause Analysis Complete**: Identified why 49/68 tests were timing out
  - Missing service health checks before global setup runs
  - Fragile selectors causing unnecessary brittleness
  - Silent failures when services not running
  - All causes now addressed with health verification and selector improvements
- **Key Learnings**:
  - Service health checks MUST run before global setup (test user creation fails silently otherwise)
  - Global setup errors need context (which service failed, how to fix)
  - Playwright config should verify external dependencies (Firebase, MongoDB) before tests
  - Component tests bypass CORS layer - only E2E tests catch CORS issues
  - Parallel execution requires unique test data per test to prevent conflicts

**2026-01-18** - Application Architecture Clarification:

- **CRITICAL**: Web app (localhost:3000) is PURE MARKETING only - NO authentication
- **Admin app (localhost:3002)** is where ALL users (regular users AND admins) authenticate and use the platform
- Web app serves as gateway directing users to admin app for sign-up/sign-in
- Removed unnecessary auth pages from web app that were incorrectly implemented
- All authentication logic, sign-up, sign-in, and user features are in admin app only
- Updated CLAUDE.md and tasks.md to reflect this architectural decision

**2026-01-18** - Phase 6 (User Story 2 - Sign In) Complete:

- Implemented sign-in functionality (backend already existed from Phase 4.5)
- Created component tests for sign-in endpoint (auth.component.spec.ts, session.component.spec.ts)
- Fixed component test failures by correcting API response format expectations
- All 59 component tests passing (sign-in, session management, RBAC, protected routes)
- Session cookie validation and sharing working correctly across apps

**2026-01-18** - CI/CD Testing Infrastructure Complete:

- Fixed critical E2E test failures (12 tests) by adding missing FIREBASE_API_KEY to admin-api CI configuration
- Resolved unit test failures in data-access by making API URL tests environment-agnostic
- Enabled parallel E2E test execution (2 workers) for 40-50% performance improvement (15 min → 8-10 min)
- Added comprehensive CI debugging: verbose logging, heartbeat messages, streaming output
- Documented all CI testing requirements in testing-skill.md: environment variables, common issues, solutions
- Fixed test data collision issues in parallel execution by adding random component to email generation
- **All tests now passing in CI/CD**: unit tests (9 projects, 158 tests), component tests, E2E tests (22 tests)
- Key learnings: FIREBASE_API_KEY required for REST API even with emulator, environment variables must be explicit in CI, Playwright needs `reuseExistingServer: !isCI`

**2026-01-16** - Shared Zod Validation Library:

- Created libs/validation shared library with comprehensive Zod schemas
- Implemented FR-004 password validation (8 chars, uppercase, lowercase, number, special)
- Implemented FR-003 name validation (1-50 chars, alphabetic + spaces/hyphens/apostrophes)
- Implemented FR-002 email validation with normalization
- Updated admin-api value objects and entities to delegate to Zod schemas
- Updated admin-api HTTP routes with Zod validation at API boundary
- Updated admin app auth.ts to validate with Zod schemas
- Created comprehensive test suite with 211 tests (61 validation + 117 admin-api + 33 admin)
- Added Jest configuration and test infrastructure for admin app
- Documented NON-NEGOTIABLE shared library architecture requirement
- All tests passing with full coverage of validation rules

**2026-01-16** - Complete Development Environment:

- Added component test infrastructure with MongoDB and Firebase helpers
- Implemented RBAC entities and repositories with full test coverage
- Added HTTP middlewares for authentication, error handling, and RBAC
- Configured OpenAPI specification with Scalar UI documentation
- Fixed TypeScript errors across all projects
- Added Jest browser API mocks for Next.js apps
- Created start-dev.sh for parallel app startup with health checks
- Added RBAC seed script for initial role/permission setup

**2026-01-15** - Firebase Auth & Admin API Foundation:

- Created admin-api Fastify application with Firebase Admin SDK
- Implemented MongoDB connection with testcontainers support
- Added domain value objects (Email, Password) for validation
- Implemented dual logging system (Console/GCP)
- Configured Docker Compose (MongoDB, Mongo Express, Firebase Emulator)
- Added component testing setup with testcontainers
- Created Claude Code custom commands and specialized review agents
- Set up VSCode debug configurations
- Added environment variable templates for all apps

**2026-01-15** - Documentation & Specifications:

- Refactored CLAUDE.md into modular skill-based architecture (9 skill files)
- Added comprehensive Firebase auth specification (001-firebase-auth-flow)
- Created OpenAPI contracts, TypeScript types, and data models
- Documented implementation plan and task breakdown

**2026-01-14** - Initial Platform:

- Created initial PeopleFlow platform with web and admin Next.js apps
- Implemented shared UI component library with shadcn/ui
- Added GitHub Actions CI/CD workflow
- Configured Dependabot for dependency updates
- Set up Nx monorepo structure with workspace configuration

**2026-01-18** - User Profile Management & CORS Configuration:

- Implemented complete user profile management feature (GET /api/users/me, PATCH /api/users/me)
- Created users API client with getProfile() and updateProfile() functions
- Updated PersonalSection component to fetch and update real user data via API
- **FIXED CORS PREFLIGHT FAILURES**: Updated CORS configuration to include necessary headers:
  - Added Cookie, Accept, Origin, X-Requested-With to allowedHeaders
  - Added Set-Cookie to exposedHeaders for session cookie visibility
  - Original config only had Content-Type and Authorization, causing preflight failures
- **CRITICAL TESTING GOTCHA - Why Tests Don't Catch CORS Issues**:
  - **Component tests**: Use `fastify.inject()` which bypasses HTTP layer entirely - NO CORS checks happen
  - **E2E tests**: Use real HTTP requests and DO test CORS, but only when servers run on different origins
  - **Port configuration**: admin app (localhost:3001) → admin-api (localhost:3002) = cross-origin requests
  - **Recommendation**: Always manually test cross-origin requests in browser during development
- All tests passing: 171 unit tests, 75 component tests, E2E coverage for profile operations
- Test coverage: unit (domain/app layer), component (infrastructure/integration), E2E (user workflows)

**2026-01-19** - E2E Test Fixes - Test-First Philosophy Applied:

- **Infrastructure Fixes Complete**: Previous session fixed 6 blocking infrastructure issues in Playwright config
  - MongoDB schema validation errors resolved
  - Server startup timeouts extended and Nx serve deadlock bypassed
  - Environment variables hardcoded for CI execution
  - Tests ARE NOW EXECUTING in CI (49 passing, 8 failing from latest run)
- **Test-First Approach**: Fixed E2E test expectations to match actual application behavior
  - REVERTED production code changes: Login correctly redirects to `/` (dashboard)
  - Updated session-termination tests to expect `/` after sign-in (not `/profile`)
  - Updated create-role tests to use correct URL matching regex for sign-up flow
  - Key insight: Sign-up redirects to `/profile` (new user onboarding) while sign-in redirects to `/` (existing user dashboard)
- **Accessibility Tests**: Confirmed already disabled with `.disabled` extension
- **Critical Learning**: Application redirect behavior design:
  - Signup (`/signup`) → Creates account → Redirects to `/profile` (user profile page)
  - Sign-in (`/login`) → Validates credentials → Redirects to `/` (dashboard)
  - Tests must match this design, not vice versa - DO NOT modify production code to fix tests
- Tests now correctly validate actual user flows and application architecture
