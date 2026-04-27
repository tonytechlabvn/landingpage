import type { FastifyInstance } from 'fastify';
import { statsRepo } from '../../db/repositories/stats-repo.js';
import { auditRepo } from '../../db/repositories/audit-repo.js';

export async function registerStatsAdminRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/admin/stats',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const items = await statsRepo.list();
      const csrf = await reply.generateCsrf();
      return reply.view('admin/stats.njk', { admin: req.admin, items, csrf });
    },
  );

  app.post<{
    Body: { key?: string; value?: string; _csrf?: string };
  }>(
    '/admin/stats',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const key = (req.body.key ?? '').trim();
      const value = Number(req.body.value);
      if (!key || !Number.isFinite(value)) {
        return reply.code(400).send({ ok: false, error: 'invalid' });
      }
      await statsRepo.upsertByKey(key, Math.trunc(value), true);
      await auditRepo.append({
        adminId: req.admin!.id,
        action: 'stat.add',
        target: key,
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
        meta: { value },
      });
      return reply.redirect('/admin/stats', 302);
    },
  );

  app.patch<{
    Params: { key: string };
    Body: { value?: string; _csrf?: string };
  }>(
    '/admin/stats/:key',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const value = Number(req.body.value);
      if (!Number.isFinite(value)) {
        return reply.code(400).send({ ok: false, error: 'invalid_number' });
      }
      await statsRepo.upsertByKey(req.params.key, Math.trunc(value), true);
      await auditRepo.append({
        adminId: req.admin!.id,
        action: 'stat.update',
        target: req.params.key,
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
        meta: { value },
      });
      return reply.send({ ok: true, key: req.params.key, value: Math.trunc(value) });
    },
  );
}
