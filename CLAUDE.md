# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Nx monorepo with Next.js 16, React 19, and TypeScript. Testing setup includes Jest for unit tests and Playwright for e2e tests.

**Current Apps:**
- `web`: Main Next.js application (apps/web)
- `web-e2e`: Playwright e2e tests for web app

## Project Architecture

### Applications

Apps go under the /apps directory

- **web**: Next.js 16 frontend application
  - React 19
  - TypeScript for type safety
  - Tailwind CSS for styling
  - shadcn/ui for component library
  - Server-side rendering with Next.js App Router

### Technology Stack
- **Nx 22.3.3**: Monorepo tooling with plugin-based task inference
- **Next.js 16**: React framework with App Router
- **React 19**: UI library
- **TypeScript 5.9**: Type safety
- **Tailwind CSS 3**: Utility-first CSS framework
- **shadcn/ui**: Accessible and customizable component library
- **Jest**: Unit testing with React Testing Library
- **Playwright**: E2e testing
- **ESLint**: Linting with Next.js and React plugins

## Architecture & Design

### Clean Architecture

**Default to Clean Architecture** with strict separation of Domain, Application, and Infrastructure layers.

#### Layer Responsibilities

**Domain Layer** (Core Business Logic):
- Pure business logic, entities, value objects
- No framework dependencies
- Example: `user.entity.ts`, `validator.ts`, `result.ts`

**Application Layer** (Use Cases):
- Orchestration, DTOs, facades
- Depends on Domain only
- Example: `user-facade.ts`, `user.dto.ts`

**Infrastructure Layer** (External Systems):
- Database, APIs, framework code
- Depends on Application/Domain via interfaces
- Example: `database-repository.ts`, `api-routes.ts`

```
src/
  domain/
    user/
      user.entity.ts           # Domain entities
      user-validator.ts        # Business rules
      user-repository.interface.ts  # Repository interface
  application/
    user/
      user-facade.ts            # Facade orchestration
      user.dto.ts              # Data transfer objects
  infrastructure/
    database/
      database-repository.ts  # Repository implementation
    http/
      api-routes.ts      # HTTP routes
```

#### Core Principles

- **Dependency Rule**: Dependencies must point inward only (Infrastructure → Application → Domain)
- **Repository Pattern**: All data access must go through repository interfaces defined in Domain/Application
- **DTO Pattern**: Use separate DTOs for API requests/responses; never expose domain entities directly
- **SOLID Principles**: Adhere to all SOLID principles (e.g., SRP: one class/module for one responsibility)
- **Module Organization**: Group code by feature (`/src/features/user`, `/src/features/product`), not by type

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

## Testing Principles

### Behavior-Driven Testing

- **No "unit tests"** - this term is not helpful. Tests should verify expected behavior, treating implementation as a black box
- Test through the public API exclusively - internals should be invisible to tests
- No 1:1 mapping between test files and implementation files
- Tests that examine internal implementation details are wasteful and should be avoided
- **Coverage targets**: Code must aim for 90% coverage, with a mandatory minimum of 80% (lines, branches, functions, statements). Tests must ALWAYS be based on business behaviour, not implementation details
- Tests must document expected business behaviour
- Avoid mocking unless necessary — prefer real behavior except for network calls. If needed use `jest.spyOn` and `jest.mock`

### Test files conventions

- Test files live in the same directory as production code or in a `specs/` directory.
- Test files are named exactly as production file with the extension:
  - `spec.ts` or `test.ts` for unit tests
  - `int-spec.ts` or `integration.test.ts` for integration tests
  - `e2e-spec.ts` or `e2e.test.ts` for end-to-end tests
- Avoid the word "should" in tests.
  - Good: "throws when input is invalid"
  - Bad: "should throw when input is invalid"
- Structure tests with clear "arrange", "act", and "assert" comments.
- Use `it.each` or `test.each` when testing different data sets but the test body is the same.
- The test file structure is:

```typescript
import { describe, it, expect } from '@jest/globals';

describe('name of module under test or class within module', () => {
  describe('name of the function under test', () => {
    it('name of the test scenario', () => {
      // arrange

      // act

      // assert
    });
  });
});
```

### Testing Tools

- **Jest** for unit and integration testing application business logic
- **React Testing Library** for component testing when needed
- **Playwright** for end-to-end testing
- **React components**: Test business logic extracted from components, not the components themselves
- All test code must follow the same TypeScript strict mode rules as production code
- Focus on testing pure functions, utilities, and business logic

