/**
 * Validation Library
 *
 * Shared Zod validation schemas for use across all applications.
 * **NON-NEGOTIABLE**: All validation schemas MUST be defined here, never in app folders.
 *
 * Usage:
 * ```typescript
 * import { emailSchema, passwordSchema, signUpFormSchema } from '@my-workspace/validation';
 * ```
 */

export * from './lib/schemas/auth.schemas';
export * from './lib/schemas/user.schemas';
export * from './lib/schemas/rbac.schemas';
