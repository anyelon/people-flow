import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { randomUUID } from 'crypto';

/**
 * Request ID Plugin
 *
 * Adds unique request ID tracking for distributed tracing:
 * - Generates UUID for each request if not provided
 * - Accepts existing request ID from X-Request-ID header
 * - Adds request ID to response X-Request-ID header
 * - Makes request ID available on request.id for logging
 *
 * Benefits:
 * - Track requests across services and microservices
 * - Correlate logs from different systems
 * - Debug issues by tracing request flow
 * - Monitor request latency and errors
 *
 * @example
 * ```typescript
 * // In routes or handlers:
 * fastify.get('/api/users', async (request, reply) => {
 *   request.log.info({ requestId: request.id }, 'Fetching users');
 *   return { users: [] };
 * });
 * ```
 */
export async function registerRequestIdPlugin(
  fastify: FastifyInstance,
): Promise<void> {
  // Add onRequest hook to generate/extract request ID
  fastify.addHook(
    'onRequest',
    async (request: FastifyRequest, reply: FastifyReply) => {
      // Check if request ID provided in header (from upstream service)
      const incomingRequestId = request.headers['x-request-id'] as
        | string
        | undefined;

      // Use incoming ID or generate new UUID
      const requestId = incomingRequestId || randomUUID();

      // Store request ID on request object for easy access
      request.id = requestId;

      // Add request ID to response header for client/monitoring
      reply.header('X-Request-ID', requestId);
    },
  );

  // Add request ID to all log messages automatically
  fastify.addHook('onRequest', async (request: FastifyRequest) => {
    request.log = request.log.child({ requestId: request.id });
  });
}
