<!--
Sync Impact Report:
- Version: 1.0.0 → 1.1.0
- Change Type: MINOR (new principles added, existing principles expanded)
- Modified Principles:
  * I. Monorepo Organization → Expanded with lib/ folder principles and shared library guidance
  * III. Test-Driven Development → Expanded with behavior-driven testing, coverage targets, refactoring guidance
  * IV. Component Architecture → Expanded with self-contained components pattern
  * VII. API Routes & Data Fetching → Clarified with Next.js 16 patterns
- Added Sections:
  * VIII. Clean Architecture (Domain/Application/Infrastructure layers)
  * IX. Functional Programming (Immutability, pure functions, composition)
  * X. lib/ Folder Organization (What goes in lib/, component-local vs shared)
  * XI. Accessibility (WCAG 2.2 AA compliance checklist)
  * XII. Security (Input validation, secrets management, API security)
  * XIII. Code Style Standards (Naming, formatting, no comments philosophy)
  * Code Quality Standards → Performance section expanded with concurrency and database optimization
  * Development Workflow → Refactoring section added as critical third step
- Removed Sections: None
- Templates Status:
  ✅ spec-template.md: Constitution check section ready for new principles
  ✅ plan-template.md: Constitution check gate present, supports new architectural principles
  ✅ tasks-template.md: Task structure supports TDD, independent testing, and modular principles
- Follow-up TODOs: None - all placeholders filled
-->

# Nx Next.js React Monorepo Constitution

## Core Principles

### I. Monorepo Organization

Every application and shared library lives within the Nx monorepo structure. Applications MUST
reside in `apps/` and shared libraries MUST reside in `packages/` or `libs/` as defined by Nx
conventions. Each project MUST have a clear, single purpose. No organizational-only projects are
permitted. All projects MUST be independently buildable and testable through Nx targets.

**lib/ Folder Discipline**: Business logic with zero React dependencies MUST go in `lib/` folders
(app-specific or shared). React hooks go in `hooks/` folders or co-located with components. When
business logic is used by a single component, create `utils.ts` in the component folder. When used
by multiple components or API routes, move it to app-specific `lib/`. When used by 2+ apps, create
a shared library package in `packages/`.

**Shared Library Creation**: Only create shared library packages when code is used by 2+
applications, represents a distinct domain/feature, or needs independent versioning. Libraries
MUST have minimal public APIs, avoid circular dependencies, and follow single responsibility
principle. Libraries can depend on other libraries but never on apps. Prefer domain-based
organization (`@workspace/auth`, `@workspace/users`) over layer-based (`@workspace/utils`).

**Rationale**: Nx provides powerful caching, task orchestration, and dependency management. Proper
organization with clear `lib/` boundaries enables efficient builds, testable business logic, and
scalable team collaboration. Shared libraries prevent duplication while maintaining independence.

### II. Type Safety First

