import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { adminRepo } from '../../db/repositories/admin-repo.js';
import { auditRepo } from '../../db/repositories/audit-repo.js';

// In-memory IP→failure-count throttle. Single replica → no Redis needed.
// Resets every WINDOW_MS via lazy timestamp eviction.
interface FailureRecord {
  count: number;
  firstAt: number;
}
const failures = new Map<string, FailureRecord>();
const WINDOW_MS = 15 * 60 * 1000; // 15 min
const MAX_ATTEMPTS = 5;

function isLockedOut(ip: string): boolean {
  const f = failures.get(ip);
  if (!f) return false;
  if (Date.now() - f.firstAt > WINDOW_MS) {
    failures.delete(ip);
    return false;
  }
  return f.count >= MAX_ATTEMPTS;
}

function recordFailure(ip: string): void {
  const now = Date.now();
  const existing = failures.get(ip);
  if (!existing || now - existing.firstAt > WINDOW_MS) {
    failures.set(ip, { count: 1, firstAt: now });
  } else {
    existing.count += 1;
  }
}

function clearFailures(ip: string): void {
  failures.delete(ip);
}

// Constant-time dummy compare so non-existent users don't reveal their
// status via response time. Hash of "this-user-does-not-exist".
const DUMMY_HASH = '$2b$12$NwR4qPcA9RtQzjk8O3sx9uZ8oWmYJgE6iRz1mP8fX2cNvN7kU2eDC';

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/admin/login', async (req, reply) => {
    const next = typeof req.query === 'object' && req.query !== null
      ? (req.query as Record<string, string>).next ?? '/admin'
      : '/admin';
    const csrf = await reply.generateCsrf();
    return reply.view('admin/login.njk', {
      csrf,
      next,
      error: null,
    });
  });

  app.post<{
    Body: { username?: string; password?: string; next?: string; _csrf?: string };
  }>('/admin/login', async (req, reply) => {
    const ip = req.ip;
    if (isLockedOut(ip)) {
      return reply.code(429).view('admin/login.njk', {
        csrf: await reply.generateCsrf(),
        next: req.body.next ?? '/admin',
        error: 'Quá nhiều lần thử. Vui lòng đợi 15 phút.',
      });
    }

    const username = (req.body.username ?? '').trim();
    const password = req.body.password ?? '';
    if (!username || !password) {
      recordFailure(ip);
      return reply.code(400).view('admin/login.njk', {
        csrf: await reply.generateCsrf(),
        next: req.body.next ?? '/admin',
        error: 'Vui lòng nhập đầy đủ.',
      });
    }

    const user = await adminRepo.findByUsername(username);
    const hashToCompare = user?.passwordHash ?? DUMMY_HASH;
    const ok = await bcrypt.compare(password, hashToCompare);
    if (!user || !ok) {
      recordFailure(ip);
      req.log.warn({ ip, username }, 'admin login failed');
      return reply.code(401).view('admin/login.njk', {
        csrf: await reply.generateCsrf(),
        next: req.body.next ?? '/admin',
        error: 'Sai tên đăng nhập hoặc mật khẩu.',
      });
    }

    clearFailures(ip);
    await adminRepo.touchLastLogin(user.id);
    await auditRepo.append({
      adminId: user.id,
      action: 'admin.login',
      ip,
      userAgent: req.headers['user-agent'] ?? null,
    });

    app.setSession(reply, {
      id: user.id,
      username: user.username,
      passwordVersion: user.passwordVersion,
    });

    const next = req.body.next && req.body.next.startsWith('/admin') ? req.body.next : '/admin';
    return reply.redirect(next, 302);
  });

  app.post(
    '/admin/logout',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      app.clearSession(reply);
      await auditRepo.append({
        adminId: req.admin?.id ?? null,
        action: 'admin.logout',
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
      });
      return reply.redirect('/admin/login', 302);
    },
  );
}
