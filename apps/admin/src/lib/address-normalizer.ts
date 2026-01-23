/**
 * Address Normalizer Utility
 *
 * Provides functions for normalizing, validating, and formatting address data
 * with country-specific validation rules.
 *
 * Handles Unicode normalization, whitespace trimming, and case standardization.
 */

import type { Address } from '@my-workspace/validation';

/**
 * Result type for address formatter operations
 */
export type Result<T, E = ValidationErrors> =
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * Validation errors keyed by field name
 */
export interface ValidationErrors {
  [field: string]: string;
}

/**
 * Countries that require state/province field
 */
const COUNTRIES_REQUIRING_STATE = ['US', 'CA', 'AU', 'IN'];

/**
 * Normalize address by applying transformations
 *
 * Applies Unicode NFC normalization, trims whitespace,
 * and uppercases country codes and postal codes.
 *
 * @param address - Address to normalize
 * @returns Normalized address
 *
 * @example
 * const normalized = normalizeAddress({
 *   country: 'us',
 *   street: '  123 Main St  ',
 *   city: ' San Francisco ',
 *   state: ' ca ',
 *   postalCode: ' 94102 ',
 * });
 * // {
 * //   country: 'US',
 * //   street: '123 Main St',
 * //   city: 'San Francisco',
 * //   state: 'CA',
 * //   postalCode: '94102',
 * // }
 */
export function normalizeAddress(address: Address): Address {
  const normalized: Address = {
    country: address.country ? address.country.toUpperCase().trim() : undefined,
    street: address.street ? address.street.normalize('NFC').trim() : undefined,
    city: address.city ? address.city.normalize('NFC').trim() : undefined,
    postalCode: address.postalCode
      ? address.postalCode.toUpperCase().trim()
      : undefined,
  };

  if (address.street2) {
    const trimmed = address.street2.normalize('NFC').trim();
    if (trimmed) {
      normalized.street2 = trimmed;
    }
  }

  if (address.state) {
    const trimmed = address.state.toUpperCase().trim();
    if (trimmed) {
      normalized.state = trimmed;
    }
  }

  return normalized;
}

/**
 * Validate address fields with country-specific rules
 *
 * Checks required fields based on country. Some countries
 * (US, CA, AU, IN) require state/province, while others don't.
 *
 * All countries require: country, street, city, postalCode
 * Countries requiring state: US, CA, AU, IN
 *
 * @param address - Address to validate
 * @param country - ISO 3166-1 alpha-2 country code
 * @returns Validation errors (empty object if valid)
 *
 * @example
 * const errors = validateAddressFields(address, 'US');
 * if (Object.keys(errors).length > 0) {
 *   // Handle validation errors
 * }
 */
export function validateAddressFields(
  address: Address,
  country: string,
): ValidationErrors {
  const errors: ValidationErrors = {};

  const countryUpper = country.toUpperCase();

  if (!address.street || !address.street.trim()) {
    errors.street = 'Street address is required';
  }

  if (!address.city || !address.city.trim()) {
    errors.city = 'City is required';
  }

  if (!address.postalCode || !address.postalCode.trim()) {
    errors.postalCode = 'Postal code is required';
  }

  if (COUNTRIES_REQUIRING_STATE.includes(countryUpper)) {
    if (!address.state || !address.state.trim()) {
      errors.state = 'State/Province is required for this country';
    }
  }

  return errors;
}

/**
 * Format form data for API submission
 *
 * Normalizes address data and validates it before API submission.
 * Converts form input to Address object with proper normalization.
 *
 * @param formData - Raw form data
 * @returns Result with normalized Address or validation errors
 *
 * @example
 * const result = formatAddressForAPI({
 *   country: 'us',
 *   street: '  123 Main St  ',
 *   city: ' San Francisco ',
 *   state: ' ca ',
 *   postalCode: ' 94102 ',
 * });
 * if (result.success) {
 *   // Submit result.data to API
 * } else {
 *   // Display result.error to user
 * }
 */
export function formatAddressForAPI(formData: any): Result<Address> {
  const address: Address = {
    country: formData.country || '',
    street: formData.street || '',
    city: formData.city || '',
    postalCode: formData.postalCode || '',
  };

  if (formData.street2 && formData.street2.trim()) {
    address.street2 = formData.street2;
  }

  if (formData.state && formData.state.trim()) {
    address.state = formData.state;
  }

  const normalized = normalizeAddress(address);
  const errors = validateAddressFields(normalized, normalized.country || '');

  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      error: errors,
    };
  }

  return {
    success: true,
    data: normalized,
  };
}
