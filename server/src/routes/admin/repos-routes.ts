import type { FastifyInstance } from 'fastify';
import { reposRepo } from '../../db/repositories/repos-repo.js';
import { auditRepo } from '../../db/repositories/audit-repo.js';
import { fetchRepo } from '../../lib/github-client.js';

export async function registerReposAdminRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/admin/repos',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const items = await reposRepo.list();
      const csrf = await reply.generateCsrf();
      return reply.view('admin/repos.njk', { admin: req.admin, items, csrf });
    },
  );

  app.post<{
    Body: {
      owner?: string;
      name?: string;
      category?: string;
      difficulty?: string;
      display_order?: string;
      _csrf?: string;
    };
  }>(
    '/admin/repos',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const owner = (req.body.owner ?? '').trim();
      const name = (req.body.name ?? '').trim();
      const category = (req.body.category ?? '').trim();
      const difficulty = (req.body.difficulty ?? 'medium').trim();
      const displayOrder = Number(req.body.display_order ?? 0);
      if (!owner || !name || !category) {
        return reply.code(400).send({ ok: false, error: 'missing_fields' });
      }
      const existing = await reposRepo.findByOwnerName(owner, name);
      if (existing) {
        return reply.code(409).send({ ok: false, error: 'duplicate' });
      }
      const created = await reposRepo.insert({
        owner,
        name,
        category,
        difficulty,
        displayOrder: Number.isFinite(displayOrder) ? Math.trunc(displayOrder) : 0,
      });
      await auditRepo.append({
        adminId: req.admin!.id,
        action: 'repo.add',
        target: `${owner}/${name}`,
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
      });
      // Best-effort immediate sync; failures are logged but don't block.
      void syncOne(created.id, owner, name).catch((err) =>
        req.log.warn({ err: err.message }, 'one-shot sync failed'),
      );
      return reply.redirect('/admin/repos', 302);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/admin/repos/:id',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      await reposRepo.deleteById(req.params.id);
      await auditRepo.append({
        adminId: req.admin!.id,
        action: 'repo.delete',
        target: req.params.id,
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
      });
      reply.header('HX-Trigger', 'repoDeleted');
      return reply.send({ ok: true });
    },
  );

  app.post<{ Params: { id: string } }>(
    '/admin/repos/:id/resync',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const repo = await reposRepo.findById(req.params.id);
      if (!repo) return reply.code(404).send({ ok: false, error: 'not_found' });
      const result = await syncOne(repo.id, repo.owner, repo.name, repo.etag);
      await auditRepo.append({
        adminId: req.admin!.id,
        action: 'repo.resync',
        target: `${repo.owner}/${repo.name}`,
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
        meta: { result: result.kind },
      });
      return reply.send({ ok: true, result: result.kind });
    },
  );

  app.patch<{
    Params: { id: string };
    Body: { display_order?: string; _csrf?: string };
  }>(
    '/admin/repos/:id',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const order = Number(req.body.display_order);
      if (!Number.isFinite(order)) {
        return reply.code(400).send({ ok: false, error: 'invalid' });
      }
      await reposRepo.setDisplayOrder(req.params.id, Math.trunc(order));
      return reply.send({ ok: true });
    },
  );
}

async function syncOne(id: string, owner: string, name: string, etag?: string | null) {
  const result = await fetchRepo(owner, name, etag ?? undefined);
  if (result.kind === 'updated') {
    await reposRepo.updateMetadata(id, {
      description: result.data.description,
      stars: result.data.stars,
      license: result.data.license,
      topics: result.data.topics,
      lastPushedAt: result.data.lastPushedAt,
      etag: result.etag ?? null,
    });
  } else if (result.kind === 'archived') {
    await reposRepo.updateMetadata(id, { archived: true });
  } else if (result.kind === 'not_modified') {
    await reposRepo.touchSyncedAt(id);
  }
  return result;
}
