# Validation Guidelines Skill

## Overview

This project uses **Zod** for all runtime validation with TypeScript type inference. Zod provides type-safe validation schemas that serve as both runtime validators and TypeScript type definitions.

### When to Use Zod

- ✅ **All user input validation** (forms, API requests)
- ✅ **External data validation** (API responses, file uploads)
- ✅ **Environment variable validation**
- ✅ **Configuration validation**
- ✅ **Database data validation** (in/out transformations)
- ❌ **NOT for internal function parameters** (use TypeScript types)

## Shared Library Architecture (NON-NEGOTIABLE)

**CRITICAL**: All validation schemas MUST live in `libs/validation`, never in individual apps.

```
libs/
  validation/
    src/
      lib/
        schemas/
          auth.schemas.ts        # Authentication schemas
          auth.schemas.spec.ts   # Authentication schema tests
          user.schemas.ts        # User profile schemas
          user.schemas.spec.ts   # User schema tests
      index.ts                   # Public exports
```

### Why Shared Library?

1. **Single source of truth**: All apps validate with identical rules
2. **Type consistency**: Same TypeScript types across frontend and backend
3. **Easier maintenance**: Update validation in one place
4. **Reusability**: New apps automatically have access to all schemas
5. **Testability**: Schemas tested independently of apps

### Import Pattern

```typescript
// ✅ Always import from workspace package
import { emailSchema, signUpFormSchema } from '@my-workspace/validation';

// ❌ Never import directly from path
import { emailSchema } from '../../../libs/validation/src/lib/schemas/auth.schemas';
```

## Schema Organization

### File Structure

Each domain gets its own schema file with co-located tests:

```typescript
// libs/validation/src/lib/schemas/auth.schemas.ts

/**
 * Email validation schema (FR-002)
 * - Trims whitespace
 * - Normalizes to lowercase
 * - Validates RFC 5322 format
 */
export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')
  .toLowerCase();

/**
 * Password validation schema (FR-004)
 * Requirements: 8+ chars, uppercase, lowercase, number, special character
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

// Compose schemas into forms
export const signUpFormSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: firstNameSchema,
  lastName: lastNameSchema,
});

// Export inferred types
export type SignUpFormInput = z.infer<typeof signUpFormSchema>;
export type SignInFormInput = z.infer<typeof signInFormSchema>;
```

### Naming Conventions

- **Primitive schemas**: `emailSchema`, `passwordSchema`, `phoneSchema`
- **Object schemas**: `signUpFormSchema`, `userProfileSchema`, `createPostSchema`
- **Inferred types**: Match schema name - `SignUpFormInput`, `UserProfileInput`
- **Use descriptive names**: `passwordSchema` not `pwdSchema`

## Type Inference Best Practices

### Always Use z.infer<>

```typescript
// ✅ Good: Derive types from schemas
export const userSchema = z.object({
  id: z.string(),
  email: emailSchema,
  firstName: z.string(),
  lastName: z.string(),
});

export type User = z.infer<typeof userSchema>;

// ❌ Bad: Define types separately (can drift from schema)
export type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
};
```

### Schema as Source of Truth

```typescript
// ✅ Good: Schema defines structure
const configSchema = z.object({
  apiUrl: z.string().url(),
  timeout: z.number().min(0),
  retries: z.number().min(0).max(10).default(3),
});

type Config = z.infer<typeof configSchema>;

// Use schema for validation AND types
const config: Config = configSchema.parse(process.env);
```

## Data Transformations

### Common Transformations

```typescript
// Email: trim and lowercase
export const emailSchema = z
  .string()
  .trim()
  .email()
  .toLowerCase();

// Name: trim whitespace only
export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(50, 'Name must be 1-50 characters');

// Phone: remove formatting
export const phoneSchema = z
  .string()
  .transform(phone => phone.replace(/\D/g, ''))
  .pipe(z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'));

// Date: parse to Date object
export const dateSchema = z
  .string()
  .transform(str => new Date(str))
  .pipe(z.date());
```

### Transform Order Matters

```typescript
// ✅ Correct order: normalize → validate → transform
export const emailSchema = z
  .string()           // 1. Ensure string
  .trim()            // 2. Normalize whitespace
  .email()           // 3. Validate format
  .toLowerCase();    // 4. Normalize case

// ❌ Wrong order: validates before normalization
export const emailSchema = z
  .string()
  .email()           // Validates before trimming!
  .trim()
  .toLowerCase();
```

## Error Handling

### Custom Error Messages

