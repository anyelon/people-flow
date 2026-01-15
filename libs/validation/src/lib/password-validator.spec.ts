import { describe, it, expect } from '@jest/globals';
import { validatePassword } from './password-validator';

describe('validation/password-validator', () => {
  describe('when validating password strength', () => {
    it('returns success for valid password', () => {
      // arrange
      const password = 'SecurePass123!';

      // act
      const result = validatePassword(password);

      // assert
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('returns error when password is empty', () => {
      // arrange
      const password = '';

      // act
      const result = validatePassword(password);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Password is required');
    });

    it('returns error when password is too short', () => {
      // arrange
      const password = 'Short1!';

      // act
      const result = validatePassword(password);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Password must be at least 8 characters');
    });

    it('returns error when password has no uppercase letter', () => {
      // arrange
      const password = 'lowercase123!';

      // act
      const result = validatePassword(password);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Password must contain at least one uppercase letter');
    });

    it('returns error when password has no lowercase letter', () => {
      // arrange
      const password = 'UPPERCASE123!';

      // act
      const result = validatePassword(password);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Password must contain at least one lowercase letter');
    });

    it('returns error when password has no number', () => {
      // arrange
      const password = 'NoNumbers!';

      // act
      const result = validatePassword(password);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Password must contain at least one number');
    });

    it('returns error when password has no special character', () => {
      // arrange
      const password = 'NoSpecial123';

      // act
      const result = validatePassword(password);

      // assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Password must contain at least one special character');
    });

    it('returns success for password with all required elements', () => {
      // arrange
      const password = 'ValidPass123!@#';

      // act
      const result = validatePassword(password);

      // assert
      expect(result.valid).toBe(true);
    });
  });
});
