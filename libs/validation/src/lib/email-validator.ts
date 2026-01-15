/**
 * Email validation result
 */
export interface EmailValidationResult {
  valid: boolean;
  error?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;

/**
 * Validates email format according to RFC 5322 simplified pattern
 * @param email - Email address to validate
 * @returns EmailValidationResult indicating success or validation error
 */
export function validateEmail(email: string): EmailValidationResult {
  if (!email || email.trim().length === 0) {
    return {
      valid: false,
      error: 'Email is required',
    };
  }

  if (email.length > MAX_EMAIL_LENGTH) {
    return {
      valid: false,
      error: 'Email is too long',
    };
  }

  if (!EMAIL_REGEX.test(email)) {
    return {
      valid: false,
      error: 'Email format is invalid',
    };
  }

  return {
    valid: true,
  };
}