TypeScript MUST be used for all code. Type `any` is forbidden except where external library
limitations require it, and such cases MUST be documented with a comment explaining why. All public
APIs, component props, and function signatures MUST have explicit type annotations. Implicit `any`
via missing types is not acceptable. TypeScript strict mode MUST be enabled with
`noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, and `noFallthroughCasesInSwitch`.

**Rationale**: TypeScript catches errors at compile time, provides superior IDE support, serves as
living documentation, and enables confident refactoring across the monorepo. Strict mode prevents
entire classes of bugs.

### III. Test-Driven Development

Tests MUST be written before implementation. The Red-Green-Refactor cycle is mandatory:

1. **Red**: Write a failing test for desired behavior (NO production code until failing test exists)
2. **Green**: Write MINIMUM code to make the test pass (resist over-engineering)
3. **Refactor**: Assess code for improvement opportunities (only refactor if it adds value)

**Behavior-Driven Testing**: Tests verify expected behavior treating implementation as a black box.
Test through public APIs exclusively - internals invisible to tests. No 1:1 mapping between test
files and implementation files. Code MUST aim for 90% coverage with mandatory minimum of 80%
(lines, branches, functions, statements). Avoid mocking unless necessary - prefer real behavior
except for network calls.

**Test Naming**: Avoid word "should" in tests. Good: "throws when input is invalid". Bad: "should
throw when input is invalid". Structure tests with clear "arrange", "act", "assert" comments.

**Test Organization by Layer**:

- **Unit Tests**: Co-located with source code as `.spec.ts` or `.test.ts` files (e.g., `lib/validator.spec.ts`, `schemas/user.schemas.spec.ts`)
- **Component/Integration Tests**: Stored in dedicated, separate test apps (e.g., `apps/admin-api-component-tests/src/tests/`) for realistic infrastructure testing with testcontainers, databases, and external services
- **E2E Tests**: Stored in dedicated E2E test apps (e.g., `apps/admin-e2e/`) for complete user workflow validation

**Rationale**: TDD ensures testable, modular code. Writing tests first clarifies requirements,
prevents over-engineering, and produces comprehensive test suites enabling confident changes.
Behavior-driven testing prevents brittle tests tied to implementation details. Separating component
tests into dedicated apps allows realistic infrastructure testing without polluting application code.

### IV. Component Architecture

React components MUST follow these rules:

- Server components by default (Next.js App Router); add `'use client'` only when necessary
- One component per file with co-located tests as `.spec.ts` or `.test.ts` files next to source (not in separate `specs/` or `__tests__/` directories)
- Props interfaces explicitly typed using `React.ComponentPropsWithoutRef<'element'>`
- Use `React.FC<Props>` with `React.forwardRef` pattern for component definitions
- Always set `displayName` for better debugging in React DevTools
- Apply `Readonly<>` to props for immutability
- Shared UI components in `apps/web/src/components/ui/` (shadcn/ui pattern)
- Business logic extracted to `lib/` or component-local `utils.ts`, never embedded in JSX

**Self-Contained Components**: Components should be self-contained, managing their own state and
side effects rather than relying on parent orchestration. Prefer passing raw data and letting
components handle transformations. Example: `<UserCard userId={userId} />` instead of
`<UserCard user={derived} onUpdate={callback} />`.

**Rationale**: Clear component boundaries improve reusability, testability, and maintainability.
Server components reduce bundle size and improve performance. Self-contained components improve
encapsulation and reduce parent coupling.

### V. Styling Discipline

Tailwind CSS utility classes MUST be used for all styling. Custom CSS MUST be limited to
`global.css` for theme variables and true global styles. Component-specific CSS files are
forbidden. Use the `cn()` utility from `apps/web/src/lib/utils.ts` for conditional class merging.
shadcn/ui components MUST be customized by editing their source files, not overridden with custom
CSS.

**Rationale**: Utility-first CSS reduces CSS bloat, makes styles colocated and searchable, and
prevents specificity wars. Theme variables enable consistent design tokens.

### VI. Nx Task Conventions

All build, test, lint, and dev tasks MUST be executable via Nx commands (`npx nx <target>
<project>`). Task inference from plugins is preferred over explicit `project.json` configuration.
Running affected commands (`npx nx affected:test`) before pushing is mandatory to validate only
changed projects. Use Nx generators for creating new apps/libraries: `npx nx g @nx/next:app` or
`npx nx g @nx/react:lib`.

**Rationale**: Nx caching and orchestration dramatically speed up CI/CD. Affected commands prevent
wasting time on unchanged projects. Generators ensure consistency.

### VII. API Routes & Data Fetching

API routes MUST be implemented as Next.js route handlers in `src/app/api/` using the App Router
pattern. Route handlers MUST return proper HTTP status codes and use TypeScript for
request/response types. Server-side data fetching MUST use async server components. Client-side
fetching (when necessary) MUST use appropriate data fetching libraries for caching and optimistic
updates.

**Rationale**: App Router patterns optimize performance with server-side rendering and streaming.
Explicit types prevent runtime errors. Caching libraries reduce redundant requests.

### VIII. Clean Architecture

Code MUST follow Clean Architecture with strict separation of Domain, Application, and
Infrastructure layers when appropriate for the feature's complexity.

**Domain Layer** (Core Business Logic): Pure business logic, entities, value objects. No framework
dependencies. Example: `user.entity.ts`, `validator.ts`, `result.ts`.

**Application Layer** (Use Cases): Orchestration, DTOs, facades. Depends on Domain only. Example:
`user-facade.ts`, `user.dto.ts`.

**Infrastructure Layer** (External Systems): Database, APIs, framework code. Depends on
Application/Domain via interfaces. Example: `database-repository.ts`, `api-routes.ts`.

**Dependency Rule**: Dependencies MUST point inward only (Infrastructure → Application → Domain).
Use Repository Pattern for data access through interfaces. Use DTO Pattern for API
requests/responses - never expose domain entities directly. Group code by feature
(`/src/features/user`) not by type.

**Rationale**: Clean Architecture enforces separation of concerns, making code testable,
maintainable, and adaptable to changing requirements. Clear boundaries enable independent testing
and replacement of external dependencies.

### IX. Functional Programming

Follow "functional light" approach:

- **No data mutation** - work with immutable data structures (use spread operators, not `push()`)
- **Pure functions** wherever possible (same input = same output, no side effects)
- **Composition** as primary mechanism for code reuse
- Use array functional methods (`map`, `filter`, `reduce`) when logic is simple
- Use imperative loops for complex accumulation/logic when clearer than functional approach

**Rationale**: Immutability prevents bugs from unexpected state changes. Pure functions are easy to
test and reason about. Composition enables flexible code reuse without inheritance complexity.

### X. lib/ Folder Organization

The `lib/` folder is for **pure business logic and utilities with zero React dependencies**.

**MUST go in lib/**:

- Validation logic, data transformation, business calculations
- API client functions (fetch wrappers, no hooks)
- Domain logic implementing business rules
- Type definitions, constants, utilities

**MUST NOT go in lib/**:

- React hooks (use `hooks/` folder or co-locate with components)
- React components, context/providers
- JSX/TSX files or anything importing React

**Component-local vs Shared**: When business logic is used by single component, create `utils.ts`
in component folder. When used by multiple components/routes, move to app-specific `lib/`. When
used by 2+ apps, create shared library package.

**Rationale**: Zero-React dependency enables testing with Jest without rendering components.
Business logic reusability across components and API routes. Clear separation of concerns between
UI and business logic.

### XI. Accessibility (WCAG 2.2 AA)

Every pull request MUST verify:

- [ ] Keyboard operable (tab navigation, enter/space activation)
- [ ] Contrast ratios: 4.5:1 text, 3:1 large text/UI elements
- [ ] Dynamic changes use `aria-live` or `role="status|alert"`
- [ ] Forms have `<label htmlFor>`, errors with `aria-invalid` + `aria-describedby`
- [ ] Interactive states use `aria-expanded`/`aria-selected`/`aria-pressed`
- [ ] Semantic HTML over ARIA (use native elements when possible)
- [ ] Skip links present for keyboard navigation
- [ ] Heading levels not skipped (h1 → h2 → h3, never h1 → h3)
- [ ] Links are context-independent (avoid "click here")
- [ ] Touch targets minimum 44×44px

Use `:focus-visible` for keyboard-only focus indicators. Never use `<div onClick>` - use proper
semantic elements. Test with keyboard only, screen readers, and automated tools.

**Rationale**: Accessibility is not optional. WCAG 2.2 AA compliance ensures usability for all
users including those with disabilities, improves SEO, and is often legally required.

### XII. Security

**Input Validation**: Never trust input. Validate all incoming data (payloads, queries,
parameters). Use validation libraries (Zod, TypeBox) with explicit schemas. Sanitize user input
before rendering (XSS prevention). Use prepared statements/parameterized queries for all database
operations (injection prevention).

**Secrets Management**: All secrets MUST be accessed via environment variables. Hardcoding secrets
is forbidden. Never commit `.env` files to version control. Next.js uses `NEXT_PUBLIC_` prefix for
client-side variables - never expose secrets to client.

**API Security**: Check permissions at service/controller layer before execution. Configure CORS
explicitly - never use wildcard (`*`) in production. Implement CSRF tokens for state-changing
operations. Define strict CSP headers. Never expose stack traces in production API responses.

**Dependency Security**: Run `npm audit` regularly. Address high/critical vulnerabilities
immediately. Database users MUST have least privilege permissions.

**Rationale**: Security breaches are expensive and damage user trust. Defense in depth with
multiple layers prevents entire classes of vulnerabilities. Environment variables keep secrets
secure across environments.

### XIII. Code Style Standards

**Naming Conventions**:

- Functions: `camelCase`, verb-based (`calculatePrice`, `validateUser`)
- Types: `PascalCase` (`UserCreateRequest`, `ProductResponse`)
- Constants: `UPPER_SNAKE_CASE` for true constants, `camelCase` for configuration
- Files: React component folders `PascalCase` (`Button/`), React hooks `camelCase` starting with
  `use` (`useUser.ts`), everything else `kebab-case` (`user-validator.ts`)
- Test files: `*.spec.ts` or `*.test.ts`

**Formatting**:

- Single quotes (`'`) for TypeScript/JavaScript strings
- Double quotes (`"`) for JSX attributes
- Include trailing commas where valid (Prettier standard)
- Always include curly braces in conditional statements even for single statements

