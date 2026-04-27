import type { FastifyInstance } from 'fastify';
import { leadsRepo } from '../../db/repositories/leads-repo.js';
import { auditRepo } from '../../db/repositories/audit-repo.js';
import { streamLeadsCsv } from '../../services/leads-csv-stream.js';

const PAGE_SIZE = 50;

// In-memory rate-limit for /admin/leads.csv: 3 exports / day / admin id
// (Red Team #15: bound exfiltration on credential compromise).
const csvExports = new Map<string, { count: number; firstAt: number }>();
const CSV_WINDOW_MS = 24 * 60 * 60 * 1000;
const CSV_MAX = 3;
function csvAllowed(adminId: string): boolean {
  const now = Date.now();
  const r = csvExports.get(adminId);
  if (!r || now - r.firstAt > CSV_WINDOW_MS) {
    csvExports.set(adminId, { count: 1, firstAt: now });
    return true;
  }
  if (r.count >= CSV_MAX) return false;
  r.count++;
  return true;
}

export async function registerLeadsAdminRoutes(app: FastifyInstance): Promise<void> {
  app.get<{
    Querystring: { page?: string; q?: string };
  }>(
    '/admin/leads',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const page = Math.max(1, Number(req.query.page ?? 1));
      const search = (req.query.q ?? '').trim();
      const offset = (page - 1) * PAGE_SIZE;
      const [items, total] = await Promise.all([
        leadsRepo.paginate({ offset, limit: PAGE_SIZE, search: search || undefined }),
        leadsRepo.count(search || undefined),
      ]);
      const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      const csrf = await reply.generateCsrf();
      return reply.view('admin/leads.njk', {
        admin: req.admin,
        items,
        total,
        page,
        totalPages,
        search,
        csrf,
      });
    },
  );

  app.get(
    '/admin/leads.csv',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      if (!csvAllowed(req.admin!.id)) {
        return reply.code(429).send({ ok: false, error: 'export_limit_per_day' });
      }
      await auditRepo.append({
        adminId: req.admin!.id,
        action: 'leads.csv_export',
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
      });
      reply.header('Content-Type', 'text/csv; charset=utf-8');
      reply.header(
        'Content-Disposition',
        `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      );
      return reply.send(streamLeadsCsv());
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/admin/leads/:id',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      await leadsRepo.deleteById(req.params.id);
      await auditRepo.append({
        adminId: req.admin!.id,
        action: 'lead.delete',
        target: req.params.id,
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
      });
      // HTMX: returning empty body + 200 with HX-Trigger="leadDeleted"
      // lets the client remove the row.
      reply.header('HX-Trigger', 'leadDeleted');
      return reply.send({ ok: true });
    },
  );
}
