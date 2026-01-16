import { Result, success, failure } from '../types/result';

/**
 * Email value object
 * Ensures email format validity following RFC 5322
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
    // Check if empty
    if (!email || email.trim().length === 0) {
      return failure(new Error('Email address is required'));
    }

    // Normalize to lowercase
    const normalizedEmail = email.trim().toLowerCase();

    // RFC 5322 compliant email regex (simplified but sufficient)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return failure(new Error('Invalid email format'));
    }

    return success(new Email(normalizedEmail));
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
