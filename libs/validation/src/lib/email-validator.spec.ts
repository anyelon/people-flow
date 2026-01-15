import { describe, it, expect } from '@jest/globals';
import { validateEmail } from './email-validator';

describe('validation/email-validator', () => {
  describe('when validating email format', () => {
    it('returns success for valid email', () => {
      // arrange
      const email = 'user@example.com';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('returns error when email is empty', () => {
      // arrange
      const email = '';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Email is required');
    });

    it('returns error when email is only whitespace', () => {
      // arrange
      const email = '   ';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Email is required');
    });

    it('returns error when email format is invalid', () => {
      // arrange
      const email = 'invalid-email';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Email format is invalid');
    });

    it('returns error when email is missing @ symbol', () => {
      // arrange
      const email = 'userexample.com';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Email format is invalid');
    });

    it('returns error when email is missing domain', () => {
      // arrange
      const email = 'user@';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Email format is invalid');
    });

    it('returns error when email is too long', () => {
      // arrange
      const email = 'a'.repeat(250) + '@example.com';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Email is too long');
    });

    it('returns success for email with plus sign', () => {
      // arrange
      const email = 'user+tag@example.com';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(true);
    });

    it('returns success for email with subdomain', () => {
      // arrange
      const email = 'user@mail.example.com';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(true);
    });

    it('returns success for email with numbers', () => {
      // arrange
      const email = 'user123@example456.com';

      // act
      const result = validateEmail(email);

      // assert
      expect(result.valid).toBe(true);
    });
  });
});