### Test Organization

```
src/
  __tests__/                 # global mocks, stubs, testing utilities
    fixtures.ts              # commonly used mocks
    setup.ts                 # Test setup and configuration
  lib/
    validation/
      validator.ts
      validator.spec.ts // Tests business logic
  components/
    Button/
      Button.tsx     // React component - extract logic to utils for testing
      utils.ts               # Business logic extracted here should be tested with Jest
      utils.spec.ts
      index.ts
```

### React Component and Hook Testing

**React components and custom React hooks are NOT unit tested.** Extract business logic into pure functions and unit test those. This is mandatory.

- ❌ No unit tests for `.tsx` files with UI logic
- ✅ Extract business logic into pure functions and unit test those
- ✅ Test validation, data transformation, and business rules separately

**Exception:** Simple utility hooks like `useDebounce` may be unit tested if beneficial.

### Playwright E2E Tests

**Philosophy**: Create tests that are journeys focusing on an e2e flow, rather than single requirements. Instead of multiple single-assertion tests, create journey tests with comprehensive assertions. Balance thoroughness with maintainability - avoid both over-fragmentation and monolithic tests.

#### Page Object Model

Use Page Object Model pattern for clean and maintainable tests. Define your models in `apps/{app-name}/src/__e2e__/{page}-page-model.ts`.

```typescript
// ❌ Bad: Direct page interactions in tests
await page.getByTestId('submit-button').click();

// ✅ Good: Use Page Object Model
await loginPage.submitButton.click();
```

#### Locator Strategy

**Only use `data-testid` and `id` locators.** Avoid creating a `testId` prop; components should inherit from a native element's attributes.

```typescript
// ❌ Bad: Text-based locators
await page.getByText('Submit');
await page.getByLabel('Firstname');

// ✅ Good: data-testid locators
await page.getByTestId('btn-submit');
await page.getByTestId('input-firstname');
```

#### Waiting and Timing

Do not add timeouts to locators or delays. Use `expect(locator).toBeVisible()` instead of `waitFor` patterns. Trust Playwright's built-in retry logic.

```typescript
// ❌ Bad: Manual timeout
await page.getByTestId('btn-submit').waitFor({ timeout: 5000 });

// ✅ Good: Trust Playwright retry logic
await expect(page.getByTestId('btn-submit')).toBeVisible();
```

#### Network Mocking

Mock all network calls for reliable, fast, and deterministic tests. Create reusable mock patterns for common API responses.

Mocks that can be reused by multiple tests go in `src/__tests__/fixtures.ts`.

## Accessibility (WCAG 2.2 AA)

### Keyboard-Only Focus Styles

Use `:focus-visible` for keyboard-only focus indicators. Define consistent focus styles using Tailwind CSS that only appear during keyboard navigation (not mouse clicks).

Every PR:

- [ ] Keyboard operable
- [ ] Contrast: 4.5:1 text, 3:1 large/UI
- [ ] Dynamic changes: `aria-live`/`role="status|alert"`
- [ ] Forms: `<label>`, errors with `aria-invalid`+`aria-describedby`
- [ ] States: `aria-expanded`/`aria-selected`
- [ ] Semantic HTML over ARIA
- [ ] Skip links first
- [ ] Headings: No skipped levels
- [ ] Links: Context-independent
- [ ] Touch: 44×44px min

**Impl**: `<label htmlFor>` required. Errors: `aria-invalid`+`aria-describedby`. ARIA only if no native HTML. Never `<div onClick>`. Test: kbd, Level Access, WebAIM, SR.

## Performance & Efficiency

### Concurrency

- **Use `Promise.all()`** to execute independent asynchronous operations in parallel
- Never use synchronous I/O in production code (`fs.readFileSync`, etc.) - always use asynchronous counterparts
- Utilize Node.js Streams for large file I/O or data processing

```typescript
// ❌ Bad: Sequential execution
const user = await fetchUser(id);
const orders = await fetchOrders(id);
const settings = await fetchSettings(id);

// ✅ Good: Parallel execution
const [user, orders, settings] = await Promise.all([
  fetchUser(id),
  fetchOrders(id),
  fetchSettings(id),
]);
```

### Database Optimization

- **Connection pooling** required for all database connections
- **Avoid fetching unnecessary attributes** - use projection to select only needed fields
- **Index frequently queried fields** - ensure appropriate indexes are used for query patterns
- **Prevent N+1 queries** - use batch operations or fetch related items in single query instead of loops

