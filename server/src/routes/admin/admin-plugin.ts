import type { FastifyInstance } from 'fastify';
import csrfProtection from '@fastify/csrf-protection';
import rateLimit from '@fastify/rate-limit';
import { authPlugin } from '../../plugins/auth-plugin.js';
import { registerAuthRoutes } from './auth-routes.js';
import { registerDashboardRoute } from './dashboard-route.js';
import { registerContentRoutes } from './content-routes.js';
import { registerLeadsAdminRoutes } from './leads-routes.js';
import { registerStatsAdminRoutes } from './stats-routes.js';
import { registerReposAdminRoutes } from './repos-routes.js';
import { registerAccountRoutes } from './account-routes.js';

// Encapsulated admin scope (Red Team #8): CSRF + rate-limit live ONLY
// here so the public form on /api/leads stays CSRF-free intentionally.
export async function adminPlugin(app: FastifyInstance): Promise<void> {
  await app.register(authPlugin);
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
  await app.register(csrfProtection, {
    cookieKey: '_csrf',
    sessionPlugin: '@fastify/cookie',
    cookieOpts: { signed: true, sameSite: 'strict', secure: false, path: '/admin' },
    getToken: (req) => {
      const body = req.body as Record<string, unknown> | undefined;
      const headerToken = req.headers['x-csrf-token'];
      if (typeof body?._csrf === 'string') return body._csrf;
      if (typeof headerToken === 'string') return headerToken;
      return undefined;
    },
  });

  await registerAuthRoutes(app);
  await registerDashboardRoute(app);
  await registerContentRoutes(app);
  await registerLeadsAdminRoutes(app);
  await registerStatsAdminRoutes(app);
  await registerReposAdminRoutes(app);
  await registerAccountRoutes(app);
}