**Code Structure**:

- No nested if/else statements - use early returns and guard clauses
- Avoid deep nesting (max 2 levels)
- Keep functions small and focused on single responsibility
- Prefer flat, readable code over clever abstractions

**No Comments in Code**: Code should be self-documenting through clear naming and structure.
Comments indicate code is not clear enough. Extract magic numbers to named constants, conditions to
boolean functions. Exception: JSDoc for public APIs is required.

**Rationale**: Consistent naming and formatting reduce cognitive load. Self-documenting code with
clear names is more maintainable than comments that drift out of sync. Guard clauses and early
returns make code flow clearer.

## Code Quality Standards

### Linting and Formatting

ESLint MUST pass for all code (`npx nx lint <project>`). Prettier MUST be used for formatting
(`npx nx format:write`). No ESLint warnings or errors are acceptable in production code. Pre-commit
hooks SHOULD enforce formatting and linting.

**Rationale**: Consistent code style reduces cognitive load and eliminates bikeshedding. Automated
enforcement prevents style drift.

### Error Handling

All async operations MUST have error boundaries or try-catch blocks. User-facing errors MUST be
human-readable, not technical stack traces. Server-side errors MUST be logged with sufficient
context for debugging. API routes MUST return structured error responses with appropriate HTTP
status codes.