```typescript
// ❌ Bad: N+1 query problem
for (const item of items) {
  item.details = await db.get({ id: item.detailId });
}

// ✅ Good: Batch operation
const detailIds = items.map(item => item.detailId);
const details = await db.batchGet(detailIds);
const itemsWithDetails = items.map(item => ({
  ...item,
  details: details.find(d => d.id === item.detailId)
}));
```

### API Best Practices

- **Pagination**: Always paginate large datasets; default page size: 20-50 items
- **Rate limiting**: Implement rate limiting on all public API endpoints
- **Caching**: Cache slow operations like API or database calls
- **Bundle optimization**: Use dynamic imports for code splitting

```typescript
// Dynamic imports for code splitting
const Modal = React.lazy(() => import('./Modal'));
```

## Security

### Input Validation

- **Never trust input** - validate all incoming data (payloads, queries, parameters)
- **Use prepared statements/parameterized queries** for all database operations to prevent injection attacks
- **Sanitize all user input** before rendering (XSS prevention)

```typescript
// ✅ Good: Validate input with Zod or similar
import { z } from 'zod';

const UserSchema = z.object({
  email: z.string().email(),
  age: z.number().min(0).max(120),
  name: z.string().min(1).max(100),
});

const validatedData = UserSchema.parse(input);
```

### Secrets Management

- **All secrets must be accessed via environment variables**
- **Hardcoding secrets is forbidden**
- Never commit `.env` files to version control

```typescript
// ❌ Bad: Hardcoded secret
const apiKey = 'sk_live_abc123';

// ✅ Good: Environment variable
const apiKey = process.env.API_KEY;
if (!apiKey) {
  throw new Error('API_KEY environment variable is required');
}
```

### API Security

- **Authorization**: Always check permissions at the service or controller layer before execution
- **CORS**: Configure CORS explicitly; **never use wildcard (`*`) in production**
- **CSRF Protection**: Implement CSRF tokens for state-changing operations
- **Content Security Policy**: Define strict CSP headers
- **Never expose stack traces** in production API responses

### Dependency Security

- Run `npm audit` regularly
- Address high/critical vulnerabilities immediately
- Database users should have **least privilege** permissions

## Next.js & Build Guidelines

### Development Server

- **web** uses Next.js 16 for server-side rendering and development
- Hot Module Replacement (HMR) works for code in `apps/web/src/`

### Environment Variables

- Next.js uses `NEXT_PUBLIC_` prefix for client-side environment variables
- Access via `process.env.NEXT_PUBLIC_*` in client code
- Server-side code can access all environment variables via `process.env`
- Create `.env.local` files from `.env.sample` templates

### Security Best Practices

- Sanitize user input before rendering
- Use Content Security Policy (CSP) headers
- Never expose sensitive keys or tokens to the client
- Validate all API inputs on the server side

### Performance Optimization

- Use lazy imports for code splitting: `const Component = React.lazy(() => import('./Component'))`
- Optimize bundle size by avoiding unnecessary dependencies
- Use Next.js automatic code splitting for pages and dynamic imports
- Monitor bundle size with Next.js build analysis and @next/bundle-analyzer

## TypeScript Guidelines

### Strict Mode Requirements

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

- **No `any`** - ever. Use `unknown` if type is truly unknown and narrow it.
- **No type assertions** (`as SomeType`) unless absolutely necessary with clear justification
- **No `@ts-ignore`** or `@ts-expect-error` without explicit explanation
- These rules apply to test code as well as production code

### Type Definitions

- Prefer `interface` for objects and `type` for everything else (unions, intersections, primitives).
- Use explicit typing where it aids clarity, but leverage inference where appropriate
- Utilize utility types effectively (`Pick`, `Omit`, `Partial`, `Required`, etc.)
- Create domain-specific types (e.g., `UserId`, `ProductId`) for type safety

```typescript
// Good
type UserId = string & { readonly brand: unique symbol };
type ProductId = string & { readonly brand: unique symbol };

// Avoid - too generic
type UserId = string;
type ProductId = string;
```

### Documentation

**Every exported function, class, and method must include complete TSDoc** with `@param` and `@returns`:

