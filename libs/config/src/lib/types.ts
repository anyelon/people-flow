/**
 * Configuration Types
 *
 * TypeScript interfaces for application configuration.
 * Provides type safety for environment-specific configurations.
 */

/**
 * Application environment
 */
export enum Environment {
  /** Local development on developer's laptop */
  LOCAL = 'local',
  /** Continuous integration (GitHub Actions) */
  CI = 'ci',
  /** Cloud development environment */
  DEV = 'dev',
  /** Production environment */
  PRD = 'prd',
}

/**
 * MongoDB configuration
 */
export interface MongoDBConfig {
  /** MongoDB connection URI (base URI with or without database name) */
  uri: string;
  /** Database name */
  database: string;
}

/**
 * Firebase Client SDK configuration (frontend)
 */
export interface FirebaseClientConfig {
  /** Firebase API key (not a secret per Firebase docs) */
  apiKey: string;
  /** Firebase Auth domain */
  authDomain: string;
  /** Firebase project ID */
  projectId: string;
  /** Firebase storage bucket */
  storageBucket: string;
  /** Firebase messaging sender ID */
  messagingSenderId: string;
  /** Firebase app ID */
  appId: string;
}

/**
 * Firebase configuration
 */
export interface FirebaseConfig {
  /** Firebase project ID */
  projectId: string;
  /** Whether to use Firebase Emulator (LOCAL/CI only) */
  useEmulator: boolean;
  /** Firebase Client SDK configuration */
  client: FirebaseClientConfig;
}

/**
 * Application URLs
 */
export interface URLsConfig {
  /** Web app URL (marketing site) */
  web: string;
  /** Admin app URL (user-facing application) */
  admin: string;
  /** Admin API URL (backend services) */
  api: string;
}

/**
 * Port numbers
 */
export interface PortsConfig {
  /** Web app port */
  web: number;
  /** Admin app port */
  admin: number;
  /** Admin API port */
  api: number;
  /** Firebase Auth Emulator port */
  firebaseAuthEmulator: number;
  /** Firestore Emulator port */
  firestoreEmulator: number;
  /** MongoDB port */
  mongodb: number;
}

/**
 * Complete application configuration
 */
export interface Config {
  /** Current environment */
  env: Environment;
  /** MongoDB configuration */
  mongodb: MongoDBConfig;
  /** Firebase configuration */
  firebase: FirebaseConfig;
  /** Application URLs */
  urls: URLsConfig;
  /** Port numbers */
  ports: PortsConfig;
}