Use Result types (`{ success: true; data: T } | { success: false; error: E }`) or early returns
with exceptions. Define custom errors extending `Error` for business logic failures. Guard clauses
at function start, return success case at end.

**Rationale**: Graceful error handling improves user experience and simplifies debugging production
issues. Result types make error handling explicit and type-safe.

### Performance

**Concurrency**: Use `Promise.all()` to execute independent asynchronous operations in parallel.
Never use synchronous I/O in production code. Utilize Node.js Streams for large file I/O.

**Database Optimization**: Connection pooling required for all database connections. Avoid fetching
unnecessary attributes - use projection. Index frequently queried fields. Prevent N+1 queries -
use batch operations instead of loops.

**Bundle Optimization**: Use dynamic imports for code splitting (`React.lazy()`). Images MUST use
Next.js `<Image>` component with proper sizing and lazy loading. Bundle size MUST be monitored and
large increases investigated.

**Targets**: Lighthouse performance score MUST be >90 for production builds. API p95 latency <200ms
for standard operations.

**Rationale**: Fast applications improve user satisfaction and SEO. Performance regressions are
easier to prevent than fix later. Parallel execution and efficient database queries dramatically
improve response times.

## Development Workflow

### TDD Red-Green-Refactor Cycle

Every feature MUST follow this cycle for all business logic:

1. **Red**: Write failing test for desired behavior
   - NO production code until failing test exists
   - Test describes expected behavior, not implementation
   - Test uses real types/schemas, never redefined mocks

2. **Green**: Write MINIMUM code to make test pass
   - Resist urge to write more than needed
   - Simplest implementation that passes test
   - Only one failing test at a time

3. **Refactor**: Assess code for improvement opportunities
   - **Always assess** after green - this step is not optional
   - Only refactor if it adds genuine value
   - If code is already clean and expressive, move on
   - Commit before refactoring for safe rollback point
   - All tests must pass after refactoring
   - Abstract based on semantic meaning, not code similarity
   - DRY is about knowledge duplication, not code duplication

