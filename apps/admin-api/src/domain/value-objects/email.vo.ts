import { Result, success, failure } from '../types/result';
import { emailSchema } from '@my-workspace/validation';

/**
 * Email value object
 * Ensures email format validity following RFC 5322
 * Delegates validation to shared Zod schema from @my-workspace/validation
 */
export class Email {
  private constructor(private readonly _value: string) {}

  /**
   * Gets the email address value
   */
  get value(): string {
    return this._value;
  }

  /**
   * Creates an Email value object with validation
   *
   * @param email - Email address to validate
   * @returns Result with Email or validation error
   */
  static create(email: string): Result<Email, Error> {
    const result = emailSchema.safeParse(email);

    if (!result.success) {
      return failure(new Error(result.error.issues[0].message));
    }

    return success(new Email(result.data));
  }

  /**
   * Compares two Email value objects for equality
   *
   * @param other - Email to compare with
   * @returns true if emails are equal (case-insensitive)
   */
  equals(other: Email): boolean {
    return this._value === other._value;
  }

  /**
   * Returns string representation of email
   */
  toString(): string {
    return this._value;
  }
}
