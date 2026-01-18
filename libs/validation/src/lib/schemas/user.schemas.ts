import { z } from 'zod';
import { emailSchema, firstNameSchema, lastNameSchema } from './auth.schemas';

/**
 * Firebase UID validation schema
 *
 * Requirements:
 * - Non-empty after trim
 * - Max 128 characters (Firebase UID typical max)
 */
export const firebaseUIDSchema = z
  .string()
  .trim()
  .min(1, 'Firebase UID is required')
  .max(128, 'Firebase UID must not exceed 128 characters');

/**
 * User role validation schema
 *
 * Defines allowed user roles in the system.
 * Must match roles defined in RBAC configuration.
 */
export const userRoleSchema = z.enum(['admin', 'user', 'guest'], {
  errorMap: () => ({ message: 'Invalid user role' }),
});

/**
 * User status validation schema
 *
 * Defines allowed user status values.
 * - active: Normal user state
 * - suspended: Temporarily disabled
 * - deleted: Soft deleted
 */
export const userStatusSchema = z.enum(['active', 'suspended', 'deleted'], {
  errorMap: () => ({ message: 'Invalid user status' }),
});

/**
 * Avatar URL validation schema
 *
 * Requirements:
 * - Optional (can be empty string)
 * - Valid URL format when provided
 * - Max 2048 characters
 */
export const avatarURLSchema = z.union([
  z.literal(''),
  z
    .string()
    .url('Avatar must be a valid URL')
    .max(2048, 'Avatar URL must not exceed 2048 characters'),
]);

/**
 * Display name validation schema
 *
 * Requirements:
 * - Optional (can be empty string)
 * - Max 100 characters
 * - Trim whitespace
 */
export const displayNameSchema = z
  .string()
  .trim()
  .max(100, 'Display name must not exceed 100 characters');

/**
 * User entity schema
 *
 * Complete validation schema for user entities stored in MongoDB.
 * Combines all user-related schemas.
 */
export const userEntitySchema = z.object({
  firebaseUID: firebaseUIDSchema,
  email: emailSchema,
  firstName: firstNameSchema,
  lastName: lastNameSchema,
  displayName: displayNameSchema,
  avatarURL: avatarURLSchema,
  role: userRoleSchema,
  status: userStatusSchema,
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.date(),
  updatedAt: z.date(),
});

/**
 * Profile update schema
 *
 * Schema for validating partial user profile updates.
 * All fields are optional to support partial updates.
 */
export const updateProfileSchema = z.object({
  firstName: firstNameSchema.optional(),
  lastName: lastNameSchema.optional(),
  displayName: displayNameSchema.optional(),
  avatarURL: avatarURLSchema.optional(),
  metadata: z.record(z.unknown()).optional(),
});

/**
 * TypeScript types inferred from Zod schemas
 */
export type UserEntity = z.infer<typeof userEntitySchema>;
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
export type UserStatus = z.infer<typeof userStatusSchema>;
