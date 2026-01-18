# Auto-generated from CLAUDE.md refactor

# React Standards Skill

## Core Principles

- Keep components small and focused
- Use functional components + hooks
- **Separate concerns**: Keep UI logic (rendering) separate from business logic (data fetching, transformation)
- **Memoize expensive operations**: use `useMemo` or `useCallback` for derived values and functions passed as props to child components
- Wrap child components with `React.memo()` when appropriate
- **Use ES2025 features where appropriate**

## Blessed Libraries

- **clsx**: Class name composition
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: Accessible component library
- **class-variance-authority**: Component variant management

## Key Patterns

### No Barrel Files

```typescript
// ❌ Bad: Barrel file imports
import { Button, Card, Modal } from './components';

// ✅ Good: Direct imports
import { Button } from './components/Button';
import { Card } from './components/Card';
```

### Unique IDs with useId()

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

### Never Use Index as Key

```typescript
// ❌ Bad: Array index as key
items.map((item, index) => <Item key={index} {...item} />)

// ✅ Good: Unique, stable identifier
items.map((item) => <Item key={item.id} {...item} />)
```

### Component Variations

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

## ⚛️ React Components Coding Style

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

## File Structure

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

## The `lib/` Folder - Core Principles

The `lib/` folder is for **pure business logic and utilities with zero React dependencies**. This separation enables:
- **Testability**: Pure functions are easy to test with Jest
- **Reusability**: Business logic can be used across components, API routes, and other contexts
- **Maintainability**: Clear separation of concerns between UI and business logic

### What Goes in `lib/`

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

### Organization Patterns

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

### Component-Local vs. Shared `lib/`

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

### Extract Pattern: From Component to `lib/`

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

### Testing `lib/` Code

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

### Summary: `lib/` Checklist

Before adding code to `lib/`, ask:
- [ ] Is this pure business logic with no React dependencies?
- [ ] Can this be tested with Jest without rendering components?
- [ ] Is this used by multiple components/routes OR will be in the future?
- [ ] Does this implement domain knowledge or business rules?

If yes to all → put it in `lib/`
If no → consider component-local `utils.ts` or `hooks/` folder
