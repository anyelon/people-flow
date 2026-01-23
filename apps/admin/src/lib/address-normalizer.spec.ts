/**
 * Unit tests for address-normalizer utility
 *
 * Tests address normalization, country-specific validation,
 * and API formatting for user address data.
 */

import {
  normalizeAddress,
  validateAddressFields,
  formatAddressForAPI,
  type ValidationErrors,
} from './address-normalizer';
import type { Address } from '@my-workspace/validation';

describe('address-normalizer', () => {
  describe('normalizeAddress', () => {
    it('should normalize complete US address', () => {
      const address: Address = {
        country: 'us',
        street: '  123 Main St  ',
        street2: ' Apt 4B ',
        city: ' San Francisco ',
        state: ' ca ',
        postalCode: ' 94102 ',
      };

      const result = normalizeAddress(address);

      expect(result.country).toBe('US');
      expect(result.street).toBe('123 Main St');
      expect(result.street2).toBe('Apt 4B');
      expect(result.city).toBe('San Francisco');
      expect(result.state).toBe('CA');
      expect(result.postalCode).toBe('94102');
    });

    it('should normalize UK address', () => {
      const address: Address = {
        country: 'gb',
        street: '  10 Downing Street  ',
        city: ' London ',
        postalCode: ' sw1a 2aa ',
      };

      const result = normalizeAddress(address);

      expect(result.country).toBe('GB');
      expect(result.street).toBe('10 Downing Street');
      expect(result.city).toBe('London');
      expect(result.postalCode).toBe('SW1A 2AA');
    });

    it('should normalize Canadian address', () => {
      const address: Address = {
        country: 'ca',
        street: ' 123 Main St ',
        city: ' Ottawa ',
        state: ' on ',
        postalCode: ' k1a 0b1 ',
      };

      const result = normalizeAddress(address);

      expect(result.country).toBe('CA');
      expect(result.state).toBe('ON');
      expect(result.postalCode).toBe('K1A 0B1');
    });

    it('should normalize Australian address', () => {
      const address: Address = {
        country: 'au',
        street: ' 123 Example St ',
        city: ' Sydney ',
        state: ' nsw ',
        postalCode: ' 2000 ',
      };

      const result = normalizeAddress(address);

      expect(result.country).toBe('AU');
      expect(result.state).toBe('NSW');
      expect(result.postalCode).toBe('2000');
    });

    it('should handle address without optional street2', () => {
      const address: Address = {
        country: 'us',
        street: '123 Main St',
        city: 'Boston',
        state: 'MA',
        postalCode: '02101',
      };

      const result = normalizeAddress(address);

      expect(result.street2).toBeUndefined();
    });

    it('should normalize Unicode characters using NFC', () => {
      const address: Address = {
        country: 'fr',
        street: 'Café René',
        city: 'Paris',
        postalCode: '75001',
      };

      const result = normalizeAddress(address);

      expect(result.street).toBe('Café René');
      expect(result.street.normalize('NFC')).toBe(result.street);
    });

    it('should handle empty optional state', () => {
      const address: Address = {
        country: 'GB',
        street: '10 Downing St',
        city: 'London',
        postalCode: 'SW1A 2AA',
      };

      const result = normalizeAddress(address);

      expect(result.state).toBeUndefined();
    });
  });

  describe('validateAddressFields', () => {
    describe('US addresses', () => {
      it('should pass validation for complete US address', () => {
        const address: Address = {
          country: 'US',
          street: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94102',
        };

        const errors = validateAddressFields(address, 'US');

        expect(errors).toEqual({});
      });

      it('should fail when state is missing for US', () => {
        const address: Address = {
          country: 'US',
          street: '123 Main St',
          city: 'San Francisco',
          postalCode: '94102',
        };

        const errors = validateAddressFields(address, 'US');

        expect(errors.state).toBeDefined();
        expect(errors.state).toContain('required');
      });

      it('should fail when postal code is missing for US', () => {
        const address: Address = {
          country: 'US',
          street: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
        };

        const errors = validateAddressFields(address, 'US');

        expect(errors.postalCode).toBeDefined();
        expect(errors.postalCode).toContain('required');
      });
    });

    describe('Canadian addresses', () => {
      it('should pass validation for complete Canadian address', () => {
        const address: Address = {
          country: 'CA',
          street: '123 Main St',
          city: 'Ottawa',
          state: 'ON',
          postalCode: 'K1A 0B1',
        };

        const errors = validateAddressFields(address, 'CA');

        expect(errors).toEqual({});
      });

      it('should fail when province is missing for CA', () => {
        const address: Address = {
          country: 'CA',
          street: '123 Main St',
          city: 'Ottawa',
          postalCode: 'K1A 0B1',
        };

        const errors = validateAddressFields(address, 'CA');

        expect(errors.state).toBeDefined();
        expect(errors.state).toContain('required');
      });
    });

    describe('Australian addresses', () => {
      it('should pass validation for complete Australian address', () => {
        const address: Address = {
          country: 'AU',
          street: '123 Example St',
          city: 'Sydney',
          state: 'NSW',
          postalCode: '2000',
        };

        const errors = validateAddressFields(address, 'AU');

        expect(errors).toEqual({});
      });

      it('should fail when state is missing for AU', () => {
        const address: Address = {
          country: 'AU',
          street: '123 Example St',
          city: 'Sydney',
          postalCode: '2000',
        };

        const errors = validateAddressFields(address, 'AU');

        expect(errors.state).toBeDefined();
        expect(errors.state).toContain('required');
      });
    });

    describe('Indian addresses', () => {
      it('should pass validation for complete Indian address', () => {
        const address: Address = {
          country: 'IN',
          street: '123 Main Rd',
          city: 'Mumbai',
          state: 'MH',
          postalCode: '400001',
        };

        const errors = validateAddressFields(address, 'IN');

        expect(errors).toEqual({});
      });

      it('should fail when state is missing for IN', () => {
        const address: Address = {
          country: 'IN',
          street: '123 Main Rd',
          city: 'Mumbai',
          postalCode: '400001',
        };

        const errors = validateAddressFields(address, 'IN');

        expect(errors.state).toBeDefined();
        expect(errors.state).toContain('required');
      });
    });

    describe('UK addresses', () => {
      it('should pass validation for UK address without state', () => {
        const address: Address = {
          country: 'GB',
          street: '10 Downing Street',
          city: 'London',
          postalCode: 'SW1A 2AA',
        };

        const errors = validateAddressFields(address, 'GB');

        expect(errors).toEqual({});
      });
    });

    describe('German addresses', () => {
      it('should pass validation for German address without state', () => {
        const address: Address = {
          country: 'DE',
          street: 'Unter den Linden 1',
          city: 'Berlin',
          postalCode: '10117',
        };

        const errors = validateAddressFields(address, 'DE');

        expect(errors).toEqual({});
      });
    });

    describe('required fields for all countries', () => {
      it('should fail when street is missing', () => {
        const address: Address = {
          country: 'US',
          street: '',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94102',
        };

        const errors = validateAddressFields(address, 'US');

        expect(errors.street).toBeDefined();
        expect(errors.street).toContain('required');
      });

      it('should fail when city is missing', () => {
        const address: Address = {
          country: 'US',
          street: '123 Main St',
          city: '',
          state: 'CA',
          postalCode: '94102',
        };

        const errors = validateAddressFields(address, 'US');

        expect(errors.city).toBeDefined();
        expect(errors.city).toContain('required');
      });

      it('should fail when postal code is missing', () => {
        const address: Address = {
          country: 'GB',
          street: '10 Downing St',
          city: 'London',
          postalCode: '',
        };

        const errors = validateAddressFields(address, 'GB');

        expect(errors.postalCode).toBeDefined();
        expect(errors.postalCode).toContain('required');
      });
    });
  });

  describe('formatAddressForAPI', () => {
    it('should format complete address form data', () => {
      const formData = {
        country: 'us',
        street: '  123 Main St  ',
        street2: ' Apt 4B ',
        city: ' San Francisco ',
        state: ' ca ',
        postalCode: ' 94102 ',
      };

      const result = formatAddressForAPI(formData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.country).toBe('US');
        expect(result.data.street).toBe('123 Main St');
        expect(result.data.street2).toBe('Apt 4B');
        expect(result.data.city).toBe('San Francisco');
        expect(result.data.state).toBe('CA');
        expect(result.data.postalCode).toBe('94102');
      }
    });

    it('should format address without street2', () => {
      const formData = {
        country: 'GB',
        street: '10 Downing Street',
        city: 'London',
        postalCode: 'SW1A 2AA',
      };

      const result = formatAddressForAPI(formData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.street2).toBeUndefined();
      }
    });

    it('should validate US address requires state', () => {
      const formData = {
        country: 'US',
        street: '123 Main St',
        city: 'San Francisco',
        postalCode: '94102',
      };

      const result = formatAddressForAPI(formData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.state).toBeDefined();
        expect(result.error.state).toContain('required');
      }
    });

    it('should fail when required fields are missing', () => {
      const formData = {
        country: 'US',
        street: '',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94102',
      };

      const result = formatAddressForAPI(formData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.street).toBeDefined();
      }
    });

    it('should handle null as undefined for optional street2', () => {
      const formData = {
        country: 'US',
        street: '123 Main St',
        street2: null,
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94102',
      };

      const result = formatAddressForAPI(formData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.street2).toBeUndefined();
      }
    });

    it('should handle empty string as undefined for optional street2', () => {
      const formData = {
        country: 'US',
        street: '123 Main St',
        street2: '   ',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94102',
      };

      const result = formatAddressForAPI(formData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.street2).toBeUndefined();
      }
    });
  });
});
