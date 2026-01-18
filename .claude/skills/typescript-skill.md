# Auto-generated from CLAUDE.md refactor

# TypeScript Guidelines Skill

## Strict Mode Requirements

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

## Type Definitions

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

## Documentation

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
