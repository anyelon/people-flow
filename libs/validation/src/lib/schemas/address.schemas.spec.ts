import { describe, it, expect } from '@jest/globals';
import { addressSchema } from './address.schemas';

describe('addressSchema', () => {
  describe('valid addresses', () => {
    it('should accept valid US address with all fields', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '123 Main St',
        street2: 'Apt 4B',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94102',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.country).toBe('US');
        expect(result.data.street).toBe('123 Main St');
        expect(result.data.city).toBe('San Francisco');
        expect(result.data.state).toBe('CA');
        expect(result.data.postalCode).toBe('94102');
      }
    });

    it('should accept valid US address without optional street2', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '456 Oak Ave',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
      });

      expect(result.success).toBe(true);
    });

    it('should accept valid UK address', () => {
      const result = addressSchema.safeParse({
        country: 'GB',
        street: '10 Downing Street',
        city: 'London',
        postalCode: 'SW1A 2AA',
      });

      expect(result.success).toBe(true);
    });

    it('should accept valid Singapore address without state', () => {
      const result = addressSchema.safeParse({
        country: 'SG',
        street: '1 Raffles Place',
        city: 'Singapore',
        postalCode: '048616',
      });

      expect(result.success).toBe(true);
    });

    it('should accept valid Japan address with unicode characters', () => {
      const result = addressSchema.safeParse({
        country: 'JP',
        street: '東京都渋谷区1-1-1',
        city: '渋谷区',
        postalCode: '150-0001',
      });

      expect(result.success).toBe(true);
    });

    it('should accept valid address with trimmed whitespace', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '  789 Elm St  ',
        city: '  Boston  ',
        state: '  MA  ',
        postalCode: '  02101  ',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.street).toBe('789 Elm St');
        expect(result.data.city).toBe('Boston');
        expect(result.data.state).toBe('MA');
        expect(result.data.postalCode).toBe('02101');
      }
    });

    it('should accept valid address with unicode normalization (Chinese)', () => {
      const result = addressSchema.safeParse({
        country: 'CN',
        street: '北京市朝阳区',
        city: '北京',
        postalCode: '100000',
      });

      expect(result.success).toBe(true);
    });

    it('should accept valid address with unicode normalization (Arabic)', () => {
      const result = addressSchema.safeParse({
        country: 'SA',
        street: 'شارع الملك فهد',
        city: 'الرياض',
        postalCode: '12345',
      });

      expect(result.success).toBe(true);
    });
  });

  describe('country-specific validation', () => {
    it('should reject US address without required state field', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '123 Main St',
        city: 'San Francisco',
        postalCode: '94102',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('State');
      }
    });

    it('should reject US address with invalid postal code format', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '123 Main St',
        city: 'San Francisco',
        state: 'CA',
        postalCode: 'ABCDE',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('postal');
      }
    });

    it('should reject UK address with invalid postal code format', () => {
      const result = addressSchema.safeParse({
        country: 'GB',
        street: '10 Downing Street',
        city: 'London',
        postalCode: '123',
      });

      expect(result.success).toBe(false);
    });

    it('should reject Singapore address with invalid postal code format', () => {
      const result = addressSchema.safeParse({
        country: 'SG',
        street: '1 Raffles Place',
        city: 'Singapore',
        postalCode: 'ABC',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('all or nothing validation', () => {
    it('should accept completely empty address (all fields undefined)', () => {
      const result = addressSchema.safeParse({});

      expect(result.success).toBe(true);
    });

    it('should accept completely empty address (all fields null)', () => {
      const result = addressSchema.safeParse({
        country: undefined,
        street: undefined,
        city: undefined,
        state: undefined,
        postalCode: undefined,
      });

      expect(result.success).toBe(true);
    });

    it('should reject address with only country', () => {
      const result = addressSchema.safeParse({
        country: 'US',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('all');
      }
    });

    it('should reject address with only street', () => {
      const result = addressSchema.safeParse({
        street: '123 Main St',
      });

      expect(result.success).toBe(false);
    });

    it('should reject address with country and street but missing city', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '123 Main St',
        state: 'CA',
        postalCode: '94102',
      });

      expect(result.success).toBe(false);
    });

    it('should reject address with country and city but missing street', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94102',
      });

      expect(result.success).toBe(false);
    });

    it('should reject address with country, street, and city but missing postal code', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '123 Main St',
        city: 'San Francisco',
        state: 'CA',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('invalid inputs', () => {
    it('should reject address with zero-width characters', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '123 Main\u200BSt', // Zero-width space
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94102',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('invalid');
      }
    });

    it('should reject address with street longer than 255 characters', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: 'A'.repeat(256),
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94102',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('255');
      }
    });

    it('should reject address with empty string for required field', () => {
      const result = addressSchema.safeParse({
        country: 'US',
        street: '',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94102',
      });

      expect(result.success).toBe(false);
    });

    it('should reject address with invalid country code', () => {
      const result = addressSchema.safeParse({
        country: 'XYZ',
        street: '123 Main St',
        city: 'San Francisco',
        postalCode: '94102',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('optional fields', () => {
    it('should accept address with district field (for countries that use it)', () => {
      const result = addressSchema.safeParse({
        country: 'BR',
        street: 'Avenida Paulista 1000',
        city: 'São Paulo',
        state: 'SP',
        postalCode: '01310-100',
        district: 'Bela Vista',
      });

      expect(result.success).toBe(true);
    });

    it('should accept address with neighborhood field', () => {
      const result = addressSchema.safeParse({
        country: 'MX',
        street: 'Calle Principal 123',
        city: 'Ciudad de México',
        postalCode: '01000',
        neighborhood: 'Centro',
      });

      expect(result.success).toBe(true);
    });
  });
});
