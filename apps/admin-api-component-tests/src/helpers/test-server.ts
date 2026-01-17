/**
 * Test server helper for component tests
 * Provides utilities for creating and managing Fastify test instances
 */

import Fastify, { FastifyInstance, InjectOptions } from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
// eslint-disable-next-line @nx/enforce-module-boundaries
import {
  connectToMongoDB,
  disconnectFromMongoDB,
} from '../../../admin-api/src/infrastructure/database/mongodb-connection';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { errorHandler } from '../../../admin-api/src/infrastructure/http/middlewares/error-handler';

/**
 * Test server configuration
 */
export interface TestServerConfig {
  mongodbUri: string;
  mongodbDatabase: string;
  logLevel?: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  enableLogging?: boolean;
}

/**
 * Test server manager
 * Creates and manages Fastify instances for component tests
 */
export class TestServer {
  private fastify: FastifyInstance | null = null;
  private config: TestServerConfig;

  constructor(config: TestServerConfig) {
    this.config = {
      ...config,
      logLevel: config.logLevel || 'silent',
      enableLogging: config.enableLogging ?? false,
    };
  }

  /**
   * Initialize the Fastify instance (without starting to listen)
   * Call this before registering routes, then call listen() to start
   */
  async initialize(): Promise<void> {
    if (this.fastify) {
      throw new Error('Server already initialized');
    }

    this.fastify = Fastify({
      logger: this.config.enableLogging
        ? {
            level: this.config.logLevel,
          }
        : false,
    });

    // Security: Helmet for security headers
    await this.fastify.register(helmet, {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
    });

    // CORS configuration (permissive for testing)
    await this.fastify.register(cors, {
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });

    // Cookie support for session management (required for auth routes)
    await this.fastify.register(cookie, {
      secret: 'test-cookie-secret-for-component-tests',
      hook: 'onRequest',
      parseOptions: {},
    });

    // Connect to MongoDB
    await connectToMongoDB({
      uri: this.config.mongodbUri,
      database: this.config.mongodbDatabase,
    });

    // Error handler (must be registered before routes)
    this.fastify.setErrorHandler(errorHandler);

    // Health check endpoint
    this.fastify.get('/health', async () => {
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
      };
    });

    // Root endpoint
    this.fastify.get('/', async () => {
      return {
        name: 'Admin API Test Server',
        version: '1.0.0',
        environment: 'test',
      };
    });
  }

  /**
   * Start listening for requests
   * Call this after registering all routes
   */
  async listen(): Promise<void> {
    if (!this.fastify) {
      throw new Error('Server not initialized. Call initialize() first.');
    }

    // Start listening on random port (0 = random available port)
    await this.fastify.listen({ port: 0, host: '127.0.0.1' });
  }

  /**
   * Initialize and start the test server in one call
   * For backwards compatibility - prefer initialize() + listen() for more control
   */
  async start(): Promise<void> {
    await this.initialize();
    await this.listen();
  }

  /**
   * Stop the test server and close connections
   */
  async stop(): Promise<void> {
    if (this.fastify) {
      await this.fastify.close();
      this.fastify = null;
    }
    // Disconnect from MongoDB to ensure clean shutdown
    await disconnectFromMongoDB();
  }

  /**
   * Get the Fastify instance
   * Use this to register additional routes or plugins in tests
   */
  getInstance(): FastifyInstance {
    if (!this.fastify) {
      throw new Error('Server not started');
    }
    return this.fastify;
  }

  /**
   * Get the server URL
   */
  getUrl(): string {
    if (!this.fastify) {
      throw new Error('Server not started');
    }

    const address = this.fastify.server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Invalid server address');
    }

    return `http://127.0.0.1:${address.port}`;
  }

  /**
   * Make a GET request to the server
   * Convenience method for testing
   */
  async get(path: string, options?: { headers?: Record<string, string> }) {
    if (!this.fastify) {
      throw new Error('Server not started');
    }

    return this.fastify.inject({
      method: 'GET',
      url: path,
      headers: options?.headers,
    });
  }

  /**
   * Make a POST request to the server
   * Convenience method for testing
   */
  async post(
    path: string,
    options?: {
      body?: unknown;
      headers?: Record<string, string>;
    },
  ) {
    if (!this.fastify) {
      throw new Error('Server not started');
    }

    return this.fastify.inject({
      method: 'POST',
      url: path,
      payload: options?.body,
      headers: options?.headers,
    } as InjectOptions);
  }

  /**
   * Make a PUT request to the server
   * Convenience method for testing
   */
  async put(
    path: string,
    options?: {
      body?: unknown;
      headers?: Record<string, string>;
    },
  ) {
    if (!this.fastify) {
      throw new Error('Server not started');
    }

    return this.fastify.inject({
      method: 'PUT',
      url: path,
      payload: options?.body,
      headers: options?.headers,
    } as InjectOptions);
  }

  /**
   * Make a PATCH request to the server
   * Convenience method for testing
   */
  async patch(
    path: string,
    options?: {
      body?: unknown;
      headers?: Record<string, string>;
    },
  ) {
    if (!this.fastify) {
      throw new Error('Server not started');
    }

    return this.fastify.inject({
      method: 'PATCH',
      url: path,
      payload: options?.body,
      headers: options?.headers,
    } as InjectOptions);
  }

  /**
   * Make a DELETE request to the server
   * Convenience method for testing
   */
  async delete(path: string, options?: { headers?: Record<string, string> }) {
    if (!this.fastify) {
      throw new Error('Server not started');
    }

    return this.fastify.inject({
      method: 'DELETE',
      url: path,
      headers: options?.headers,
    });
  }
}

/**
 * Create and start a test server
 * Convenience function for single-line setup
 */
export async function createTestServer(
  config: TestServerConfig,
): Promise<TestServer> {
  const server = new TestServer(config);
  await server.start();
  return server;
}
