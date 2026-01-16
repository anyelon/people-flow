import { z } from 'zod';

/**
 * Email validation schema (FR-002)
 *
 * Requirements:
 * - RFC 5322 format (using Zod's built-in .email() validator)
 * - Normalized to lowercase
 * - Trim whitespace
 */
export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')
  .toLowerCase();

/**
 * Password validation schema (FR-004)
 *
 * Requirements:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(
    /[^A-Za-z0-9]/,
    'Password must contain at least one special character'
  );

/**
 * First name validation schema (FR-003)
 *
 * Requirements:
 * - Required (non-empty after trim)
 * - 1-50 characters
 * - Alphabetic characters, spaces, hyphens, and apostrophes only
 * - Trim whitespace
 */
export const firstNameSchema = z
  .string()
  .trim()
  .min(1, 'First name is required')
  .max(50, 'First name must be 1-50 characters')
  .regex(
    /^[a-zA-Z\s'-]+$/,
    'First name must contain only alphabetic characters, spaces, hyphens, and apostrophes'
  );

/**
 * Last name validation schema (FR-003)
 *
 * Requirements:
 * - Required (non-empty after trim)
 * - 1-50 characters
 * - Alphabetic characters, spaces, hyphens, and apostrophes only
 * - Trim whitespace
 */
export const lastNameSchema = z
  .string()
  .trim()
  .min(1, 'Last name is required')
  .max(50, 'Last name must be 1-50 characters')
  .regex(
    /^[a-zA-Z\s'-]+$/,
    'Last name must contain only alphabetic characters, spaces, hyphens, and apostrophes'
  );

/**
 * Sign-up form schema
 *
 * Combines all auth schemas for user registration form validation
 */
export const signUpFormSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: firstNameSchema,
  lastName: lastNameSchema,
});

/**
 * Sign-in form schema
 *
 * Email and password validation for sign-in (less strict than sign-up)
 */
export const signInFormSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

/**
 * TypeScript types inferred from Zod schemas
 */
export type SignUpFormInput = z.infer<typeof signUpFormSchema>;
export type SignInFormInput = z.infer<typeof signInFormSchema>;
