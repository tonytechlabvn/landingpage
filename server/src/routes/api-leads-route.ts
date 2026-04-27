import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { randomUUID } from 'node:crypto';
import { leadsRepo } from '../db/repositories/leads-repo.js';
import { leadInputSchema } from '../lib/lead-schema.js';
import { normalizePhone } from '../lib/phone-normalizer.js';
import { verifyTurnstile } from '../lib/turnstile-verifier.js';

// Honeypot tuning. The form ships a hidden `hp` text input AND a
// `loaded_at` ms timestamp. A submission is "spammy" if:
//   - hp is filled, or
//   - loaded_at is missing/non-numeric, or
//   - the form was submitted < MIN_HUMAN_DELAY_MS after page render.
const MIN_HUMAN_DELAY_MS = 2000;

interface LeadBody {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  message?: unknown;
  tier?: unknown;
  source?: unknown;
  hp?: unknown;
  loaded_at?: unknown;
  turnstile_token?: unknown;
  // Cloudflare Turnstile native field name
  'cf-turnstile-response'?: unknown;
}

// Encapsulated plugin: rate-limit applies ONLY inside this scope so
// the rest of the app isn't throttled (Red Team #1/#8: scoped).
async function leadsRoutePlugin(app: FastifyInstance): Promise<void> {
  await app.register(rateLimit, {
    max: 5,
    timeWindow: '1 minute',
    // request.ip is the visitor IP because trustProxy is configured
    // with the Cloudflare/proxy CIDR list (Red Team #1).
    keyGenerator: (req: FastifyRequest) => req.ip,
  });

  app.post(
    '/api/leads',
    {
      // Strict scoping (Red Team #8): require JSON + custom header.
      // Public form sets X-Requested-With via fetch — bots posting
      // application/x-www-form-urlencoded silently get a 400.
      preValidation: async (req: FastifyRequest, reply: FastifyReply) => {
        if (req.headers['content-type']?.includes('application/json') !== true) {
          return reply.code(400).send({ ok: false, error: 'invalid_content_type' });
        }
        if (req.headers['x-requested-with'] !== 'lead-form') {
          return reply.code(400).send({ ok: false, error: 'invalid_origin' });
        }
      },
    },
    async (req, reply) => {
      const body = (req.body ?? {}) as LeadBody;

      // 1. Honeypot — silent 200 with a fake id, NEVER persist.
      const hp = typeof body.hp === 'string' ? body.hp : '';
      const loadedAt = Number(body.loaded_at);
      const tooFast =
        !Number.isFinite(loadedAt) || Date.now() - loadedAt < MIN_HUMAN_DELAY_MS;
      if (hp.length > 0 || tooFast) {
        req.log.warn({ ip: req.ip, hp: !!hp, tooFast }, 'lead honeypot triggered');
        return reply.send({ ok: true, id: randomUUID() });
      }

      // 2. Turnstile — silent 200 if verification fails (no enumeration).
      const tsToken =
        (typeof body['cf-turnstile-response'] === 'string'
          ? body['cf-turnstile-response']
          : undefined) ??
        (typeof body.turnstile_token === 'string' ? body.turnstile_token : undefined);
      const ts = await verifyTurnstile(tsToken, req.ip);
      if (!ts.ok) {
        req.log.warn({ ip: req.ip, reason: ts.reason }, 'turnstile failed');
        return reply.send({ ok: true, id: randomUUID() });
      }

      // 3. Zod validation.
      const parsed = leadInputSchema.safeParse(body);
      if (!parsed.success) {
        return reply
          .code(400)
          .send({ ok: false, error: 'validation', issues: parsed.error.flatten() });
      }

      // 4. Persist.
      const data = parsed.data;
      const result = await leadsRepo.insert({
        name: data.name,
        email: data.email.toLowerCase(),
        phone: normalizePhone(data.phone),
        tier: data.tier && data.tier.length > 0 ? data.tier : null,
        message: data.message ?? null,
        source: data.source ?? 'landing-page',
        meta: {
          ip: req.ip,
          ua: req.headers['user-agent'] ?? null,
          turnstile: ts.reason ?? 'verified',
        },
      });

      return reply.send({ ok: true, id: result.id });
    },
  );
}

export async function registerLeadsRoutes(app: FastifyInstance): Promise<void> {
  await app.register(leadsRoutePlugin);
}
