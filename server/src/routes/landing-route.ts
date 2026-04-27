import type { FastifyInstance } from 'fastify';
import { getContentSnapshot } from '../services/content-service.js';
import { config } from '../config.js';

// Public homepage. Stats placeholders in the markup are populated
// by /static/js/landing.js via /api/stats — no server-rendered stat
// values (Red Team #10 option A: cache stays content-only).
export async function registerLandingRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (_req, reply) => {
    const snapshot = await getContentSnapshot();
    return reply.view('landing-page.njk', {
      content: snapshot.content,
      env: { TURNSTILE_SITE_KEY: config.TURNSTILE_SITE_KEY ?? '' },
    });
  });
}
