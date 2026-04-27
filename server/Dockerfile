# syntax=docker/dockerfile:1.7
# ====== build stage ======
FROM node:20-alpine AS build
WORKDIR /app

# Install deps using lockfile (ci is reproducible, install is more
# tolerant if the lockfile drifts during local dev).
COPY package.json package-lock.json* ./
RUN npm ci --include=dev

# Copy source + build artifacts (TS → dist + Tailwind CSS).
COPY tsconfig.json tsup.config.ts tailwind.config.js drizzle.config.ts ./
COPY src ./src
COPY scripts ./scripts
COPY public ./public
COPY data ./data
COPY drizzle ./drizzle
RUN npm run build

# Trim devDeps for the runtime image — copy only what `node` needs.
RUN npm prune --omit=dev

# ====== runtime stage ======
FROM node:20-alpine AS runtime
RUN apk add --no-cache wget tini postgresql16-client \
    && addgroup -S app && adduser -S app -G app
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build --chown=app:app /app/node_modules ./node_modules
COPY --from=build --chown=app:app /app/dist ./dist
COPY --from=build --chown=app:app /app/drizzle ./drizzle
COPY --from=build --chown=app:app /app/src/views ./src/views
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/data ./data
COPY --from=build --chown=app:app /app/package.json ./package.json
COPY --chown=app:app entrypoint.sh ./entrypoint.sh
RUN chmod +x entrypoint.sh

USER app
EXPOSE 3000

# Healthcheck path matches the deploy.sh convention on this VPS.
HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=20s \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

ENTRYPOINT ["/sbin/tini", "--", "./entrypoint.sh"]