```typescript
/**
 * Validates user input and returns sanitized data
 * @param input - The user input to validate
 * @param options - Validation options including schema and rules
 * @returns Result with success status and error details
 */
export function validateInput(
  input: unknown,
  options: ValidationOptions
): Result<ValidatedData> {
  // implementation
}
```

**Code Comments**: Avoid unnecessary comments in code. Comments explain the "why", not the "how". Code should be self-documented with clear names. Extract magic numbers to named constants, conditions to boolean functions, and use descriptive names.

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
  { id: 1, name: "Alice", isActive: true, score: 85 },
  { id: 2, name: "Bob", isActive: false, score: 92 },
  { id: 3, name: "Charlie", isActive: true, score: 78 },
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

## React Standards

### Core Principles

- Keep components small and focused
- Use functional components + hooks
- **Separate concerns**: Keep UI logic (rendering) separate from business logic (data fetching, transformation)
- **Memoize expensive operations**: use `useMemo` or `useCallback` for derived values and functions passed as props to child components
- Wrap child components with `React.memo()` when appropriate
- **Use ES2025 features where appropriate**

### Blessed Libraries

- **clsx**: Class name composition
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: Accessible component library
- **class-variance-authority**: Component variant management

### Key Patterns

#### No Barrel Files

```typescript
// ❌ Bad: Barrel file imports
import { Button, Card, Modal } from './components';

// ✅ Good: Direct imports
import { Button } from './components/Button';
import { Card } from './components/Card';
```

#### Unique IDs with useId()

Use React's `useId()` hook for unique ID generation. **Separate concerns**: Use `uniqueId` prop for ARIA relationships, `testId` prop for testing - never mix the two.

```typescript
function FormField() {
  const uniqueId = useId(); // For ARIA relationships

  return (
    <>
      <label htmlFor={uniqueId}>Email</label>
      <input
        id={uniqueId}
        aria-describedby={`${uniqueId}-error`}
        data-testid="input-email"  // Separate test ID
      />
      <span id={`${uniqueId}-error`}>Error message</span>
    </>
  );
}
```

#### Never Use Index as Key

```typescript
// ❌ Bad: Array index as key
items.map((item, index) => <Item key={index} {...item} />)

// ✅ Good: Unique, stable identifier
items.map((item) => <Item key={item.id} {...item} />)
```

#### Component Variations

For component variations like primary vs secondary buttons, use the prop name `variant` combined with a union type or enum for discoverability:

```typescript
interface ButtonProps {
  variant: 'primary' | 'secondary' | 'danger'; // Discoverable enum
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ variant, children }) => {
  // Implementation
};
```

### ⚛️ React Components coding style

**File Structure:**

- Use PascalCase for folder name
- `index.tsx` for component implementation (no barrel files, no default exports)
- `utils.ts` for helper functions (no React primitives, unit testable with Jest)
- `utils.spec.ts` for unit tests

**Component Guidelines:**

- **Proper TypeScript interfaces** with JSDoc comments extending React component props (e.g., `React.ComponentPropsWithoutRef<'div'>`)
- Include comprehensive prop types with proper `React.ReactNode` typing
- **Use `React.FC<Props>` with `React.forwardRef` pattern** for component definitions
- Use proper event handlers with type safety
- Include `...otherProps` spread props and ref forwarding for extensibility
- **Always set `displayName`** for better debugging in React DevTools
- Apply `Readonly<>` to props for immutability
- Use `cn` helper from `lib/utils.ts` to merge className attributes

```typescript
import { forwardRef, ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * A card component for displaying content
 */
export interface CardProps extends ComponentPropsWithoutRef<'div'> {
  /** The card title to display */
  title: string;
  /** Optional description text */
  description?: string;
  /** Card variant style */
  variant?: 'default' | 'outlined';
}

export const Card = forwardRef<HTMLDivElement, Readonly<CardProps>>(
  ({ className, title, description, variant = 'default', children, ...otherProps }, ref) => {
    return (
      <div
        {...otherProps}
        className={cn(
          'rounded-lg border p-6',
          variant === 'outlined' && 'border-2',
          className
        )}
        ref={ref}
      >
        <h3 className="text-xl font-semibold">{title}</h3>
        {description && <p className="text-muted-foreground">{description}</p>}
        {children}
      </div>
    );
  },
);

Card.displayName = 'Card';
```

**Large Components:**

- Split into sub-components: `[SubComponent].tsx` in same folder
- Root `index.tsx` imports and composes sub-components

**Self-Contained Components Pattern:**

