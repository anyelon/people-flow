import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { getConfig } from '@my-workspace/config';
import { connectToMongoDB } from './infrastructure/database/mongodb-connection';
import { seedRBACRoles } from './infrastructure/database/seed-rbac';
import { errorHandler } from './infrastructure/http/middlewares/error-handler';
import { configureOpenAPI } from './infrastructure/http/openapi/openapi-spec';
import { configureScalarUI } from './infrastructure/http/openapi/scalar-config';
import { registerAuthRoutes } from './infrastructure/http/routes/auth.routes';
import { registerUsersRoutes } from './infrastructure/http/routes/users.routes';
import { registerRBACRoutes } from './infrastructure/http/routes/rbac.routes';
import { initializeFirebaseAdmin } from './infrastructure/firebase/firebase-admin';
import { registerRequestIdPlugin } from './infrastructure/http/plugins/request-id.plugin';

// Get centralized configuration
const config = getConfig();
const PORT = process.env.PORT
  ? parseInt(process.env.PORT, 10)
  : config.ports.api;
const HOST = process.env.HOST || '0.0.0.0';

/**
 * Main application entry point
 * Configures Fastify server with plugins and starts listening
 */
async function main(): Promise<void> {
  const fastify = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
    },
    requestIdHeader: 'x-request-id', // Accept request ID from header
    requestIdLogLabel: 'requestId', // Label for request ID in logs
  });

  try {
    // Security: Helmet for security headers
    await fastify.register(helmet, {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
    });

    // CORS configuration
    await fastify.register(cors, {
      origin:
        config.env === 'prd'
          ? process.env.ALLOWED_ORIGINS?.split(',') || []
          : true, // Allow all origins in development
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      // Allow common headers plus any browser-sent headers
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Cookie',
        'X-Requested-With',
        'Accept',
        'Origin',
      ],
      // Expose headers that client can read
      exposedHeaders: ['Set-Cookie', 'X-Request-ID'],
    });

    // Cookie support for session management
    await fastify.register(cookie, {
      secret:
        process.env.COOKIE_SECRET ||
        'development-cookie-secret-change-in-production',
      hook: 'onRequest',
      parseOptions: {},
    });

    // Request ID tracking for distributed tracing
    await registerRequestIdPlugin(fastify);

    // Rate limiting - disabled in development for testing
    await fastify.register(rateLimit, {
      max: config.env === 'prd' ? 100 : 10000, // Higher limit in development
      timeWindow: '15 minutes',
      cache: 10000,
      allowList: process.env.RATE_LIMIT_ALLOWLIST?.split(',') || [],
      redis: process.env.REDIS_URL ? { url: process.env.REDIS_URL } : undefined,
    });

    // Connect to MongoDB
    fastify.log.info('Connecting to MongoDB...');
    fastify.log.info(
      `MongoDB URI: ${config.mongodb.uri}, Database: ${config.mongodb.database}`,
    );
    await connectToMongoDB(config.mongodb);
    fastify.log.info('MongoDB connected successfully');

    // Seed RBAC roles if database is empty
    fastify.log.info('Checking RBAC roles...');
    try {
      await seedRBACRoles(config.mongodb.uri, config.mongodb.database);
      fastify.log.info('RBAC roles initialized successfully');
    } catch (error) {
      fastify.log.error(
        `Failed to seed RBAC roles: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }

    // Initialize Firebase Admin SDK
    fastify.log.info('Initializing Firebase Admin SDK...');
    fastify.log.info(
      `Firebase Project: ${config.firebase.projectId}, Using Emulator: ${config.firebase.useEmulator}`,
    );
    initializeFirebaseAdmin({
      projectId: config.firebase.projectId,
      useEmulator: config.firebase.useEmulator,
      emulatorAuthHost: config.firebase.useEmulator
        ? `localhost:${config.ports.firebaseAuthEmulator}`
        : undefined,
      emulatorFirestoreHost: config.firebase.useEmulator
        ? `localhost:${config.ports.firestoreEmulator}`
        : undefined,
    });
    fastify.log.info('Firebase Admin SDK initialized successfully');

    // OpenAPI specification
    await configureOpenAPI(fastify);

    // Scalar API documentation UI
    await configureScalarUI(fastify);

    // Error handler (must be registered before routes)
    fastify.setErrorHandler(errorHandler);

    // Register routes
    await registerAuthRoutes(fastify);
    await registerUsersRoutes(fastify);
    await registerRBACRoutes(fastify);

    // Health check endpoint
    fastify.get('/health', async () => {
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      };
    });

    // Root endpoint
    fastify.get('/', async () => {
      return {
        name: 'Admin API',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
      };
    });

    // Start server
    await fastify.listen({ port: PORT, host: HOST });
    fastify.log.info(`Server listening on http://${HOST}:${PORT}`);

    // Display user-friendly startup message
    console.log('\n   \x1b[38;2;173;127;168m▲ Admin API (Fastify)\x1b[0m');
    console.log(`   - Local:         http://localhost:${PORT}`);
    console.log(`   - Network:       http://${HOST}:${PORT}`);
    console.log(`   - API Docs:      http://localhost:${PORT}/docs`);
    console.log(`   - Health Check:  http://localhost:${PORT}/health`);
    console.log('\n   \x1b[32m✓ Ready\x1b[0m');
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }

  // Graceful shutdown
  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  for (const signal of signals) {
    process.on(signal, async () => {
      fastify.log.info(`Received ${signal}, closing server gracefully...`);
      await fastify.close();
      process.exit(0);
    });
  }
}

// Start the application
main();