```typescript
// ✅ Good: User-friendly, specific messages
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

// ❌ Bad: Generic or missing messages
export const passwordSchema = z
  .string()
  .min(8)                    // No message
  .regex(/[A-Z]/, 'Invalid') // Too generic
```

### Extracting Errors

```typescript
// ✅ Good: Use safeParse and extract first error
const result = signUpFormSchema.safeParse(data);

if (!result.success) {
  const firstError = result.error.issues[0].message;
  return { success: false, error: firstError };
}

// Access specific field errors
const emailError = result.error.issues.find(
  issue => issue.path[0] === 'email'
)?.message;

// ❌ Bad: Use parse (throws exceptions)
try {
  const data = signUpFormSchema.parse(input);
} catch (error) {
  // Exception-based error handling is less clear
}
```

### Error Structure

```typescript
// Zod error structure
{
  success: false,
  error: {
    issues: [
      {
        code: 'too_small',
        minimum: 8,
        type: 'string',
        inclusive: true,
        message: 'Password must be at least 8 characters',
        path: ['password']
      }
    ]
  }
}

// Extract first error message
const errorMessage = result.error.issues[0].message;
```

## Schema Composition

### Reusing Schemas

```typescript
// Base schemas
export const emailSchema = z.string().trim().email().toLowerCase();
export const passwordSchema = z.string().min(8)...;

// Compose into different forms
export const signInFormSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'), // Simpler for sign-in
});

export const signUpFormSchema = z.object({
  email: emailSchema,
  password: passwordSchema, // Full validation for sign-up
  firstName: firstNameSchema,
  lastName: lastNameSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
  confirmPassword: passwordSchema,
}).refine(data => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});
```

### Extending Schemas

```typescript
// Base user schema
const baseUserSchema = z.object({
  email: emailSchema,
  firstName: firstNameSchema,
  lastName: lastNameSchema,
});

// Extend for creation (requires password)
export const createUserSchema = baseUserSchema.extend({
  password: passwordSchema,
});

// Extend for update (all optional)
export const updateUserSchema = baseUserSchema.partial();

// Pick specific fields
export const userEmailSchema = baseUserSchema.pick({ email: true });
```

### Conditional Validation

```typescript
// Use refine for complex validation
export const addressSchema = z.object({
  country: z.string(),
  state: z.string().optional(),
  zipCode: z.string(),
}).refine(data => {
  if (data.country === 'US') {
    return data.state !== undefined;
  }
  return true;
}, {
  message: 'State is required for US addresses',
  path: ['state'],
});

// Use discriminated unions for different types
export const notificationSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('email'),
    email: emailSchema,
    subject: z.string(),
  }),
  z.object({
    type: z.literal('sms'),
    phone: phoneSchema,
    message: z.string(),
  }),
]);
```

## Integration Patterns

### Domain Value Objects

Value objects delegate validation to Zod schemas:

```typescript
// libs/validation/src/lib/schemas/auth.schemas.ts
export const emailSchema = z.string().trim().email().toLowerCase();

// apps/admin-api/src/domain/value-objects/email.vo.ts
import { emailSchema } from '@my-workspace/validation';

export class Email {
  private constructor(private readonly value: string) {}

  static create(email: string): Result<Email, Error> {
    const result = emailSchema.safeParse(email);

    if (!result.success) {
      return failure(new Error(result.error.issues[0].message));
    }

    return success(new Email(result.data));
  }

  getValue(): string {
    return this.value;
  }
}
```

### HTTP Route Validation

Validate at API boundary with Zod:

```typescript
// apps/admin-api/src/infrastructure/http/routes/auth.routes.ts
import { signUpFormSchema } from '@my-workspace/validation';

fastify.post('/api/auth/signup', async (request, reply) => {
  // Validate request body
  const validationResult = signUpFormSchema.safeParse(request.body);

  if (!validationResult.success) {
    return reply.code(400).send({
      error: {
        message: validationResult.error.issues[0].message,
        code: 'VALIDATION_ERROR',
        statusCode: 400,
      },
    });
  }

  // Use validated data
  const result = await authService.signUp(validationResult.data);

  if (!result.success) {
    return reply.code(400).send({ error: result.error });
  }

  return reply.code(201).send({ user: result.data });
});
```

### Frontend Form Validation

```typescript
// apps/admin/src/app/signup/page.tsx
import { signUpFormSchema, type SignUpFormInput } from '@my-workspace/validation';

export function SignUpForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (data: SignUpFormInput) => {
    // Validate on client before sending
    const result = signUpFormSchema.safeParse(data);

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach(issue => {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    // Send validated data to API
    submitSignUp(result.data);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input name="email" />
      {errors.email && <span>{errors.email}</span>}
      {/* ... */}
    </form>
  );
}
```

