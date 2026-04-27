import type { FastifyInstance } from 'fastify';

const startedAt = Date.now();

// Cloudflare Tunnel health endpoint convention is /api/health (matches deploy.sh).
// /healthz is exposed too for the Docker HEALTHCHECK.
export async function registerHealthRoutes(app: FastifyInstance): Promise<void> {
  const handler = async () => ({
    status: 'ok',
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    pid: process.pid,
  });
  app.get('/api/health', handler);
  app.get('/healthz', handler);
}
