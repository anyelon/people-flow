import { describe, it, expect } from '@jest/globals';
import { updateProfileFieldsSchema } from './profile.schemas';

describe('updateProfileFieldsSchema', () => {
  describe('valid profile updates', () => {
    it('should accept profile update with all fields', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: 'male',
        dateOfBirth: '1990-01-15',
        phoneNumber: '+14155552671',
        address: {
          country: 'US',
          street: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94102',
        },
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.gender).toBe('male');
        expect(result.data.dateOfBirth).toBe('1990-01-15');
        expect(result.data.phoneNumber).toBe('+14155552671');
        expect(result.data.address?.country).toBe('US');
      }
    });

    it('should accept profile update with only gender', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: 'female',
      });

      expect(result.success).toBe(true);
    });

    it('should accept profile update with only DOB', () => {
      const result = updateProfileFieldsSchema.safeParse({
        dateOfBirth: '1995-06-20',
      });

      expect(result.success).toBe(true);
    });

    it('should accept profile update with only phone', () => {
      const result = updateProfileFieldsSchema.safeParse({
        phoneNumber: '+442071838750',
      });

      expect(result.success).toBe(true);
    });

    it('should accept profile update with only address', () => {
      const result = updateProfileFieldsSchema.safeParse({
        address: {
          country: 'GB',
          street: '10 Downing Street',
          city: 'London',
          postalCode: 'SW1A 2AA',
        },
      });

      expect(result.success).toBe(true);
    });

    it('should accept profile update with prefer-to-describe gender and description', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: 'prefer-to-describe',
        genderDescription: 'Non-binary',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.genderDescription).toBe('Non-binary');
      }
    });

    it('should accept empty profile update (no fields)', () => {
      const result = updateProfileFieldsSchema.safeParse({});

      expect(result.success).toBe(true);
    });
  });

  describe('invalid profile updates', () => {
    it('should reject invalid gender value', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: 'invalid',
      });

      expect(result.success).toBe(false);
    });

    it('should reject invalid DOB (future date)', () => {
      const result = updateProfileFieldsSchema.safeParse({
        dateOfBirth: '2030-01-01',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('future');
      }
    });

    it('should reject invalid phone number format', () => {
      const result = updateProfileFieldsSchema.safeParse({
        phoneNumber: '1234567890',
      });

      expect(result.success).toBe(false);
    });

    it('should reject invalid address (missing required fields)', () => {
      const result = updateProfileFieldsSchema.safeParse({
        address: {
          country: 'US',
        },
      });

      expect(result.success).toBe(false);
    });

    it('should reject prefer-to-describe without description', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: 'prefer-to-describe',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('description');
      }
    });
  });

  describe('partial updates', () => {
    it('should accept multiple fields together', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: 'non-binary',
        dateOfBirth: '1988-12-25',
        phoneNumber: '+6598765432',
      });

      expect(result.success).toBe(true);
    });

    it('should validate each field independently', () => {
      // Valid gender but invalid phone
      const result = updateProfileFieldsSchema.safeParse({
        gender: 'male',
        phoneNumber: 'invalid',
      });

      expect(result.success).toBe(false);
      // Should fail on phone number validation
      if (!result.success) {
        const phoneError = result.error.issues.find(
          (issue) => issue.path[0] === 'phoneNumber',
        );
        expect(phoneError).toBeDefined();
      }
    });
  });

  describe('optional fields', () => {
    it('should allow all fields to be undefined', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: undefined,
        genderDescription: undefined,
        dateOfBirth: undefined,
        phoneNumber: undefined,
        address: undefined,
      });

      expect(result.success).toBe(true);
    });

    it('should allow all fields to be null (MongoDB unset values)', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: null,
        genderDescription: null,
        dateOfBirth: null,
        phoneNumber: null,
        address: null,
      });

      expect(result.success).toBe(true);
    });

    it('should strip unknown fields', () => {
      const result = updateProfileFieldsSchema.safeParse({
        gender: 'male',
        unknownField: 'should be stripped',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect('unknownField' in result.data).toBe(false);
      }
    });
  });
});
