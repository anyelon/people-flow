/**
 * Common types shared across the application
 */

export type ApiResponse<T> = {
  data: T;
  message: string;
  timestamp: string;
};

export type ApiError = {
  error: string;
  message: string;
  timestamp: string;
  statusCode: number;
};

export type User = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type PaginationParams = {
  page: number;
  limit: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};
