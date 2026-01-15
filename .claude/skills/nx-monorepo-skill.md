# Auto-generated from CLAUDE.md refactor

# Nx Monorepo Library Organization Skill

In an Nx monorepo, there are TWO types of `lib` locations:

1. **App-specific `lib/`**: `apps/web/src/lib/` - Business logic specific to that app
2. **Shared workspace libraries**: `packages/` or `libs/` - Code shared across multiple apps

## When to Create a Shared Library Package

**Create a shared library when:**
- Code is used by 2+ applications
- Code represents a distinct domain or feature
- Code needs independent versioning or testing
- Code could be published as a standalone package

**Keep in app-specific `lib/` when:**
- Code is used only by one application
- Code is tightly coupled to app-specific UI or routing
- Code is small utility functions (< 3 functions)

## Shared Library Organization Patterns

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

## Library Naming Conventions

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

## Library Dependency Rules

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

## Nx Library Tags (Optional but Recommended)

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

## Creating a New Shared Library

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

## Library Best Practices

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

## Library Documentation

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

## Circular Dependency Prevention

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

## Monorepo Library Checklist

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
