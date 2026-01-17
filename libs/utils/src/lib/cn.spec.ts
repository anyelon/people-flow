import { cn } from './cn.js';

describe('utils/cn', () => {
  describe('when merging class names', () => {
    it('combines multiple class names into a single string', () => {
      const result = cn('flex', 'items-center', 'justify-between');

      expect(result).toBe('flex items-center justify-between');
    });

    it('handles conditional classes correctly', () => {
      const isActive = true;
      const result = cn('base-class', isActive && 'active-class');

      expect(result).toBe('base-class active-class');
    });

    it('merges Tailwind classes with conflicts correctly', () => {
      const result = cn('px-2 py-1', 'px-4');

      expect(result).toBe('py-1 px-4');
    });

    it('handles empty or undefined values gracefully', () => {
      const result = cn('valid-class', undefined, null, '', 'another-class');

      expect(result).toBe('valid-class another-class');
    });
  });

  describe('when handling edge cases', () => {
    it('returns empty string when no arguments provided', () => {
      const result = cn();

      expect(result).toBe('');
    });

    it('handles arrays of class names', () => {
      const result = cn(['flex', 'gap-4'], 'items-center');

      expect(result).toBe('flex gap-4 items-center');
    });

    it('handles objects with boolean values', () => {
      const result = cn({
        'text-red-500': true,
        'font-bold': false,
        underline: true,
      });

      expect(result).toBe('text-red-500 underline');
    });
  });
});
