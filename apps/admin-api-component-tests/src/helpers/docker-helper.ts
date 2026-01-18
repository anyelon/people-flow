/**
 * Docker helper for managing testcontainers
 * Provides utilities for starting/stopping Docker containers in tests
 */

/**
 * Wait for a condition to be true with timeout
 * Useful for waiting for containers to be ready
 */
export async function waitFor(
  condition: () => Promise<boolean>,
  timeoutMs = 30000,
  intervalMs = 100
): Promise<void> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    if (await condition()) {
      return;
    }
    await sleep(intervalMs);
  }

  throw new Error(`Timeout waiting for condition after ${timeoutMs}ms`);
}

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Get Docker environment variables for testing
 * Returns environment-specific or default Docker host
 */
export function getDockerHost(): string {
  return process.env.DOCKER_HOST || 'localhost';
}

/**
 * Generate a unique test database name
 * Useful for parallel test execution
 */
export function generateTestDatabaseName(prefix = 'test'): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${timestamp}_${random}`;
}

/**
 * Retry a function with exponential backoff
 * Useful for handling transient Docker/network issues
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  initialDelayMs = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxRetries - 1) {
        const delay = initialDelayMs * Math.pow(2, attempt);
        await sleep(delay);
      }
    }
  }

  throw lastError || new Error('Retry failed with no error');
}
