/**
 * Unit tests for phone-formatter utility
 *
 * Tests phone number parsing, formatting, and normalization
 * using E.164 international phone number format.
 */

import {
  parseE164ToUI,
  formatUIToE164,
  normalizePhoneInput,
  validatePhoneInput,
  type PhoneUIState,
} from './phone-formatter';

describe('phone-formatter', () => {
  describe('parseE164ToUI', () => {
    it('should parse US phone number to UI state', () => {
      const result = parseE164ToUI('+14155552671');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.country).toBe('US');
        expect(result.data.number).toBe('4155552671');
      }
    });

    it('should parse UK phone number to UI state', () => {
      const result = parseE164ToUI('+442071234567');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.country).toBe('GB');
        expect(result.data.number).toBe('2071234567');
      }
    });

    it('should parse Canadian phone number to UI state', () => {
      const result = parseE164ToUI('+16135551234');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.country).toBe('CA');
        expect(result.data.number).toBe('6135551234');
      }
    });

    it('should parse Australian phone number to UI state', () => {
      const result = parseE164ToUI('+61234567890');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.country).toBe('AU');
        expect(result.data.number).toBe('234567890');
      }
    });

    it('should parse Japanese phone number to UI state', () => {
      const result = parseE164ToUI('+81312345678');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.country).toBe('JP');
        expect(result.data.number).toBe('312345678');
      }
    });

    it('should fail for empty string', () => {
      const result = parseE164ToUI('');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Phone number');
      }
    });

    it('should fail for invalid E.164 format (missing +)', () => {
      const result = parseE164ToUI('14155552671');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('E.164');
      }
    });

    it('should fail for invalid phone number', () => {
      const result = parseE164ToUI('+1234');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('valid');
      }
    });

    it('should fail for phone number with letters', () => {
      const result = parseE164ToUI('+1415555ABCD');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('valid');
      }
    });
  });

  describe('formatUIToE164', () => {
    it('should format US phone to E.164', () => {
      const result = formatUIToE164('US', '4155552671');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('+14155552671');
      }
    });

    it('should format UK phone to E.164', () => {
      const result = formatUIToE164('GB', '2071234567');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('+442071234567');
      }
    });

    it('should format Canadian phone to E.164', () => {
      const result = formatUIToE164('CA', '6135551234');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('+16135551234');
      }
    });

    it('should format Australian phone to E.164', () => {
      const result = formatUIToE164('AU', '234567890');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('+61234567890');
      }
    });

    it('should format Japanese phone to E.164', () => {
      const result = formatUIToE164('JP', '312345678');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('+81312345678');
      }
    });

    it('should normalize national number before formatting', () => {
      const result = formatUIToE164('US', '(415) 555-2671');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('+14155552671');
      }
    });

    it('should fail for invalid country code', () => {
      const result = formatUIToE164('XX', '1234567890');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('INVALID_COUNTRY');
      }
    });

    it('should fail for empty national number', () => {
      const result = formatUIToE164('US', '');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('number');
      }
    });

    it('should fail for invalid national number format', () => {
      const result = formatUIToE164('US', '123');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('valid');
      }
    });

    it('should fail for national number with letters', () => {
      const result = formatUIToE164('US', '415555ABCD');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('valid');
      }
    });
  });

  describe('normalizePhoneInput', () => {
    it('should remove parentheses from phone number', () => {
      const result = normalizePhoneInput('(415) 555-2671');

      expect(result).toBe('4155552671');
    });

    it('should remove hyphens from phone number', () => {
      const result = normalizePhoneInput('415-555-2671');

      expect(result).toBe('4155552671');
    });

    it('should remove spaces from phone number', () => {
      const result = normalizePhoneInput('415 555 2671');

      expect(result).toBe('4155552671');
    });

    it('should remove dots from phone number', () => {
      const result = normalizePhoneInput('415.555.2671');

      expect(result).toBe('4155552671');
    });

    it('should remove mixed formatting characters', () => {
      const result = normalizePhoneInput('(415) 555-2671 ext. 123');

      expect(result).toBe('4155552671123');
    });

    it('should preserve plus sign at start', () => {
      const result = normalizePhoneInput('+1 (415) 555-2671');

      expect(result).toBe('+14155552671');
    });

    it('should handle already normalized input', () => {
      const result = normalizePhoneInput('4155552671');

      expect(result).toBe('4155552671');
    });

    it('should handle empty string', () => {
      const result = normalizePhoneInput('');

      expect(result).toBe('');
    });

    it('should handle only formatting characters', () => {
      const result = normalizePhoneInput('()- .');

      expect(result).toBe('');
    });

    it('should handle international format with country code', () => {
      const result = normalizePhoneInput('+44 20 7123 4567');

      expect(result).toBe('+442071234567');
    });
  });

  describe('type exports', () => {
    it('should export PhoneUIState type', () => {
      const phoneState: PhoneUIState = {
        country: 'US',
        number: '4155552671',
      };

      expect(phoneState.country).toBe('US');
      expect(phoneState.number).toBe('4155552671');
    });
  });

  describe('validatePhoneInput', () => {
    it('should pass validation for valid US phone number', () => {
      const result = validatePhoneInput('US', '4155552671');

      expect(result.success).toBe(true);
    });

    it('should pass validation for valid UK phone number', () => {
      const result = validatePhoneInput('GB', '2071234567');

      expect(result.success).toBe(true);
    });

    it('should pass validation for valid Canadian phone number', () => {
      const result = validatePhoneInput('CA', '6135551234');

      expect(result.success).toBe(true);
    });

    it('should fail for empty national number', () => {
      const result = validatePhoneInput('US', '');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Phone number');
      }
    });

    it('should fail for invalid country code', () => {
      const result = validatePhoneInput('XX', '1234567890');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('XX');
      }
    });

    it('should fail for too few digits (US)', () => {
      const result = validatePhoneInput('US', '123');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('United States');
        expect(result.error.message).toContain('valid');
      }
    });

    it('should fail for too many digits (US)', () => {
      const result = validatePhoneInput('US', '41555526711234567890');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('United States');
      }
    });

    it('should fail for invalid format with letters', () => {
      const result = validatePhoneInput('US', '415555ABCD');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('United States');
      }
    });

    it('should normalize formatting characters before validation', () => {
      const result = validatePhoneInput('US', '(415) 555-2671');

      expect(result.success).toBe(true);
    });

    it('should fail for wrong country (US number with GB country)', () => {
      const result = validatePhoneInput('GB', '4155552671');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('United Kingdom');
      }
    });
  });
});
