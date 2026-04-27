import type { FastifyInstance } from 'fastify';
import { leadsRepo } from '../../db/repositories/leads-repo.js';
import { reposRepo } from '../../db/repositories/repos-repo.js';
import { contentRepo } from '../../db/repositories/content-repo.js';

// Tiny KPI dashboard: today's leads, total leads, last sync, last content edit.
export async function registerDashboardRoute(app: FastifyInstance): Promise<void> {
  app.get(
    '/admin',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const [todayLeads, totalLeads, lastSync, contentVersion] = await Promise.all([
        leadsRepo.countSince(startOfDay),
        leadsRepo.count(),
        reposRepo.lastSyncedAtMax(),
        contentRepo.getVersion(),
      ]);
      return reply.view('admin/dashboard.njk', {
        admin: req.admin,
        kpi: {
          todayLeads,
          totalLeads,
          lastSync: lastSync?.toISOString() ?? null,
          contentVersion: contentVersion
            ? new Date(contentVersion).toISOString()
            : null,
        },
      });
    },
  );
}
