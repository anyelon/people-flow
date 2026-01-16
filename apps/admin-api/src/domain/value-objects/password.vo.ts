import { Result, success, failure } from '../types/result';
import { passwordSchema } from '@my-workspace/validation';

/**
 * Password value object
 * Enforces password requirements: 8+ chars, uppercase, lowercase, number, special char
 * Delegates validation to shared Zod schema from @my-workspace/validation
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
    const result = passwordSchema.safeParse(password);

    if (!result.success) {
      return failure(new Error(result.error.issues[0].message));
    }

    return success(new Password(result.data));
  }

  /**
   * Validates password requirements without creating instance
   * Useful for client-side validation
   *
   * @param password - Password to validate
   * @returns true if valid, false otherwise
   */
  static validate(password: string): boolean {
    return passwordSchema.safeParse(password).success;
  }
}
