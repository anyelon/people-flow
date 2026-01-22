/**
 * Application Configuration - Single Source of Truth
 *
 * Provides enum-based configuration with hardcoded per-environment values.
 * Only secrets (MongoDB URI) are read from environment variables.
 * Environment detection uses APP_ENV environment variable.
 */

import { Config, Environment } from './types.js';
import { localConfig } from './environments/local.js';
import { ciConfig } from './environments/ci.js';
import { devConfig } from './environments/dev.js';
import { prdConfig } from './environments/prd.js';

/**
 * Environment-specific configurations
 *
 * Maps each environment to its complete configuration.
 * All non-secret values are hardcoded here.
 */
const ENV_CONFIG: Record<Environment, Config> = {
  [Environment.LOCAL]: localConfig,
  [Environment.CI]: ciConfig,
  [Environment.DEV]: devConfig,
  [Environment.PRD]: prdConfig,
};

/**
 * Get current environment from APP_ENV environment variable
 *
 * SERVER-SIDE ONLY: Reads APP_ENV from process.env.
 * Client-side code should use lazy initialization to avoid module-level execution issues.
 *
 * @returns Current environment
 * @throws Error if APP_ENV is not set or value is invalid
 */
function getEnv(): Environment {
  const appEnv = process.env.APP_ENV;

  if (!appEnv) {
    throw new Error(
      'APP_ENV environment variable is not set. Must be one of: local, ci, dev, prd',
    );
  }

  const normalizedEnv = appEnv.toLowerCase().trim();

  // Validate environment value
  const validEnvironments = Object.values(Environment);
  if (!validEnvironments.includes(normalizedEnv as Environment)) {
    throw new Error(
      `Invalid APP_ENV value: "${appEnv}". Must be one of: ${validEnvironments.join(', ')}`,
    );
  }

  return normalizedEnv as Environment;
}

/**
 * Get application configuration for current environment
 *
 * This is the single source of truth for all application configuration.
 * Returns an immutable configuration object.
 *
 * @returns Frozen configuration object for current environment
 * @throws Error if APP_ENV is not set or invalid
 *
 * @example
 * ```typescript
 * import { getConfig } from '@my-workspace/config';
 *
 * const config = getConfig();
 * console.log(config.urls.api); // http://localhost:3002 (in LOCAL)
 * console.log(config.firebase.projectId); // demo-test-project (in LOCAL)
 * ```
 */
export function getConfig(): Readonly<Config> {
  const env = getEnv();
  const config = ENV_CONFIG[env];

  // Freeze the configuration to prevent mutations
  return Object.freeze(config) as Readonly<Config>;
}
