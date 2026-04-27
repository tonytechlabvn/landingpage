import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { adminRepo } from '../../db/repositories/admin-repo.js';
import { auditRepo } from '../../db/repositories/audit-repo.js';

// Password rotation. Bumps `password_version` (Red Team #7) so every
// outstanding signed cookie becomes invalid; the user must log in
// again — including the current session, which we also clear here.
export async function registerAccountRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/admin/account',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const csrf = await reply.generateCsrf();
      return reply.view('admin/account.njk', { admin: req.admin, csrf, error: null, ok: false });
    },
  );

  app.post<{
    Body: { current?: string; next?: string; confirm?: string; _csrf?: string };
  }>(
    '/admin/account/password',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const current = req.body.current ?? '';
      const next = req.body.next ?? '';
      const confirm = req.body.confirm ?? '';
      const csrf = await reply.generateCsrf();

      if (next.length < 12) {
        return reply.code(400).view('admin/account.njk', {
          admin: req.admin, csrf, error: 'Mật khẩu mới tối thiểu 12 ký tự.', ok: false,
        });
      }
      if (next !== confirm) {
        return reply.code(400).view('admin/account.njk', {
          admin: req.admin, csrf, error: 'Xác nhận mật khẩu không khớp.', ok: false,
        });
      }
      const me = await adminRepo.findById(req.admin!.id);
      if (!me) {
        return reply.code(401).view('admin/account.njk', {
          admin: req.admin, csrf, error: 'Phiên không hợp lệ.', ok: false,
        });
      }
      const ok = await bcrypt.compare(current, me.passwordHash);
      if (!ok) {
        return reply.code(401).view('admin/account.njk', {
          admin: req.admin, csrf, error: 'Mật khẩu hiện tại không đúng.', ok: false,
        });
      }
      const hash = await bcrypt.hash(next, 12);
      await adminRepo.updatePassword(me.id, hash);
      await auditRepo.append({
        adminId: me.id,
        action: 'admin.password_changed',
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
      });
      app.clearSession(reply);
      return reply.redirect('/admin/login?password_changed=1', 302);
    },
  );
}