Components should be self-contained, managing their own state and side effects directly rather than relying on parent orchestration. This improves encapsulation, testability, and reusability.

- **Prefer**: Pass raw data to components and let them handle transformations
- **Avoid**: Parent components parsing data and passing down derived state with callbacks
- Components should handle their own state management and user interactions
- Example: `<UserCard userId={userId} />` instead of `<UserCard user={derived} onUpdate={callback} />`
- Benefits: Better encapsulation, easier testing, reduced parent coupling, improved reusability

### File Structure

Keep components and hooks as close to the relevant pages as possible. For Next.js applications:

```
src/
├── __e2e__/                       # Playwright E2E tests
├── __tests__/                     # Test utilities and fixtures
├── app/
│   ├── dashboard/
│   │   ├── components/            # Page-specific components
│   │   │   └── UserList/
│   │   ├── page.tsx
│   └── (auth)/                  # Route group
│       ├── components/            # Group-shared components
│       ├── login/
│       │   ├── components/        # Login-specific components
│       │   ├── page.tsx
│       └── register/
│           ├── components/
│           ├── page.tsx
├── components/                    # App-wide reusable components
│   ├── ui/                        # shadcn/ui components
│   ├── Header/
│   └── Footer/
├── lib/                           # Business logic (no React code)
│   ├── validation/
│   └── utils.ts
```

**Principles:**
- Components used by a single page live in that page's `components/` folder
- Components shared within a route group live in the group's `components/` folder
- Components used across the entire app live in the root `components/` folder
- All business logic (data fetching, validation, utilities) goes in `lib/`, never mixed with React components

### The `lib/` Folder - Core Principles

The `lib/` folder is for **pure business logic and utilities with zero React dependencies**. This separation enables:
- **Testability**: Pure functions are easy to test with Jest
- **Reusability**: Business logic can be used across components, API routes, and other contexts
- **Maintainability**: Clear separation of concerns between UI and business logic

#### What Goes in `lib/`

**MUST go in `lib/`:**
- **Validation logic**: Input validation, schema validation, business rules
- **Data transformation**: Formatters, parsers, converters, mappers
- **Business calculations**: Price calculations, date math, scoring algorithms
- **API client functions**: Fetch wrappers, API request builders (no hooks)
- **Domain logic**: Pure functions that implement business rules
- **Type definitions**: Shared types, interfaces, enums used across the app
- **Constants**: Configuration objects, magic numbers, enum values
- **Utilities**: General-purpose helpers (debounce, throttle, string manipulation)

```typescript
// ✅ Good: lib/validation/user-validator.ts
export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ✅ Good: lib/formatters/date-formatter.ts
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

// ✅ Good: lib/api/user-client.ts
export async function fetchUser(id: string): Promise<User> {
  const response = await fetch(`/api/users/${id}`);
  return response.json();
}
```

**MUST NOT go in `lib/`:**
- **React hooks**: These go in `hooks/` folder or co-located with components
- **React components**: These go in `components/` folders
- **React context/providers**: These go in `components/` folder
- **JSX/TSX files**: No UI code in `lib/`
- **Anything importing React**: `lib/` must be React-free

```typescript
// ❌ Bad: lib/use-user.ts (React hook in lib/)
import { useState, useEffect } from 'react';
export function useUser(id: string) { /* ... */ }

// ✅ Good: hooks/use-user.ts or components/UserContext.tsx
import { useState, useEffect } from 'react';
export function useUser(id: string) { /* ... */ }
```

#### Organization Patterns

**Group by feature/domain:**
```
lib/
├── validation/
│   ├── user-validator.ts
│   ├── user-validator.spec.ts
│   ├── product-validator.ts
│   └── product-validator.spec.ts
├── formatters/
│   ├── date-formatter.ts
│   ├── date-formatter.spec.ts
│   ├── currency-formatter.ts
│   └── currency-formatter.spec.ts
├── api/
│   ├── user-client.ts
│   ├── user-client.spec.ts
│   ├── fetch-factory.ts
│   └── fetch-factory.spec.ts
├── types/
│   ├── user.ts
│   ├── product.ts
│   └── common.ts
└── utils.ts  # General utilities, cn() helper from shadcn/ui
```

**File naming:**
- Use `kebab-case` for all files in `lib/`
- Test files: `*.spec.ts` or `*.test.ts` co-located with implementation
- Types: `*.types.ts` or just `*.ts` if the file is only types

