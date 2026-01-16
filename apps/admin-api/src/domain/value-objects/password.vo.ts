import { Result, success, failure } from '../types/result';

/**
 * Password value object
 * Enforces password requirements: 8+ chars, uppercase, lowercase, number, special char
 */
export class Password {
  private constructor(private readonly _value: string) {}

  /**
   * Gets the password value (should only be used for hashing)
   */
  get value(): string {
    return this._value;
  }

  /**
   * Creates a Password value object with validation
   *
   * @param password - Password string to validate
   * @returns Result with Password or validation error
   */
  static create(password: string): Result<Password, Error> {
    // Check if empty
    if (!password || password.trim().length === 0) {
      return failure(new Error('Password is required'));
    }

    // Validate password requirements
    const validationResult = Password.validateRequirements(password);
    if (!validationResult.valid) {
      return failure(new Error(validationResult.error!));
    }

    return success(new Password(password));
  }

  /**
   * Validates password requirements without creating instance
   * Useful for client-side validation
   *
   * @param password - Password to validate
   * @returns true if valid, false otherwise
   */
  static validate(password: string): boolean {
    return Password.validateRequirements(password).valid;
  }

  /**
   * Internal validation logic for password requirements
   */
  private static validateRequirements(
    password: string
  ): { valid: boolean; error?: string } {
    // Minimum 8 characters
    if (password.length < 8) {
      return {
        valid: false,
        error: 'Password must be at least 8 characters long',
      };
    }

    // Must contain uppercase letter
    if (!/[A-Z]/.test(password)) {
      return {
        valid: false,
        error: 'Password must contain at least one uppercase letter',
      };
    }

    // Must contain lowercase letter
    if (!/[a-z]/.test(password)) {
      return {
        valid: false,
        error: 'Password must contain at least one lowercase letter',
      };
    }

    // Must contain number
    if (!/[0-9]/.test(password)) {
      return {
        valid: false,
        error: 'Password must contain at least one number',
      };
    }

    // Must contain special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      return {
        valid: false,
        error: 'Password must contain at least one special character',
      };
    }

    return { valid: true };
  }
}
