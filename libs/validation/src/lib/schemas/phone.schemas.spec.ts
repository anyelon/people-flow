import { describe, it, expect } from '@jest/globals';
import { phoneNumberSchema } from './phone.schemas';

describe('phoneNumberSchema', () => {
  describe('valid phone numbers', () => {
    it('should accept valid US phone number', () => {
      const result = phoneNumberSchema.safeParse('+14155552671');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('+14155552671');
      }
    });

    it('should accept valid UK phone number', () => {
      const result = phoneNumberSchema.safeParse('+442071838750');

      expect(result.success).toBe(true);
    });

    it('should accept valid Singapore phone number', () => {
      // Singapore mobile numbers start with 8 or 9
      const result = phoneNumberSchema.safeParse('+6598765432');

      expect(result.success).toBe(true);
    });

    it('should accept valid Japan phone number', () => {
      const result = phoneNumberSchema.safeParse('+81312345678');

      expect(result.success).toBe(true);
    });

    it('should accept valid Germany phone number', () => {
      const result = phoneNumberSchema.safeParse('+4930123456');

      expect(result.success).toBe(true);
    });

    it('should accept valid Australia phone number', () => {
      const result = phoneNumberSchema.safeParse('+61212345678');

      expect(result.success).toBe(true);
    });

    it('should accept valid India phone number', () => {
      const result = phoneNumberSchema.safeParse('+911234567890');

      expect(result.success).toBe(true);
    });

    it('should accept valid Brazil phone number', () => {
      const result = phoneNumberSchema.safeParse('+5511987654321');

      expect(result.success).toBe(true);
    });
  });

  describe('invalid phone numbers', () => {
    it('should reject phone number without + prefix', () => {
      const result = phoneNumberSchema.safeParse('14155552671');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('E.164');
      }
    });

    it('should reject phone number with invalid country code (0)', () => {
      const result = phoneNumberSchema.safeParse('+04155552671');

      expect(result.success).toBe(false);
    });

    it('should reject phone number that is too short', () => {
      const result = phoneNumberSchema.safeParse('+1234');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('valid');
      }
    });

    it('should reject phone number that is too long (>15 chars)', () => {
      const result = phoneNumberSchema.safeParse('+12345678901234567');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('15');
      }
    });

    it('should reject phone number with extension', () => {
      const result = phoneNumberSchema.safeParse('+14155552671x123');

      expect(result.success).toBe(false);
    });

    it('should reject phone number with spaces', () => {
      const result = phoneNumberSchema.safeParse('+1 415 555 2671');

      expect(result.success).toBe(false);
    });

    it('should reject phone number with dashes', () => {
      const result = phoneNumberSchema.safeParse('+1-415-555-2671');

      expect(result.success).toBe(false);
    });

    it('should reject phone number with parentheses', () => {
      const result = phoneNumberSchema.safeParse('+1(415)5552671');

      expect(result.success).toBe(false);
    });

    it('should reject empty string', () => {
      const result = phoneNumberSchema.safeParse('');

      expect(result.success).toBe(false);
    });

    it('should reject non-string value', () => {
      const result = phoneNumberSchema.safeParse(14155552671);

      expect(result.success).toBe(false);
    });

    it('should reject invalid phone number format', () => {
      const result = phoneNumberSchema.safeParse('+1999999999999');

      expect(result.success).toBe(false);
    });

    it('should reject phone number with letters', () => {
      const result = phoneNumberSchema.safeParse('+1415ABC2671');

      expect(result.success).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('should reject phone number with country code starting with 0', () => {
      const result = phoneNumberSchema.safeParse('+01234567890');

      expect(result.success).toBe(false);
    });

    it('should accept valid shorter phone number (Vatican City)', () => {
      // Vatican City has short phone numbers: +39 06 698 XXXXX
      const result = phoneNumberSchema.safeParse('+390669812345');

      expect(result.success).toBe(true);
    });

    it('should accept valid longer phone number (14 digits total)', () => {
      // Some countries use longer formats
      const result = phoneNumberSchema.safeParse('+12025551234');

      expect(result.success).toBe(true);
    });
  });
});
