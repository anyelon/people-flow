import {
  apiRequest,
  get,
  post,
  put,
  patch,
  del,
  ApiError,
} from './base-client';

// Mock fetch globally
global.fetch = jest.fn();

describe('base-client', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('apiRequest', () => {
    it('should make GET request with correct configuration', async () => {
      const mockResponse = { data: 'test' };
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => mockResponse,
      });

      const result = await apiRequest('/api/test');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3002/api/test',
        expect.objectContaining({
          method: 'GET',
          credentials: 'include',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        }),
      );
      expect(result).toEqual(mockResponse);
    });

    it('should make POST request with body', async () => {
      const mockResponse = { id: '123' };
      const requestBody = { name: 'test' };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => mockResponse,
      });

      const result = await apiRequest('/api/test', {
        method: 'POST',
        body: requestBody,
      });

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3002/api/test',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(requestBody),
        }),
      );
      expect(result).toEqual(mockResponse);
    });

    it('should throw ApiError for API error responses', async () => {
      const errorResponse = {
        error: {
          message: 'Not found',
          code: 'NOT_FOUND',
          statusCode: 404,
        },
        timestamp: '2026-01-17T00:00:00Z',
        path: '/api/test',
        requestId: 'req-123',
      };

      const mockResponse = {
        ok: false,
        status: 404,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => errorResponse,
      };

      (global.fetch as jest.Mock)
        .mockResolvedValueOnce(mockResponse)
        .mockResolvedValueOnce(mockResponse);

      await expect(apiRequest('/api/test')).rejects.toThrow(ApiError);
      await expect(apiRequest('/api/test')).rejects.toMatchObject({
        message: 'Not found',
        statusCode: 404,
        code: 'NOT_FOUND',
      });
    });

    it('should throw ApiError for non-JSON error responses', async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        headers: new Headers({ 'content-type': 'text/html' }),
      };

      (global.fetch as jest.Mock)
        .mockResolvedValueOnce(mockResponse)
        .mockResolvedValueOnce(mockResponse);

      await expect(apiRequest('/api/test')).rejects.toThrow(ApiError);
      await expect(apiRequest('/api/test')).rejects.toMatchObject({
        statusCode: 500,
      });
    });

    it('should include custom headers', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({}),
      });

      await apiRequest('/api/test', {
        headers: { 'X-Custom-Header': 'custom-value' },
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'X-Custom-Header': 'custom-value',
          }),
        }),
      );
    });
  });

  describe('helper functions', () => {
    it('get should make GET request', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ data: 'test' }),
      });

      await get('/api/test');

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('post should make POST request', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({}),
      });

      await post('/api/test', { data: 'test' });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: 'POST' }),
      );
    });

    it('put should make PUT request', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({}),
      });

      await put('/api/test', { data: 'test' });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: 'PUT' }),
      );
    });

    it('patch should make PATCH request', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({}),
      });

      await patch('/api/test', { data: 'test' });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: 'PATCH' }),
      );
    });

    it('del should make DELETE request', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({}),
      });

      await del('/api/test');

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: 'DELETE' }),
      );
    });
  });

  describe('ApiError', () => {
    it('should create error from response', () => {
      const response = {
        error: {
          message: 'Test error',
          code: 'TEST_ERROR',
          statusCode: 400,
        },
        timestamp: '2026-01-17T00:00:00Z',
        path: '/api/test',
        requestId: 'req-123',
      };

      const error = ApiError.fromResponse(response);

      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('TEST_ERROR');
      expect(error.timestamp).toBe('2026-01-17T00:00:00Z');
      expect(error.requestId).toBe('req-123');
    });
  });
});
