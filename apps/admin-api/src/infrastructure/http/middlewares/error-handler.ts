import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

/**
 * Custom error types for application-specific errors
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

/**
 * Error response structure
 */
export interface ErrorResponse {
  error: {
    message: string;
    code: string;
    statusCode: number;
    details?: unknown;
  };
  timestamp: string;
  path: string;
  requestId?: string;
}

/**
 * Error code constants
 */
export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
} as const;

export type ErrorCodeType = (typeof ErrorCode)[keyof typeof ErrorCode];

/**
 * Helper to send consistent error responses from route handlers
 */
export function sendErrorResponse(
  reply: FastifyReply,
  request: FastifyRequest,
  statusCode: number,
  code: ErrorCodeType,
  message: string,
): FastifyReply {
  return reply.code(statusCode).send({
    error: {
      message,
      code,
      statusCode,
    },
    timestamp: new Date().toISOString(),
    path: request.url,
    requestId: request.id,
  });
}

/**
 * Global error handler for Fastify
 * Handles all errors and returns consistent error responses
 * Never exposes stack traces in production
 */
export async function errorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const timestamp = new Date().toISOString();
  const path = request.url;
  const requestId = request.id;

  // Log error details (including stack trace for debugging)
  request.log.error(
    {
      error: {
        message: error.message,
        name: error.name,
        stack: error.stack,
      },
      requestId,
      path,
      method: request.method,
    },
    'Error occurred',
  );

  // Determine status code and error response
  let statusCode = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected error occurred';
  let details: unknown = undefined;

  // Handle Fastify built-in errors
  if ('statusCode' in error && error.statusCode) {
    statusCode = error.statusCode;
  }

  if ('code' in error && error.code) {
    code = error.code as string;
  }

  // Handle custom application errors
  if (error instanceof ValidationError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = error.message;
    details = error.fields;
  } else if (error instanceof UnauthorizedError) {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = error.message;
  } else if (error instanceof ForbiddenError) {
    statusCode = 403;
    code = 'FORBIDDEN';
    message = error.message;
  } else if (error instanceof NotFoundError) {
    statusCode = 404;
    code = 'NOT_FOUND';
    message = error.message;
  } else if (error instanceof ConflictError) {
    statusCode = 409;
    code = 'CONFLICT';
    message = error.message;
  }

  // In production, don't expose internal error messages
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'An unexpected error occurred';
  } else if (statusCode === 500) {
    message = error.message;
  } else {
    message = error.message || message;
  }

  // Build error response
  const errorResponse: ErrorResponse = {
    error: {
      message,
      code,
      statusCode,
      ...(details ? { details } : {}),
    },
    timestamp,
    path,
    requestId,
  };

  // Send error response
  await reply.status(statusCode).send(errorResponse);
}
