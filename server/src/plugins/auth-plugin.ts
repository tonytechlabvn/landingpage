import fp from 'fastify-plugin';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminRepo } from '../db/repositories/admin-repo.js';
import { config, isProd } from '../config.js';

// Signed-cookie session (Red Team #14). Cookie payload = base64url JSON
// `{ adminId, pv, exp }` signed by @fastify/cookie's `signed:true`.
// `pv` (password_version) is checked against the DB on every request:
// password rotation in Phase 06 bumps `password_version`, instantly
// invalidating every outstanding cookie.

export const COOKIE_NAME = 'sid';
const SESSION_TTL_SEC = 7 * 24 * 60 * 60;

export interface SessionPayload {
  adminId: string;
  pv: number;
  exp: number; // unix seconds
}

export interface AuthedAdmin {
  id: string;
  username: string;
  passwordVersion: number;
}

declare module 'fastify' {
  interface FastifyRequest {
    admin?: AuthedAdmin;
  }
  interface FastifyInstance {
    requireAdmin: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    setSession: (reply: FastifyReply, admin: AuthedAdmin) => void;
    clearSession: (reply: FastifyReply) => void;
  }
}

function encode(payload: SessionPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

function decode(raw: string): SessionPayload | null {
  try {
    const json = Buffer.from(raw, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as Partial<SessionPayload>;
    if (
      typeof parsed.adminId !== 'string' ||
      typeof parsed.pv !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export const authPlugin = fp(async (app) => {
  app.decorate('setSession', (reply, admin) => {
    const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
    const value = encode({ adminId: admin.id, pv: admin.passwordVersion, exp });
    reply.setCookie(COOKIE_NAME, value, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'strict',
      path: '/admin',
      maxAge: SESSION_TTL_SEC,
      signed: true,
    });
  });

  app.decorate('clearSession', (reply) => {
    reply.clearCookie(COOKIE_NAME, { path: '/admin' });
  });

  app.decorate(
    'requireAdmin',
    async (req: FastifyRequest, reply: FastifyReply): Promise<void> => {
      const raw = req.cookies[COOKIE_NAME];
      if (!raw) return reject(req, reply);
      const unsigned = req.unsignCookie(raw);
      if (!unsigned.valid || !unsigned.value) return reject(req, reply);
      const payload = decode(unsigned.value);
      if (!payload) return reject(req, reply);
      if (payload.exp < Math.floor(Date.now() / 1000)) return reject(req, reply);

      const admin = await adminRepo.findById(payload.adminId);
      if (!admin) return reject(req, reply);
      if (admin.passwordVersion !== payload.pv) return reject(req, reply);

      req.admin = {
        id: admin.id,
        username: admin.username,
        passwordVersion: admin.passwordVersion,
      };
    },
  );
});

function reject(req: FastifyRequest, reply: FastifyReply): void {
  // HTMX requests get an HX-Redirect for client-side nav; HTML requests
  // get a 302 Location; JSON gets a 401.
  if (req.headers['hx-request'] === 'true') {
    reply.header('HX-Redirect', '/admin/login');
    reply.code(401).send();
    return;
  }
  const accept = req.headers.accept ?? '';
  if (accept.includes('text/html')) {
    const next = encodeURIComponent(req.url);
    reply.redirect(`/admin/login?next=${next}`, 302);
    return;
  }
  reply.code(401).send({ ok: false, error: 'unauthorized' });
}

// Convenience for routes that need to know if a session exists but
// don't want to redirect (e.g. /admin/login itself).
export async function readSession(
  req: FastifyRequest,
): Promise<AuthedAdmin | null> {
  const raw = req.cookies[COOKIE_NAME];
  if (!raw) return null;
  const u = req.unsignCookie(raw);
  if (!u.valid || !u.value) return null;
  const p = decode(u.value);
  if (!p || p.exp < Math.floor(Date.now() / 1000)) return null;
  const admin = await adminRepo.findById(p.adminId);
  if (!admin || admin.passwordVersion !== p.pv) return null;
  return { id: admin.id, username: admin.username, passwordVersion: admin.passwordVersion };
}