#### Component-Local vs. Shared `lib/`

**Component-local `utils.ts`:**
When business logic is used by a single component, create `utils.ts` in the component folder:

```
components/
  UserProfile/
    UserProfile.tsx      # Component UI
    utils.ts             # Business logic specific to UserProfile
    utils.spec.ts        # Tests for utils
    index.ts
```

**Shared `lib/`:**
When business logic is used by multiple components or API routes, move it to `lib/`:

```typescript
// Used by multiple components → lib/
lib/validation/email-validator.ts

// Used by only UserProfile → component-local
components/UserProfile/utils.ts
```

#### Extract Pattern: From Component to `lib/`

**Before: Business logic in component**
```typescript
// ❌ Bad: Business logic mixed with UI
export function UserForm() {
  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = (data: FormData) => {
    if (!validateEmail(data.email)) {
      // validation error
    }
  };

  return <form onSubmit={handleSubmit}>...</form>;
}
```

**After: Business logic extracted to `lib/`**
```typescript
// ✅ Good: lib/validation/email-validator.ts
export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ✅ Good: components/UserForm/index.tsx
import { validateEmail } from '@/lib/validation/email-validator';

export function UserForm() {
  const handleSubmit = (data: FormData) => {
    if (!validateEmail(data.email)) {
      // validation error
    }
  };

  return <form onSubmit={handleSubmit}>...</form>;
}
```

#### Testing `lib/` Code

All code in `lib/` must be unit tested with Jest. Since it's pure functions with no React dependencies, tests are straightforward:

```typescript
// lib/validation/email-validator.spec.ts
import { describe, it, expect } from '@jest/globals';
import { validateEmail } from './email-validator';

describe('email-validator', () => {
  describe('validateEmail', () => {
    it('returns true for valid email', () => {
      // arrange
      const email = 'user@example.com';

      // act
      const result = validateEmail(email);

      // assert
      expect(result).toBe(true);
    });

    it('returns false for invalid email', () => {
      // arrange
      const email = 'invalid-email';

      // act
      const result = validateEmail(email);

      // assert
      expect(result).toBe(false);
    });
  });
});
```

#### Summary: `lib/` Checklist

Before adding code to `lib/`, ask:
- [ ] Is this pure business logic with no React dependencies?
- [ ] Can this be tested with Jest without rendering components?
- [ ] Is this used by multiple components/routes OR will be in the future?
- [ ] Does this implement domain knowledge or business rules?

If yes to all → put it in `lib/`
If no → consider component-local `utils.ts` or `hooks/` folder

## Monorepo Library Organization - Industry Standards

In an Nx monorepo, there are TWO types of `lib` locations:

1. **App-specific `lib/`**: `apps/web/src/lib/` - Business logic specific to that app
2. **Shared workspace libraries**: `packages/` or `libs/` - Code shared across multiple apps

### When to Create a Shared Library Package

**Create a shared library when:**
- Code is used by 2+ applications
- Code represents a distinct domain or feature
- Code needs independent versioning or testing
- Code could be published as a standalone package

**Keep in app-specific `lib/` when:**
- Code is used only by one application
- Code is tightly coupled to app-specific UI or routing
- Code is small utility functions (< 3 functions)

### Shared Library Organization Patterns

**Pattern 1: By Domain/Feature (Recommended)**
```
packages/
├── auth/                    # Authentication domain
│   ├── src/
│   │   ├── lib/
│   │   │   ├── validators/
│   │   │   ├── services/
│   │   │   └── types/
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
├── users/                   # User management domain
│   ├── src/
│   │   ├── lib/
│   │   └── index.ts
│   └── package.json
└── products/                # Product catalog domain
    ├── src/
    │   ├── lib/
    │   └── index.ts
    └── package.json
```

**Pattern 2: By Layer (Alternative)**
```
packages/
├── ui-components/           # Shared UI components
│   ├── src/
│   │   ├── Button/
│   │   ├── Card/
│   │   └── index.ts
│   └── package.json
├── utils/                   # Shared utilities
│   ├── src/
│   │   ├── formatters/
│   │   ├── validators/
│   │   └── index.ts
│   └── package.json
├── data-access/            # API clients and data fetching
│   ├── src/
│   │   ├── api/
│   │   ├── types/
│   │   └── index.ts
│   └── package.json
└── types/                  # Shared TypeScript types
    ├── src/
    │   └── index.ts
    └── package.json
```

