import { FastifyInstance } from 'fastify';
import apiReference from '@scalar/fastify-api-reference';

/**
 * Configures Scalar API documentation UI
 * Provides interactive API documentation with try-it-out functionality
 *
 * Access at: http://localhost:3002/docs
 */
export async function configureScalarUI(
  fastify: FastifyInstance,
): Promise<void> {
  await fastify.register(
    apiReference as unknown as (
      instance: FastifyInstance,
      opts: Record<string, unknown>,
    ) => void,
    {
      routePrefix: '/docs',
      configuration: {
        theme: 'default',
        layout: 'modern',
        spec: {
          url: '/docs/json',
        },
        authentication: {
          preferredSecurityScheme: 'sessionCookie',
          sessionCookie: {
            token: '',
          },
        },
        defaultHttpClient: {
          targetKey: 'javascript',
          clientKey: 'fetch',
        },
        servers: [
          {
            url: 'http://localhost:3002',
            description: 'Development',
          },
        ],
        hiddenClients: [],
        customCss: `
        .scalar-app {
          --scalar-font: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }
      `,
      },
    },
  );

  // Serve OpenAPI spec as JSON
  fastify.get('/docs/json', async () => {
    return fastify.swagger();
  });
}