**Refactoring Checklist**:

- [ ] Refactoring improves the code (if not, skip it)
- [ ] All tests pass without modification
- [ ] Static analysis passes
- [ ] No new public APIs added
- [ ] Duplication removed was knowledge, not just code
- [ ] No speculative abstractions created

**Rationale**: Refactoring is the critical third step that keeps code clean. Assessing after every
green state prevents technical debt accumulation. Only refactoring when it adds value prevents
unnecessary churn.

### Feature Development Process

1. Features begin with specification in `.specify/specs/<feature-name>/spec.md`
2. Plan generated via `/speckit.plan` captures design decisions and architecture
3. Tasks broken down via `/speckit.tasks` with clear dependencies and priorities
4. Tests written first, implementation follows red-green-refactor cycle
5. Code review required before merging to main
6. All Nx targets (lint, test, typecheck) MUST pass in CI

**Rationale**: Structured workflow ensures features are well-designed, properly tested, and
reviewed before production. Specification artifacts provide documentation and traceability.

### Git Workflow

Branches MUST follow pattern `<issue-number>-<brief-description>`. Commits MUST use conventional
commits format (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`). Feature branches MUST be rebased
on main before merging. Main branch MUST always be deployable.

**Rationale**: Clean git history aids debugging and rollbacks. Deployable main enables continuous
delivery.

### Code Review Standards

All code changes MUST be reviewed by at least one other developer. Reviews MUST verify:

- Tests pass and cover new functionality (80-90% coverage)
- Tests written before implementation (red-green-refactor followed)
- TypeScript types are explicit and correct (no `any`, no type assertions without justification)
- Code follows constitution principles
- No obvious bugs or security issues
- Business logic extracted to `lib/`, not embedded in components
- Accessibility requirements met (keyboard navigation, ARIA, semantic HTML)
- Documentation updated if necessary

**Rationale**: Code review catches bugs, shares knowledge, and maintains code quality standards.
Multiple eyes prevent principle erosion.

## Governance

This constitution supersedes conflicting guidance in README, documentation, or comments. When in
doubt, constitution principles take precedence.

### Amendment Process

Constitution changes require:

1. Documented rationale for the change
2. Impact assessment on existing code and templates
3. Update to version following semantic versioning:
   - **MAJOR**: Backward-incompatible changes, principle removals, fundamental architecture shifts
   - **MINOR**: New principles added, expanded guidance, new mandatory sections
   - **PATCH**: Clarifications, typo fixes, wording improvements without semantic changes
4. Validation that all `.specify/templates/*.md` files remain consistent
5. Team consensus (for team projects) or maintainer approval

**Rationale**: Constitution stability is important, but flexibility for improvement is necessary.
Structured amendment process prevents hasty changes while allowing evolution.

### Compliance

All pull requests MUST verify compliance with relevant constitution principles during code review.
Unjustified complexity MUST be challenged and simplified. Runtime development guidance lives in
`CLAUDE.md` for AI assistant context and should align with constitution principles.

Constitution principles are enforced through:

- Code review checklist verification
- Automated linting and type checking in CI
- Test coverage requirements (80-90%)
- Accessibility testing with automated tools
- Security scanning with `npm audit`

**Rationale**: Active enforcement prevents principle erosion. Clear guidance location prevents
confusion. Automated checks catch violations early.

### Documentation Synchronization

When constitution is amended:

1. Update `CLAUDE.md` with detailed implementation guidance for new principles
2. Update `.specify/templates/spec-template.md` if new requirements affect specifications
3. Update `.specify/templates/plan-template.md` Constitution Check section with new gates
4. Update `.specify/templates/tasks-template.md` if new task categories emerge
5. Update project README if user-facing changes occur

**Rationale**: Constitution amendments must propagate to all dependent documents to maintain
consistency. CLAUDE.md provides detailed "how-to" while constitution provides "what and why".

**Version**: 1.1.0 | **Ratified**: 2026-01-14 | **Last Amended**: 2026-01-14
