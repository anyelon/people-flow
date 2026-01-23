/**
 * Unit tests for profile field validation utility
 *
 * Tests individual field validation for real-time feedback in the UI.
 * Uses shared Zod schemas from @my-workspace/validation.
 */

import {
  validateDateOfBirth,
  validateGenderDescription,
  type ValidationResult,
} from './profile-field-validator';

describe('profile-field-validator', () => {
  describe('validateDateOfBirth', () => {
    it('should pass validation for valid date with age >= 13', () => {
      const validDate = '2000-01-15'; // ~24 years old
      const result = validateDateOfBirth(validDate);

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should fail for empty string', () => {
      const result = validateDateOfBirth('');

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('required');
    });

    it('should fail for future date', () => {
      const futureDate = '2099-01-01';
      const result = validateDateOfBirth(futureDate);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('cannot be in the future');
    });

    it('should fail for age < 13', () => {
      const today = new Date();
      const year = today.getFullYear() - 10; // 10 years old
      const recentDate = `${year}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      const result = validateDateOfBirth(recentDate);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('at least 13 years old');
    });

    it('should fail for age > 130', () => {
      const ancientDate = '1800-01-01';
      const result = validateDateOfBirth(ancientDate);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('130 years');
    });

    it('should fail for invalid date format', () => {
      const invalidDate = '01/15/2000'; // MM/DD/YYYY instead of YYYY-MM-DD
      const result = validateDateOfBirth(invalidDate);

      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should fail for invalid date (Feb 30)', () => {
      const invalidDate = '2000-02-30';
      const result = validateDateOfBirth(invalidDate);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('valid date');
    });

    it('should pass for exact 13th birthday', () => {
      const today = new Date();
      const year = today.getFullYear() - 13;
      const exactBirthday = `${year}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      const result = validateDateOfBirth(exactBirthday);

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should pass for exact 130th birthday', () => {
      const today = new Date();
      const year = today.getFullYear() - 130;
      const exactBirthday = `${year}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      const result = validateDateOfBirth(exactBirthday);

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });

  describe('validateGenderDescription', () => {
    it('should pass validation when gender is not prefer-to-describe', () => {
      const result = validateGenderDescription('', 'male');

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should pass validation when gender is prefer-to-describe and description provided', () => {
      const result = validateGenderDescription(
        'Genderfluid',
        'prefer-to-describe',
      );

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should fail when gender is prefer-to-describe and description is empty', () => {
      const result = validateGenderDescription('', 'prefer-to-describe');

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('required');
    });

    it('should fail when gender is prefer-to-describe and description is whitespace', () => {
      const result = validateGenderDescription('   ', 'prefer-to-describe');

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('required');
    });

    it('should fail when description exceeds 100 characters', () => {
      const longDescription = 'a'.repeat(101);
      const result = validateGenderDescription(
        longDescription,
        'prefer-to-describe',
      );

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('100');
    });

    it('should pass when description is exactly 100 characters', () => {
      const maxDescription = 'a'.repeat(100);
      const result = validateGenderDescription(
        maxDescription,
        'prefer-to-describe',
      );

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should pass when gender is undefined and description is empty', () => {
      const result = validateGenderDescription('', undefined);

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });

  describe('ValidationResult type', () => {
    it('should export ValidationResult type', () => {
      const validResult: ValidationResult = { isValid: true };
      const invalidResult: ValidationResult = {
        isValid: false,
        error: 'Error message',
      };

      expect(validResult.isValid).toBe(true);
      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.error).toBe('Error message');
    });
  });
});
