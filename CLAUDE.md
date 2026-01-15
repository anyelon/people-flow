# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Nx monorepo with Next.js 16, React 19, and TypeScript. Testing setup includes Jest for unit tests and Playwright for e2e tests.

**Current Apps:**
- `web`: Main Next.js application (apps/web)
- `web-e2e`: Playwright e2e tests for web app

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

## Skills Reference

For detailed technology-specific guidelines, refer to these skill files in `.claude/skills/`:

- **[clean-architecture-skill.md](./.claude/skills/clean-architecture-skill.md)**: Domain/Application/Infrastructure layers, SOLID principles, Repository/DTO patterns
- **[nextjs-skill.md](./.claude/skills/nextjs-skill.md)**: Next.js 16 App Router, environment variables, performance optimization, shadcn/ui
- **[react-skill.md](./.claude/skills/react-skill.md)**: Component patterns, hooks, file structure, `lib/` folder principles, self-contained components
- **[testing-skill.md](./.claude/skills/testing-skill.md)**: Behavior-driven testing, Jest, Playwright E2E, Page Object Model, test organization
- **[typescript-skill.md](./.claude/skills/typescript-skill.md)**: Strict mode, type definitions, TSDoc documentation, no `any` policy
- **[nx-monorepo-skill.md](./.claude/skills/nx-monorepo-skill.md)**: Shared libraries, dependency rules, Nx commands, workspace management
- **[security-skill.md](./.claude/skills/security-skill.md)**: Input validation, secrets management, API security, dependency security
- **[accessibility-skill.md](./.claude/skills/accessibility-skill.md)**: WCAG 2.2 AA compliance, keyboard navigation, ARIA patterns
- **[performance-skill.md](./.claude/skills/performance-skill.md)**: Concurrency, database optimization, API best practices, caching

## Active Technologies
- TypeScript 5.9 + Firebase Admin SDK, MongoDB driver, Fastify, Next.js 16, React 19, GCP Cloud Logging SDK, Scalar (OpenAPI docs), testcontainers (component testing) (001-firebase-auth-flow)
- MongoDB for user profiles and RBAC configuration, Firebase Authentication for user accounts and session managemen (001-firebase-auth-flow)
- TypeScript 5.9 + Firebase Admin SDK, MongoDB driver, Fastify, Next.js 16, React 19, Console logging (dev) / GCP Cloud Logging SDK (prod), Scalar (OpenAPI docs), testcontainers (component testing) (001-firebase-auth-flow)

## Recent Changes
- 001-firebase-auth-flow: Added TypeScript 5.9 + Firebase Admin SDK, MongoDB driver, Fastify, Next.js 16, React 19, GCP Cloud Logging SDK, Scalar (OpenAPI docs), testcontainers (component testing)
- 2026-01-15: Refactored CLAUDE.md into modular skill-based architecture with 9 specialized skill files in `.claude/skills/` directory