## Testing Strategies

### Test Schema Behavior, Not Implementation

```typescript
// ✅ Good: Test validation behavior
describe('emailSchema', () => {
  it('should accept valid email', () => {
    const result = emailSchema.safeParse('user@example.com');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe('user@example.com');
    }
  });

  it('should reject empty string', () => {
    const result = emailSchema.safeParse('');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('required');
    }
  });

  it('should reject invalid email format', () => {
    const result = emailSchema.safeParse('notanemail');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('valid email');
    }
  });

  it('should normalize email to lowercase', () => {
    const result = emailSchema.safeParse('USER@EXAMPLE.COM');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe('user@example.com');
    }
  });

  it('should trim whitespace', () => {
    const result = emailSchema.safeParse('  user@example.com  ');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe('user@example.com');
    }
  });
});
```

### Test All Requirements Separately

```typescript
// FR-004: Password must have 8+ chars, uppercase, lowercase, number, special
describe('passwordSchema (FR-004)', () => {
  it('should reject password shorter than 8 characters', () => {
    const result = passwordSchema.safeParse('Pass1!');

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toContain('at least 8 characters');
  });

  it('should reject password without uppercase letter', () => {
    const result = passwordSchema.safeParse('password123!');

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toContain('uppercase');
  });

  it('should reject password without lowercase letter', () => {
    const result = passwordSchema.safeParse('PASSWORD123!');

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toContain('lowercase');
  });

  it('should reject password without number', () => {
    const result = passwordSchema.safeParse('Password!');

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toContain('number');
  });

  it('should reject password without special character', () => {
    const result = passwordSchema.safeParse('Password123');

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toContain('special character');
  });

  it('should accept password meeting all requirements', () => {
    const result = passwordSchema.safeParse('Password123!');

    expect(result.success).toBe(true);
  });
});
```

### Test Schema Composition

```typescript
describe('signUpFormSchema', () => {
  it('should validate all required fields', () => {
    const result = signUpFormSchema.safeParse({
      email: 'user@example.com',
      password: 'Password123!',
      firstName: 'John',
      lastName: 'Doe',
    });

    expect(result.success).toBe(true);
  });

  it('should reject missing email', () => {
    const result = signUpFormSchema.safeParse({
      password: 'Password123!',
      firstName: 'John',
      lastName: 'Doe',
    });

    expect(result.success).toBe(false);
  });

  it('should apply email normalization', () => {
    const result = signUpFormSchema.safeParse({
      email: '  USER@EXAMPLE.COM  ',
      password: 'Password123!',
      firstName: 'John',
      lastName: 'Doe',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('user@example.com');
    }
  });
});
```

## Common Patterns

### Optional vs Nullable

```typescript
// Optional: field can be omitted
const schema = z.object({
  name: z.string(),
  age: z.number().optional(), // { name: "John" } is valid
});

// Nullable: field must be present but can be null
const schema = z.object({
  name: z.string(),
  age: z.number().nullable(), // { name: "John", age: null } is valid
});

// Both: can be omitted or null
const schema = z.object({
  name: z.string(),
  age: z.number().optional().nullable(),
});
```

### Default Values

```typescript
// Use default() for missing values
const configSchema = z.object({
  port: z.number().default(3000),
  host: z.string().default('localhost'),
  timeout: z.number().min(0).default(30000),
});

// Missing fields get defaults
const config = configSchema.parse({});
// { port: 3000, host: 'localhost', timeout: 30000 }
```

### Enums

```typescript
// Use z.enum for fixed set of values
export const roleSchema = z.enum(['admin', 'user', 'guest']);
export type Role = z.infer<typeof roleSchema>;

// Use z.nativeEnum for TypeScript enums
enum Status {
  Active = 'ACTIVE',
  Inactive = 'INACTIVE',
  Pending = 'PENDING',
}

export const statusSchema = z.nativeEnum(Status);
```

### Arrays

```typescript
// Array of strings
const tagsSchema = z.array(z.string()).min(1, 'At least one tag required');

// Array of objects
const usersSchema = z.array(userSchema);

// Non-empty array
const rolesSchema = z.array(roleSchema).nonempty('Must have at least one role');

// Constrain array length
const codesSchema = z.array(z.string()).min(3).max(10);
```

## Anti-Patterns to Avoid

### ❌ Don't Define Schemas in Apps

