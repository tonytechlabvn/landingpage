import path from 'node:path';
import fp from 'fastify-plugin';
import view from '@fastify/view';
import nunjucks from 'nunjucks';
import { isProd } from '../config.js';

// Wires Nunjucks via @fastify/view. We share one configured nunjucks
// Environment so custom filters (`nl2br`, `jsondump`) work in every
// template.
//
// Path resolution: we use cwd-relative `src/views` so the SAME path
// works in dev (cwd=server/, __dirname=src/plugins/) and prod (cwd=
// /app, __dirname=/app/dist — the bundler flattens). Dockerfile copies
// `src/views` to `/app/src/views`. Override via VIEWS_DIR env if needed.
export const viewsPlugin = fp(async (app) => {
  const viewsRoot = process.env.VIEWS_DIR
    ? path.resolve(process.env.VIEWS_DIR)
    : path.resolve(process.cwd(), 'src', 'views');
  const env = nunjucks.configure(viewsRoot, {
    autoescape: true,
    noCache: !isProd,
    watch: false,
    throwOnUndefined: false,
  });

  // Plain newlines → <br>, with HTML escaped first. Returns a SafeString
  // so the result isn't double-escaped at render.
  env.addFilter('nl2br', (s: unknown) => {
    if (typeof s !== 'string') return s as never;
    const escaped = s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    return new nunjucks.runtime.SafeString(escaped.replace(/\n/g, '<br>'));
  });

  env.addFilter('jsondump', (val: unknown) => JSON.stringify(val));

  await app.register(view, {
    engine: { nunjucks },
    root: viewsRoot,
    viewExt: 'njk',
  });
});
