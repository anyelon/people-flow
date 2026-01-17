import type { ApiResponse, User } from './types.js';

describe('shared/types', () => {
  describe('when using ApiResponse type', () => {
    it('accepts valid response structure', () => {
      const response: ApiResponse<User> = {
        data: {
          id: '1',
          email: 'test@example.com',
          name: 'Test User',
          createdAt: '2025-01-14T00:00:00Z',
          updatedAt: '2025-01-14T00:00:00Z',
        },
        message: 'Success',
        timestamp: '2025-01-14T00:00:00Z',
      };

      expect(response.data.id).toBe('1');
      expect(response.message).toBe('Success');
    });
  });
});