### Library Naming Conventions

**Nx/npm naming:**
```json
// packages/auth/package.json
{
  "name": "@my-workspace/auth",
  "version": "1.0.0"
}
```

**Import convention:**
```typescript
// ✅ Good: Import from workspace package
import { validateEmail } from '@my-workspace/auth';
import { Button } from '@my-workspace/ui-components';

// ❌ Bad: Relative imports across apps
import { validateEmail } from '../../../packages/auth/src/lib/validators';
```

### Library Dependency Rules

**Enforce architectural boundaries:**

1. **Apps can depend on libraries** ✅
2. **Libraries can depend on other libraries** ✅ (with constraints)
3. **Libraries cannot depend on apps** ❌
4. **Libraries should minimize dependencies on other libraries** ⚠️

```typescript
// ✅ Good: App imports from library
// apps/web/src/app/page.tsx
import { validateUser } from '@my-workspace/auth';

// ✅ Good: Library imports from library (same domain)
// packages/auth/src/lib/service.ts
import { User } from '@my-workspace/types';

// ❌ Bad: Library imports from app
// packages/auth/src/lib/service.ts
import { config } from '../../../apps/web/src/config';

// ⚠️ Caution: Cross-domain library dependencies
// packages/products/src/lib/service.ts
import { validateUser } from '@my-workspace/auth'; // Consider if this is necessary
```

### Nx Library Tags (Optional but Recommended)

Use tags to enforce dependency constraints:

```json
// packages/auth/project.json
{
  "tags": ["scope:shared", "type:data-access"]
}

// packages/ui-components/project.json
{
  "tags": ["scope:shared", "type:ui"]
}

// nx.json
{
  "targetDefaults": {
    "build": {
      "dependsOn": ["^build"]
    }
  },
  "namedInputs": {
    "default": ["{projectRoot}/**/*"]
  }
}
```

### Creating a New Shared Library

**Using Nx generators:**
```bash
# Generate a new TypeScript library
npx nx g @nx/js:lib auth --directory=packages/auth

# Generate a new React library
npx nx g @nx/react:lib ui-components --directory=packages/ui-components
```

**Manual creation:**
```bash
# 1. Create directory structure
mkdir -p packages/auth/src/lib

# 2. Create package.json
cat > packages/auth/package.json <<EOF
{
  "name": "@my-workspace/auth",
  "version": "1.0.0",
  "main": "./src/index.ts"
}
EOF

# 3. Create tsconfig.json
cat > packages/auth/tsconfig.json <<EOF
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist"
  },
  "include": ["src/**/*"]
}
EOF

# 4. Create barrel export
cat > packages/auth/src/index.ts <<EOF
export * from './lib/validators';
export * from './lib/types';
EOF
```

### Library Best Practices

**1. Single Responsibility**
Each library should have ONE clear purpose:
```
✅ Good: @my-workspace/email-validation
❌ Bad: @my-workspace/utils (too broad)
```

**2. Minimal Public API**
Export only what consumers need:
```typescript
// packages/auth/src/index.ts
// ✅ Good: Expose only public API
export { validateEmail } from './lib/validators/email-validator';
export type { User, AuthResult } from './lib/types';

// ❌ Bad: Expose everything
export * from './lib/validators';
export * from './lib/services';
export * from './lib/utils';
export * from './lib/helpers';
```

**3. No Barrel Files for Internal Organization**
```typescript
// ❌ Bad: Internal barrel files
// packages/auth/src/lib/validators/index.ts
export * from './email-validator';
export * from './password-validator';

// ✅ Good: Direct exports in package entry
// packages/auth/src/index.ts
export { validateEmail } from './lib/validators/email-validator';
export { validatePassword } from './lib/validators/password-validator';
```

**4. Version Control**
For publishable libraries:
```json
// packages/auth/package.json
{
  "name": "@my-workspace/auth",
  "version": "1.2.3",  // Semantic versioning
  "private": false,     // If publishing externally
  "dependencies": {
    // Only runtime dependencies
  },
  "devDependencies": {
    // Build and test dependencies
  }
}
```

**5. Independent Testing**
Each library should have its own tests:
```
packages/auth/
├── src/
│   ├── lib/
│   │   ├── validators/
│   │   │   ├── email-validator.ts
│   │   │   └── email-validator.spec.ts
│   │   └── types/
│   └── index.ts
├── jest.config.ts
└── package.json
```

