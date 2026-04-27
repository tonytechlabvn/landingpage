import type { FastifyInstance } from 'fastify';
import { statsRepo } from '../db/repositories/stats-repo.js';
import { contentRepo } from '../db/repositories/content-repo.js';
import { contentDefaults } from '../services/content-defaults.js';

// GET /api/stats — small JSON map of live counters + derived values.
// No in-process cache (Red Team #14-stats): Cache-Control: max-age=30
// hands fan-out to Cloudflare/edge.
export async function registerStatsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/stats', async (_req, reply) => {
    let dbStats: Record<string, number> = {};
    let startDate: string = contentDefaults['pricing.start_date'];

    try {
      dbStats = await statsRepo.getAllAsMap();
      const startBlock = await contentRepo.getByKey('pricing.start_date');
      if (startBlock && typeof startBlock.value === 'string') {
        startDate = startBlock.value;
      }
    } catch (err) {
      _req.log.warn({ err: (err as Error).message }, 'stats DB error — defaults only');
    }

    const startMs = Date.parse(startDate);
    const daysToStart = Number.isFinite(startMs)
      ? Math.max(0, Math.ceil((startMs - Date.now()) / 86_400_000))
      : null;

    reply.header('Cache-Control', 'public, max-age=30');
    return reply.send({
      ...dbStats,
      days_to_start: daysToStart,
      start_date: startDate,
    });
  });
}
