import { z } from 'zod';

/**
 * Country-specific required fields and postal code formats
 */
const COUNTRY_REQUIREMENTS: Record<
  string,
  { requiresState: boolean; postalCodeRegex?: RegExp }
> = {
  US: {
    requiresState: true,
    postalCodeRegex: /^\d{5}(-\d{4})?$/,
  },
  CA: {
    requiresState: true,
    postalCodeRegex: /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i,
  },
  GB: {
    requiresState: false,
    postalCodeRegex: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i,
  },
  FR: {
    requiresState: false,
    postalCodeRegex: /^\d{5}$/,
  },
  SG: {
    requiresState: false,
    postalCodeRegex: /^\d{6}$/,
  },
  JP: {
    requiresState: false,
    postalCodeRegex: /^\d{3}-?\d{4}$/,
  },
  CN: {
    requiresState: false,
    postalCodeRegex: /^\d{6}$/,
  },
  SA: {
    requiresState: false,
    postalCodeRegex: /^\d{5}$/,
  },
  BR: {
    requiresState: true,
    postalCodeRegex: /^\d{5}-?\d{3}$/,
  },
  MX: {
    requiresState: false,
    postalCodeRegex: /^\d{5}$/,
  },
  AU: {
    requiresState: true,
    postalCodeRegex: /^\d{4}$/,
  },
};

/**
 * ISO 3166-1 alpha-2 country codes (subset - expand as needed)
 */
const VALID_COUNTRY_CODES = Object.keys(COUNTRY_REQUIREMENTS);

/**
 * Check for zero-width characters that could cause display issues
 */
function containsZeroWidthChars(str: string): boolean {
  // Zero-width space, zero-width non-joiner, zero-width joiner, etc.
  return /[\u200B-\u200D\uFEFF]/.test(str);
}

/**
 * Address schema with country-specific validation and "all or nothing" constraint
 *
 * Rules:
 * - All fields are optional initially
 * - If ANY address field is provided, then country, street, city, and postalCode are required
 * - Some countries require additional fields (e.g., US requires state)
 * - Postal codes validated with country-specific regex
 * - Unicode characters supported (NFC normalization)
 * - Zero-width characters rejected
 * - Max length: 255 characters for most fields
 */
export const addressSchema = z
  .object({
    country: z
      .string()
      .trim()
      .toUpperCase()
      .transform((val) => val.normalize('NFC'))
      .optional(),
    street: z
      .string()
      .trim()
      .max(255)
      .transform((val) => val.normalize('NFC'))
      .optional(),
    street2: z
      .string()
      .trim()
      .max(255)
      .transform((val) => val.normalize('NFC'))
      .optional(),
    city: z
      .string()
      .trim()
      .max(255)
      .transform((val) => val.normalize('NFC'))
      .optional(),
    state: z
      .string()
      .trim()
      .max(255)
      .transform((val) => val.normalize('NFC'))
      .optional(),
    postalCode: z
      .string()
      .trim()
      .max(20)
      .transform((val) => val.normalize('NFC'))
      .optional(),
    district: z
      .string()
      .trim()
      .max(255)
      .transform((val) => val.normalize('NFC'))
      .optional(),
    neighborhood: z
      .string()
      .trim()
      .max(255)
      .transform((val) => val.normalize('NFC'))
      .optional(),
  })
  .refine(
    (data) => {
      // "All or nothing" validation
      // If any address field is provided, require core fields: country, street, city, postalCode
      const hasAnyField =
        data.country ||
        data.street ||
        data.street2 ||
        data.city ||
        data.state ||
        data.postalCode ||
        data.district ||
        data.neighborhood;

      if (!hasAnyField) {
        return true; // All empty is OK
      }

      // If any field provided, require core fields
      return !!(data.country && data.street && data.city && data.postalCode);
    },
    {
      message:
        'If providing an address, country, street, city, and postal code are all required',
    },
  )
  .refine(
    (data) => {
      // Validate country code
      if (data.country && !VALID_COUNTRY_CODES.includes(data.country)) {
        return false;
      }
      return true;
    },
    {
      message: 'Invalid country code',
      path: ['country'],
    },
  )
  .refine(
    (data) => {
      // Country-specific: US, CA, BR, AU require state field
      if (data.country) {
        const requirements = COUNTRY_REQUIREMENTS[data.country];
        if (requirements?.requiresState && !data.state) {
          return false;
        }
      }
      return true;
    },
    {
      message: 'State/province is required for this country',
      path: ['state'],
    },
  )
  .refine(
    (data) => {
      // Postal code format validation
      if (data.country && data.postalCode) {
        const requirements = COUNTRY_REQUIREMENTS[data.country];
        if (requirements?.postalCodeRegex) {
          return requirements.postalCodeRegex.test(data.postalCode);
        }
      }
      return true;
    },
    {
      message: 'Invalid postal code format for this country',
      path: ['postalCode'],
    },
  )
  .refine(
    (data) => {
      // Check for zero-width characters in all string fields
      const stringFields = [
        data.street,
        data.street2,
        data.city,
        data.state,
        data.postalCode,
        data.district,
        data.neighborhood,
      ];

      for (const field of stringFields) {
        if (field && containsZeroWidthChars(field)) {
          return false;
        }
      }
      return true;
    },
    {
      message: 'Address contains invalid characters (zero-width characters)',
    },
  )
  .refine(
    (data) => {
      // Reject empty strings for required fields when address is provided
      if (data.country) {
        if (data.street === '' || data.city === '' || data.postalCode === '') {
          return false;
        }
      }
      return true;
    },
    {
      message: 'Required address fields cannot be empty',
    },
  );

// Type export
export type Address = z.infer<typeof addressSchema>;
