import { z } from 'zod';
import { isValidPhoneNumber } from 'libphonenumber-js';

/**
 * Phone Number schema
 * Format: E.164 (+[1-9]\\d{1,14})
 * - Must start with + followed by country code (1-9, cannot be 0)
 * - Total length: 1-15 digits after +
 * - No spaces, dashes, parentheses, or extensions allowed
 * - Validates against libphonenumber-js for country-specific rules
 */
export const phoneNumberSchema = z
  .string({
    required_error: 'Phone number is required',
    invalid_type_error: 'Phone number must be a string',
  })
  .regex(/^\+[1-9]\d{1,14}$/, {
    message:
      'Phone number must be in E.164 format (+[country code][number], e.g., +14155552671)',
  })
  .max(16, {
    message: 'Phone number cannot exceed 15 digits',
  })
  .refine(
    (phoneStr) => {
      // Use libphonenumber-js to validate against real phone number rules
      return isValidPhoneNumber(phoneStr);
    },
    {
      message: 'Phone number is not valid for the given country',
    },
  );

// Type export
export type PhoneNumber = z.infer<typeof phoneNumberSchema>;
