import { describe, it, expect } from '@jest/globals';
import { genderSchema, genderWithDescriptionSchema } from './gender.schemas';

describe('genderSchema', () => {
  describe('valid values', () => {
    it('should accept "male"', () => {
      const result = genderSchema.safeParse('male');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('male');
      }
    });

    it('should accept "female"', () => {
      const result = genderSchema.safeParse('female');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('female');
      }
    });

    it('should accept "non-binary"', () => {
      const result = genderSchema.safeParse('non-binary');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('non-binary');
      }
    });

    it('should accept "prefer-not-to-say"', () => {
      const result = genderSchema.safeParse('prefer-not-to-say');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('prefer-not-to-say');
      }
    });

    it('should accept "prefer-to-describe"', () => {
      const result = genderSchema.safeParse('prefer-to-describe');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('prefer-to-describe');
      }
    });
  });

  describe('invalid values', () => {
    it('should reject empty string', () => {
      const result = genderSchema.safeParse('');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('Invalid');
      }
    });

    it('should reject invalid gender value', () => {
      const result = genderSchema.safeParse('other');

      expect(result.success).toBe(false);
    });

    it('should reject number', () => {
      const result = genderSchema.safeParse(123);

      expect(result.success).toBe(false);
    });
  });
});

describe('genderWithDescriptionSchema', () => {
  describe('valid values', () => {
    it('should accept "male" without description', () => {
      const result = genderWithDescriptionSchema.safeParse({
        gender: 'male',
      });

      expect(result.success).toBe(true);
    });

    it('should accept "prefer-to-describe" with description', () => {
      const result = genderWithDescriptionSchema.safeParse({
        gender: 'prefer-to-describe',
        genderDescription: 'Non-conforming',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.genderDescription).toBe('Non-conforming');
      }
    });

    it('should trim and accept description', () => {
      const result = genderWithDescriptionSchema.safeParse({
        gender: 'prefer-to-describe',
        genderDescription: '  Gender fluid  ',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.genderDescription).toBe('Gender fluid');
      }
    });
  });

  describe('invalid values', () => {
    it('should reject "prefer-to-describe" without description', () => {
      const result = genderWithDescriptionSchema.safeParse({
        gender: 'prefer-to-describe',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain(
          'description is required',
        );
      }
    });

    it('should reject "prefer-to-describe" with empty description', () => {
      const result = genderWithDescriptionSchema.safeParse({
        gender: 'prefer-to-describe',
        genderDescription: '',
      });

      expect(result.success).toBe(false);
    });

    it('should reject description longer than 100 characters', () => {
      const result = genderWithDescriptionSchema.safeParse({
        gender: 'prefer-to-describe',
        genderDescription: 'a'.repeat(101),
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('100');
      }
    });
  });
});
