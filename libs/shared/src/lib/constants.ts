/**
 * Application-wide constants
 */

export const API_BASE_URL = process.env['NEXT_PUBLIC_API_URL'] || '/api';

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ROUTES = {
  HOME: '/',
  API: {
    HELLO: '/api/hello',
    USERS: '/api/users',
  },
} as const;
