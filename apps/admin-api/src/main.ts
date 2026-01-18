import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { connectToMongoDB } from './infrastructure/database/mongodb-connection';
import { errorHandler } from './infrastructure/http/middlewares/error-handler';
import { configureOpenAPI } from './infrastructure/http/openapi/openapi-spec';
import { configureScalarUI } from './infrastructure/http/openapi/scalar-config';
import { registerAuthRoutes } from './infrastructure/http/routes/auth.routes';
import { registerUsersRoutes } from './infrastructure/http/routes/users.routes';
import { registerRBACRoutes } from './infrastructure/http/routes/rbac.routes';
import { initializeFirebaseAdmin } from './infrastructure/firebase/firebase-admin';
import { registerRequestIdPlugin } from './infrastructure/http/plugins/request-id.plugin';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3002;
const HOST = process.env.HOST || '0.0.0.0';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const MONGODB_DATABASE = process.env.MONGODB_DATABASE || 'peopleflow';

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
        process.env.NODE_ENV === 'production'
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
    const isDevelopment = process.env.NODE_ENV !== 'production';
    await fastify.register(rateLimit, {
      max: isDevelopment ? 10000 : 100, // Higher limit in development
      timeWindow: '15 minutes',
      cache: 10000,
      allowList: process.env.RATE_LIMIT_ALLOWLIST?.split(',') || [],
      redis: process.env.REDIS_URL ? { url: process.env.REDIS_URL } : undefined,
    });

    // Connect to MongoDB
    fastify.log.info('Connecting to MongoDB...');
    await connectToMongoDB({
      uri: MONGODB_URI,
      database: MONGODB_DATABASE,
    });
    fastify.log.info('MongoDB connected successfully');

    // Initialize Firebase Admin SDK
    fastify.log.info('Initializing Firebase Admin SDK...');
    initializeFirebaseAdmin({
      projectId: process.env.FIREBASE_PROJECT_ID || 'demo-project',
      clientEmail:
        process.env.FIREBASE_CLIENT_EMAIL ||
        'firebase-adminsdk@demo-project.iam.gserviceaccount.com',
      privateKey: process.env.FIREBASE_PRIVATE_KEY || 'fake-key-for-emulator',
      emulatorHost: process.env.FIREBASE_AUTH_EMULATOR_HOST,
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
