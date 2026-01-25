import { describe, it, expect } from '@jest/globals';
import { dateOfBirthSchema } from './dob.schemas';

describe('dateOfBirthSchema', () => {
  describe('valid dates', () => {
    it('should accept valid date for 25-year-old', () => {
      // Today is 2026-01-22, so 2000-01-22 makes them 26 years old
      const result = dateOfBirthSchema.safeParse('2000-01-22');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('2000-01-22');
      }
    });

    it('should accept valid date for 13-year-old (minimum age)', () => {
      // Today is 2026-01-22, so 2013-01-22 makes them exactly 13 years old
      const result = dateOfBirthSchema.safeParse('2013-01-22');

      expect(result.success).toBe(true);
    });

    it('should accept valid date for 130-year-old (maximum age)', () => {
      // Calculate date for someone exactly 130 years old today
      const today = new Date();
      const exactlyOneHundredThirtyYearsAgo = new Date(today);
      exactlyOneHundredThirtyYearsAgo.setFullYear(today.getFullYear() - 130);
      const dateString = exactlyOneHundredThirtyYearsAgo
        .toISOString()
        .split('T')[0];

      const result = dateOfBirthSchema.safeParse(dateString);

      expect(result.success).toBe(true);
    });

    it('should accept leap year date (Feb 29)', () => {
      const result = dateOfBirthSchema.safeParse('2000-02-29');

      expect(result.success).toBe(true);
    });

    it('should accept date when birthday has already occurred this year', () => {
      // Jan 15 has already occurred (today is Jan 22)
      const result = dateOfBirthSchema.safeParse('2000-01-15');

      expect(result.success).toBe(true);
    });
  });

  describe('invalid dates', () => {
    it('should reject future date', () => {
      const result = dateOfBirthSchema.safeParse('2030-01-01');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('future');
      }
    });

    it("should reject today's date", () => {
      const result = dateOfBirthSchema.safeParse('2026-01-22');

      expect(result.success).toBe(false);
    });

    it('should reject age less than 13', () => {
      // Calculate date for someone who is 12 years old (birthday hasn't occurred yet)
      // Subtract 13 years and add 1 day to ensure birthday is in the future
      const today = new Date();
      const thirteenYearsAgo = new Date(today);
      thirteenYearsAgo.setFullYear(today.getFullYear() - 13);
      thirteenYearsAgo.setDate(thirteenYearsAgo.getDate() + 1);
      const dateString = thirteenYearsAgo.toISOString().split('T')[0];

      const result = dateOfBirthSchema.safeParse(dateString);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('13');
      }
    });

    it('should reject age greater than 130', () => {
      // 1896-01-21 would make them 130 years old + 1 day
      const result = dateOfBirthSchema.safeParse('1896-01-21');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('130');
      }
    });

    it('should reject invalid date format', () => {
      const result = dateOfBirthSchema.safeParse('01/22/2000');

      expect(result.success).toBe(false);
    });

    it('should reject invalid date (Feb 30)', () => {
      const result = dateOfBirthSchema.safeParse('2000-02-30');

      expect(result.success).toBe(false);
    });

    it('should reject empty string', () => {
      const result = dateOfBirthSchema.safeParse('');

      expect(result.success).toBe(false);
    });

    it('should reject non-string value', () => {
      const result = dateOfBirthSchema.safeParse(new Date());

      expect(result.success).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('should correctly handle leap year birthday when current year is not leap year', () => {
      // Someone born on Feb 29, 2000 (leap year)
      // Today is Jan 22, 2026 (not a leap year)
      const result = dateOfBirthSchema.safeParse('2000-02-29');

      expect(result.success).toBe(true);
    });

    it("should handle birthday that hasn't occurred yet this year", () => {
      // Today is Jan 22, so someone born on Dec 31 hasn't had birthday yet this year
      // 2012-12-31 would make them 13 years old (birthday in 344 days)
      const result = dateOfBirthSchema.safeParse('2012-12-31');

      expect(result.success).toBe(true);
    });

    it('should reject Feb 29 in non-leap year', () => {
      const result = dateOfBirthSchema.safeParse('2001-02-29');

      expect(result.success).toBe(false);
    });
  });
});
