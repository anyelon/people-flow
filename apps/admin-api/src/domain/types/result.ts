/**
 * Result type for functions that can fail
 * Discriminated union for type-safe error handling
 */
export type Result<TData, TError = Error> =
  | { success: true; data: TData }
  | { success: false; error: TError };

/**
 * Creates a success result
 */
export function success<TData>(data: TData): Result<TData, never> {
  return { success: true, data };
}

/**
 * Creates a failure result
 */
export function failure<TError = Error>(error: TError): Result<never, TError> {
  return { success: false, error };
}