```typescript
// ❌ Bad: Schema in app code
// apps/admin/src/lib/validation.ts
const emailSchema = z.string().email();

// ✅ Good: Schema in shared library
// libs/validation/src/lib/schemas/auth.schemas.ts
export const emailSchema = z.string().trim().email().toLowerCase();
```

### ❌ Don't Duplicate Type Definitions

```typescript
// ❌ Bad: Separate schema and type
export const userSchema = z.object({
  email: z.string(),
  name: z.string(),
});

export type User = {
  email: string;
  name: string;
};

// ✅ Good: Derive type from schema
export const userSchema = z.object({
  email: z.string(),
  name: z.string(),
});

export type User = z.infer<typeof userSchema>;
```

### ❌ Don't Use parse() for User Input

```typescript
// ❌ Bad: Throws exception on invalid input
try {
  const data = signUpFormSchema.parse(request.body);
} catch (error) {
  // Exception handling
}

// ✅ Good: Use safeParse for user input
const result = signUpFormSchema.safeParse(request.body);

if (!result.success) {
  return { success: false, error: result.error.issues[0].message };
}

// Use parse() only for trusted input (env vars, config)
const config = configSchema.parse(process.env);
```

### ❌ Don't Skip Validation

```typescript
// ❌ Bad: Assuming data is valid
async function createUser(data: SignUpFormInput) {
  // Directly using unvalidated data
  return await db.users.create(data);
}

// ✅ Good: Validate before processing
async function createUser(data: unknown) {
  const result = signUpFormSchema.safeParse(data);

  if (!result.success) {
    return failure(new Error(result.error.issues[0].message));
  }

  return await db.users.create(result.data);
}
```

### ❌ Don't Create Weak Validation

```typescript
// ❌ Bad: No constraints or transformations
export const emailSchema = z.string();
export const nameSchema = z.string();

// ✅ Good: Proper constraints and normalization
export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')
  .toLowerCase();

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(50, 'Name must be 1-50 characters')
  .regex(/^[a-zA-Z\s'-]+$/, 'Name must contain only letters, spaces, hyphens, and apostrophes');
```

## Performance Considerations

### Reuse Schema Instances

```typescript
// ✅ Good: Define schema once, reuse everywhere
export const emailSchema = z.string().trim().email().toLowerCase();

function validateEmail1(email: string) {
  return emailSchema.safeParse(email);
}

function validateEmail2(email: string) {
  return emailSchema.safeParse(email);
}

// ❌ Bad: Creating new schema each time
function validateEmail(email: string) {
  const schema = z.string().trim().email().toLowerCase();
  return schema.safeParse(email);
}
```

### Use .passthrough() Carefully

```typescript
// .passthrough() allows unknown properties (slower)
const schema = z.object({
  name: z.string(),
}).passthrough();

// .strict() rejects unknown properties (faster, safer)
const schema = z.object({
  name: z.string(),
}).strict();

// Default behavior drops unknown properties (fastest)
const schema = z.object({
  name: z.string(),
});
```

## Environment Variables

```typescript
// libs/validation/src/lib/schemas/env.schemas.ts

/**
 * Server environment variables
 */
export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().transform(Number).pipe(z.number().min(1).max(65535)),
  MONGODB_URI: z.string().url(),
  FIREBASE_PROJECT_ID: z.string().min(1),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

// Usage in app
const env = serverEnvSchema.parse(process.env);
// Throws if invalid - this is OK for env vars (fail fast at startup)
```

## Summary

### Key Principles

1. **Shared Library Only**: All schemas in `libs/validation`, never in apps
2. **Type Inference**: Always use `z.infer<>`, never duplicate types
3. **Transformations First**: Normalize data (trim, lowercase) before validation
4. **User-Friendly Errors**: Provide specific, actionable error messages
5. **Use safeParse**: For user input, use `.safeParse()` not `.parse()`
6. **Test Behavior**: Test validation rules, not implementation details
7. **Compose Schemas**: Build complex schemas from simple, reusable primitives
8. **Document Requirements**: Link schemas to functional requirements (FR-XXX)

### Quick Checklist

- [ ] Schema defined in `libs/validation/src/lib/schemas/`
- [ ] Co-located test file with `.spec.ts` extension
- [ ] Exports schema and inferred type via `z.infer<>`
- [ ] Includes transformations (trim, toLowerCase, etc.)
- [ ] Has user-friendly error messages
- [ ] Links to functional requirement in comments (if applicable)
- [ ] Test covers all validation rules separately
- [ ] Test covers transformations (normalization)
- [ ] Test covers success case with valid input
- [ ] Exported from `libs/validation/src/index.ts`