### Library Documentation

**Each library should have a README:**
```markdown
# @my-workspace/auth

Authentication and authorization utilities.

## Installation

```typescript
import { validateEmail, validatePassword } from '@my-workspace/auth';
```

## API

### `validateEmail(email: string): boolean`

Validates email format.

**Example:**
```typescript
const isValid = validateEmail('user@example.com'); // true
```

### `validatePassword(password: string): ValidationResult`

Validates password strength.

**Example:**
```typescript
const result = validatePassword('SecurePass123!');
// { valid: true, errors: [] }
```
```

### Circular Dependency Prevention

**Problem:**
```typescript
// ❌ Bad: Circular dependency
// packages/auth/src/lib/service.ts
import { User } from '@my-workspace/users';

// packages/users/src/lib/service.ts
import { validateAuth } from '@my-workspace/auth';
```

**Solution: Extract shared types**
```typescript
// ✅ Good: Shared types package
// packages/types/src/index.ts
export interface User { /* ... */ }

// packages/auth/src/lib/service.ts
import { User } from '@my-workspace/types';

// packages/users/src/lib/service.ts
import { User } from '@my-workspace/types';
import { validateAuth } from '@my-workspace/auth';
```

### Monorepo Library Checklist

Before creating a new shared library:
- [ ] Will this be used by 2+ apps or could be in the future?
- [ ] Does this represent a cohesive domain or feature?
- [ ] Can this be tested independently?
- [ ] Is the public API well-defined and minimal?
- [ ] Are dependencies clearly documented?
- [ ] Does this avoid circular dependencies?

If yes to all → create shared library
If no → keep in app-specific `lib/`

## Common Commands

### Development
```bash
# Start dev server for web app
npx nx dev web

# Build for production
npx nx build web

# Serve production build
npx nx start web

# Run unit tests
npx nx test web

# Run e2e tests
npx nx e2e web-e2e

# Lint code
npx nx lint web

# Typecheck
npx nx typecheck web
```

### Workspace Management
```bash
# Show project details and available targets
npx nx show project web

# Visualize project dependency graph
npx nx graph

# List all installed plugins
npx nx list

# Generate new Next.js app
npx nx g @nx/next:app <app-name>

# Generate new React library
npx nx g @nx/react:lib <library-name>

# Format code with Prettier
npx nx format:write

# Check formatting
npx nx format:check
```

### Running Multiple Projects
```bash
# Run affected tests (only changed projects)
npx nx affected:test

# Run affected builds
npx nx affected:build

# Run affected linting
npx nx affected:lint
```

## Nx Configuration

This workspace uses Nx plugins for automatic task inference rather than explicit `project.json` files. Tasks are inferred from:
- `@nx/next/plugin`: Provides dev, build, start, serve-static targets
- `@nx/jest/plugin`: Provides test target
- `@nx/playwright/plugin`: Provides e2e target
- `@nx/eslint/plugin`: Provides lint target
- `@nx/js/typescript`: Provides typecheck target

### Adding New Projects

When creating new apps/libraries:
- Use generators: `npx nx g @nx/next:app` or `npx nx g @nx/react:lib`
- Default style: CSS
- Linter: ESLint (configured)
- New projects automatically integrate with workspace configuration

### Next.js App Router Patterns

- Use `src/app/` directory for pages and layouts
- API routes in `src/app/api/` as route handlers (route.ts files)
- Server components by default, add 'use client' for client components
- Environment variables: Use `.env.local` for local development

### Styling with Tailwind CSS

- Global styles and Tailwind directives: `apps/web/src/app/global.css`
- Configuration: `tailwind.config.js` at root
- CSS variables for theming defined in global.css
- Use utility classes directly in JSX

### shadcn/ui Components

- Configuration: `components.json` at root
- Component location: `apps/web/src/components/ui/`
- Utility function: `apps/web/src/lib/utils.ts` (cn helper for class merging)
- Add components: `npx shadcn@latest add [component-name]`
- Components are copied into your codebase (not installed as dependencies)
- Fully customizable - edit component files directly as needed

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
export type Result<TData, TError = Error> =
  | { success: true; data: TData }
  | { success: false; error: TError };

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

## Summary

The key is to write clean, testable, functional code that evolves through small, safe increments. Every change should be driven by a test that describes the desired behavior, and the implementation should be the simplest thing that makes that test pass. When in doubt, favor simplicity and readability over cleverness.
