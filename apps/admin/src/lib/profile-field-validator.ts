/**
 * Profile Field Validator Utility
 *
 * Provides field-level validation for real-time UI feedback using shared Zod schemas.
 * Returns user-friendly error messages for display in forms.
 *
 * Used by profile components to validate individual fields on blur and provide
 * immediate feedback to users without requiring a form submission.
 */

import { dateOfBirthSchema } from '@my-workspace/validation';
import type { Gender } from '@my-workspace/validation';

/**
 * Validation result for a single field
 */
export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validate date of birth field
 *
 * Checks:
 * - Required (non-empty)
 * - Valid date format (YYYY-MM-DD)
 * - Not in the future
 * - Age >= 13 years
 * - Age <= 130 years
 *
 * @param dateOfBirth - Date string in YYYY-MM-DD format
 * @returns ValidationResult with error message if invalid
 *
 * @example
 * const result = validateDateOfBirth('2000-01-15');
 * if (!result.isValid) {
 *   // Display result.error to user
 * }
 */
export function validateDateOfBirth(dateOfBirth: string): ValidationResult {
  if (!dateOfBirth || dateOfBirth.trim() === '') {
    return {
      isValid: false,
      error: 'Date of birth is required',
    };
  }

  const result = dateOfBirthSchema.safeParse(dateOfBirth);

  if (!result.success) {
    // Extract the first error message from Zod
    const firstError = result.error.errors[0];
    return {
      isValid: false,
      error: firstError.message,
    };
  }

  return { isValid: true };
}

/**
 * Validate gender description field
 *
 * Rules:
 * - Required if gender is 'prefer-to-describe'
 * - Optional for all other gender values
 * - Maximum 100 characters
 * - Cannot be only whitespace
 *
 * @param genderDescription - Gender description text
 * @param gender - Selected gender value
 * @returns ValidationResult with error message if invalid
 *
 * @example
 * const result = validateGenderDescription('Genderfluid', 'prefer-to-describe');
 * if (!result.isValid) {
 *   // Display result.error to user
 * }
 */
export function validateGenderDescription(
  genderDescription: string,
  gender?: Gender,
): ValidationResult {
  const trimmed = genderDescription.trim();

  // If gender is prefer-to-describe, description is required
  if (gender === 'prefer-to-describe') {
    if (!trimmed) {
      return {
        isValid: false,
        error:
          'Gender description is required when "Prefer to describe" is selected',
      };
    }

    if (trimmed.length > 100) {
      return {
        isValid: false,
        error: 'Gender description must be 100 characters or less',
      };
    }
  }

  // If gender is not prefer-to-describe, description is optional
  // But if provided, still check max length
  if (gender !== 'prefer-to-describe' && trimmed.length > 100) {
    return {
      isValid: false,
      error: 'Gender description must be 100 characters or less',
    };
  }

  return { isValid: true };
}
