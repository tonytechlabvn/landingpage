import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import formbody from '@fastify/formbody';
import staticPlugin from '@fastify/static';
import { config, isProd } from './config.js';
import { registerHealthRoutes } from './routes/health-route.js';
import { registerLandingRoutes } from './routes/landing-route.js';
import { registerLeadsRoutes } from './routes/api-leads-route.js';
import { registerStatsRoutes } from './routes/api-stats-route.js';
import { registerReposPageRoute } from './routes/repos-page-route.js';
import { adminPlugin } from './routes/admin/admin-plugin.js';
import { viewsPlugin } from './plugins/views.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Build the Fastify instance. Plugin registration order matters:
//   1) cookie + formbody — needed by everything below
//   2) static — `/static` serves CSS/JS/images
//   3) routes — health first, then app routes
// Routes that depend on DB/views are registered in later phases via
// `registerAppRoutes` plugins called from src/index.ts.
export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      transport: isProd
        ? undefined
        : { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss', colorize: true } },
    },
    // trustProxy: false in dev (TRUST_PROXY empty); CIDR list in prod.
    // Fastify's typed signature accepts boolean | string | string[] | number | fn.
    trustProxy: config.trustProxyList.length > 0 ? config.trustProxyList : false,
    bodyLimit: 1024 * 1024, // 1 MB — leads + content edits stay tiny
    disableRequestLogging: false,
  });

  await app.register(cookie, {
    secret: config.SESSION_SECRET,
    parseOptions: { sameSite: 'lax', httpOnly: true, secure: isProd, path: '/' },
  });
  await app.register(formbody);

  await app.register(staticPlugin, {
    root: path.join(__dirname, '..', 'public'),
    prefix: '/static/',
    decorateReply: false,
    cacheControl: true,
    maxAge: '7d',
  });

  app.setErrorHandler((err: FastifyError, req, reply) => {
    req.log.error({ err, url: req.url }, 'unhandled error');
    const status = err.statusCode ?? 500;
    reply.status(status).send({
      ok: false,
      error: status >= 500 ? 'internal_error' : err.message,
    });
  });

  app.setNotFoundHandler((_req, reply) => {
    reply.status(404).send({ ok: false, error: 'not_found' });
  });

  await app.register(viewsPlugin);
  await registerHealthRoutes(app);
  await registerStatsRoutes(app);
  await registerLeadsRoutes(app);
  await registerReposPageRoute(app);
  // Admin scope is encapsulated — CSRF + rate-limit + auth live inside
  // and don't leak to public routes.
  await app.register(adminPlugin);
  await registerLandingRoutes(app);

  return app;
}
