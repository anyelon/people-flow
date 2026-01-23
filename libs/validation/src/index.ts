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

// Profile field schemas
export * from './lib/schemas/gender.schemas';
export * from './lib/schemas/dob.schemas';
export * from './lib/schemas/phone.schemas';
export * from './lib/schemas/address.schemas';
export * from './lib/schemas/profile.schemas';
