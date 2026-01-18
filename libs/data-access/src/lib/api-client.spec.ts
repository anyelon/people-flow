import { get, post, ApiClientError } from './api-client.js';

// Mock fetch globally
global.fetch = jest.fn();

describe('data-access/api-client', () => {
  // Get the actual API_BASE_URL that will be used by the code under test
  const getExpectedUrl = (path: string): string => {
    const baseUrl = process.env['NEXT_PUBLIC_API_URL'] || '/api';
    return `${baseUrl}${path}`;
  };

  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('when making GET requests', () => {
    it('fetches data successfully', async () => {
      const mockData = {
        message: 'Success',
        timestamp: '2025-01-14T00:00:00Z',
      };
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
      });

      const result = await get('/hello');

      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        getExpectedUrl('/hello'),
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        }),
      );
    });

    it('throws ApiClientError on failed request', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({
          error: 'Not Found',
          message: 'Resource not found',
        }),
      });

      await expect(get('/invalid')).rejects.toThrow(ApiClientError);
    });
  });

  describe('when making POST requests', () => {
    it('sends data successfully', async () => {
      const mockData = { id: '1', name: 'Test' };
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
      });

      const result = await post('/users', { name: 'Test' });

      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        getExpectedUrl('/users'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ name: 'Test' }),
        }),
      );
    });
  });

  describe('when handling errors', () => {
    it('includes status code in error', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({
          error: 'Internal Server Error',
          message: 'Something went wrong',
        }),
      });

      try {
        await get('/error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiClientError);
        expect((error as ApiClientError).statusCode).toBe(500);
      }
    });
  });
});
