/**
 * Password validation result
 */
export interface PasswordValidationResult {
  valid: boolean;
  error?: string;
}

const MIN_PASSWORD_LENGTH = 8;
const UPPERCASE_REGEX = /[A-Z]/;
const LOWERCASE_REGEX = /[a-z]/;
const NUMBER_REGEX = /[0-9]/;
const SPECIAL_CHAR_REGEX = /[!@#$%^&*(),.?":{}|<>]/;

/**
 * Validates password strength requirements
 * @param password - Password to validate
 * @returns PasswordValidationResult indicating success or validation error
 */
export function validatePassword(password: string): PasswordValidationResult {
  if (!password || password.length === 0) {
    return {
      valid: false,
      error: 'Password is required',
    };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    };
  }

  if (!UPPERCASE_REGEX.test(password)) {
    return {
      valid: false,
      error: 'Password must contain at least one uppercase letter',
    };
  }

  if (!LOWERCASE_REGEX.test(password)) {
    return {
      valid: false,
      error: 'Password must contain at least one lowercase letter',
    };
  }

  if (!NUMBER_REGEX.test(password)) {
    return {
      valid: false,
      error: 'Password must contain at least one number',
    };
  }

  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return {
      valid: false,
      error: 'Password must contain at least one special character',
    };
  }

  return {
    valid: true,
  };
}
