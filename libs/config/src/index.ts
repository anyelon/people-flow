/**
 * Application Configuration Library
 *
 * Single source of truth for all application configuration.
 * Uses enum-based configuration with hardcoded per-environment values.
 * Only secrets (MongoDB URI) are read from environment variables.
 *
 * @example
 * ```typescript
 * import { getConfig } from '@my-workspace/config';
 *
 * const config = getConfig();
 * console.log(config.urls.api);           // http://localhost:3002 (LOCAL)
 * console.log(config.firebase.projectId); // demo-test-project (LOCAL)
 * console.log(config.mongodb.uri);        // mongodb://localhost:27017/peopleflow-dev (LOCAL)
 * ```
 */

// Main configuration function
export { getConfig } from './lib/config.js';

// TypeScript types
export type {
  Config,
  Environment,
  MongoDBConfig,
  FirebaseConfig,
  FirebaseClientConfig,
  URLsConfig,
  PortsConfig,
} from './lib/types.js';
