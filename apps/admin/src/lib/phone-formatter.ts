/**
 * Phone Formatter Utility
 *
 * Provides functions for parsing, formatting, and normalizing phone numbers
 * using E.164 international phone number format.
 *
 * Uses libphonenumber-js for validation and country detection.
 */

import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

/**
 * Result type for phone formatter operations
 */
export type Result<T> =
  | { success: true; data: T }
  | { success: false; error: Error };

/**
 * UI state for phone number input
 * Separates country code from national number for form display
 */
export interface PhoneUIState {
  country: string;
  number: string;
}

/**
 * Parse E.164 format phone number to UI state
 *
 * Extracts country code and national number from E.164 format.
 * Uses libphonenumber-js to detect country and validate format.
 *
 * @param e164 - Phone number in E.164 format (e.g., "+14155552671")
 * @returns Result with UI state or error
 *
 * @example
 * const result = parseE164ToUI("+14155552671");
 * // { success: true, data: { country: "US", number: "4155552671" } }
 */
export function parseE164ToUI(e164: string): Result<PhoneUIState> {
  if (!e164) {
    return {
      success: false,
      error: new Error('Phone number cannot be empty'),
    };
  }

  if (!e164.startsWith('+')) {
    return {
      success: false,
      error: new Error('Phone number must be in E.164 format (start with +)'),
    };
  }

  try {
    const phoneNumber = parsePhoneNumber(e164);

    if (!phoneNumber || !phoneNumber.country) {
      return {
        success: false,
        error: new Error('Invalid phone number: could not detect country'),
      };
    }

    if (!isValidPhoneNumber(e164)) {
      return {
        success: false,
        error: new Error('Invalid phone number format'),
      };
    }

    return {
      success: true,
      data: {
        country: phoneNumber.country,
        number: phoneNumber.nationalNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: new Error(
        `Invalid phone number: ${error instanceof Error ? error.message : 'unknown error'}`,
      ),
    };
  }
}

/**
 * Format UI state to E.164 format
 *
 * Combines country code and national number into E.164 format.
 * Normalizes input and validates using libphonenumber-js.
 *
 * @param countryCode - ISO 3166-1 alpha-2 country code (e.g., "US", "GB")
 * @param nationalNumber - National phone number (e.g., "4155552671")
 * @returns Result with E.164 formatted phone or error
 *
 * @example
 * const result = formatUIToE164("US", "4155552671");
 * // { success: true, data: "+14155552671" }
 */
export function formatUIToE164(
  countryCode: string,
  nationalNumber: string,
): Result<string> {
  if (!countryCode) {
    return {
      success: false,
      error: new Error('Country code is required'),
    };
  }

  if (!nationalNumber) {
    return {
      success: false,
      error: new Error('National number is required'),
    };
  }

  const normalized = normalizePhoneInput(nationalNumber);

  if (!normalized) {
    return {
      success: false,
      error: new Error('National number cannot be empty after normalization'),
    };
  }

  try {
    const phoneNumber = parsePhoneNumber(normalized, countryCode as any);

    if (!phoneNumber) {
      return {
        success: false,
        error: new Error('Invalid phone number for country'),
      };
    }

    const e164 = phoneNumber.format('E.164');

    if (!isValidPhoneNumber(e164)) {
      return {
        success: false,
        error: new Error('Invalid phone number format'),
      };
    }

    return {
      success: true,
      data: e164,
    };
  } catch (error) {
    return {
      success: false,
      error: new Error(
        `Failed to format phone number: ${error instanceof Error ? error.message : 'unknown error'}`,
      ),
    };
  }
}

/**
 * Normalize phone input by removing formatting characters
 *
 * Removes common formatting characters (parentheses, hyphens, spaces, dots)
 * while preserving the plus sign at the start for international format.
 *
 * @param input - Phone number with formatting (e.g., "(415) 555-2671")
 * @returns Normalized phone number (e.g., "4155552671")
 *
 * @example
 * const normalized = normalizePhoneInput("(415) 555-2671");
 * // "4155552671"
 */
export function normalizePhoneInput(input: string): string {
  if (!input) {
    return '';
  }

  const hasLeadingPlus = input.startsWith('+');
  const digitsOnly = input.replace(/\D/g, '');

  return hasLeadingPlus ? `+${digitsOnly}` : digitsOnly;
}
