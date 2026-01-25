import { z } from 'zod';
import {
  differenceInYears,
  isValid,
  parseISO,
  addYears,
  startOfDay,
} from 'date-fns';

/**
 * Date of Birth schema
 * Format: YYYY-MM-DD (ISO 8601)
 * Validation:
 * - Must be a valid date
 * - Cannot be in the future
 * - Age must be between 13 and 130 years (precise to the day)
 * - Handles leap years correctly
 */
export const dateOfBirthSchema = z
  .string({
    required_error: 'Date of birth is required',
    invalid_type_error: 'Date of birth must be a string',
  })
  .regex(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Date of birth must be in YYYY-MM-DD format',
  })
  .refine(
    (dateStr) => {
      const date = parseISO(dateStr);
      return isValid(date);
    },
    {
      message: 'Date of birth must be a valid date',
    },
  )
  .refine(
    (dateStr) => {
      const date = parseISO(dateStr);
      const today = startOfDay(new Date());
      return date < today;
    },
    {
      message: 'Date of birth cannot be in the future',
    },
  )
  .refine(
    (dateStr) => {
      const date = parseISO(dateStr);
      const today = startOfDay(new Date());
      const age = differenceInYears(today, date);
      return age >= 13;
    },
    {
      message: 'You must be at least 13 years old',
    },
  )
  .refine(
    (dateStr) => {
      const date = startOfDay(parseISO(dateStr));
      const today = startOfDay(new Date());
      // Check if more than 130 years have passed (precise to the day)
      // Add 130 years to birth date, and ensure today hasn't exceeded that
      const maxAllowedDate = addYears(date, 130);
      return today <= maxAllowedDate;
    },
    {
      message: 'Age cannot exceed 130 years',
    },
  );

// Type export
export type DateOfBirth = z.infer<typeof dateOfBirthSchema>;
