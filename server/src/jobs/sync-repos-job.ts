import { reposRepo } from '../db/repositories/repos-repo.js';
import { fetchRepo } from '../lib/github-client.js';
import { withPgClient } from '../db/client.js';

// Postgres advisory-lock key — arbitrary 64-bit int. Picked once
// and committed; never collide with other jobs in the same DB.
const ADVISORY_LOCK_KEY = 90142601;

const CONCURRENCY = 4;

export interface SyncSummary {
  total: number;
  updated: number;
  notModified: number;
  archived: number;
  errors: number;
  skippedRateLimited: boolean;
  durationMs: number;
}

// Run the sync once. Tries pg_try_advisory_lock — if another instance
// holds it, we skip silently (cross-replica safe; cross-restart safe).
export async function syncReposJob(): Promise<SyncSummary | { skipped: 'locked' }> {
  const start = Date.now();
  return withPgClient(async (client) => {
    const lockRes = await client.query<{ ok: boolean }>(
      'SELECT pg_try_advisory_lock($1) AS ok',
      [ADVISORY_LOCK_KEY],
    );
    if (!lockRes.rows[0]?.ok) {
      console.log('[sync-repos] another instance holds the lock — skipping.');
      return { skipped: 'locked' as const };
    }

    try {
      const repos = await reposRepo.list();
      const summary: SyncSummary = {
        total: repos.length,
        updated: 0,
        notModified: 0,
        archived: 0,
        errors: 0,
        skippedRateLimited: false,
        durationMs: 0,
      };

      // Simple chunked Promise.all — keeps deps small.
      for (let i = 0; i < repos.length; i += CONCURRENCY) {
        const slice = repos.slice(i, i + CONCURRENCY);
        const results = await Promise.all(
          slice.map(async (r) => {
            const result = await fetchRepo(r.owner, r.name, r.etag);
            return { repo: r, result };
          }),
        );
        for (const { repo, result } of results) {
          if (result.kind === 'updated') {
            await reposRepo.updateMetadata(repo.id, {
              description: result.data.description,
              stars: result.data.stars,
              license: result.data.license,
              topics: result.data.topics,
              lastPushedAt: result.data.lastPushedAt,
              etag: result.etag ?? null,
            });
            summary.updated++;
          } else if (result.kind === 'not_modified') {
            await reposRepo.touchSyncedAt(repo.id);
            summary.notModified++;
          } else if (result.kind === 'archived') {
            await reposRepo.updateMetadata(repo.id, { archived: true });
            summary.archived++;
          } else if (result.kind === 'rate_limited') {
            summary.skippedRateLimited = true;
            console.warn(
              '[sync-repos] rate-limited; aborting job (resets at',
              result.resetAt?.toISOString() ?? '?', ')',
            );
            summary.durationMs = Date.now() - start;
            return summary;
          } else {
            summary.errors++;
            console.warn(
              `[sync-repos] error for ${repo.owner}/${repo.name}: ${result.message}`,
            );
          }
        }
        if (summary.skippedRateLimited) break;
      }

      summary.durationMs = Date.now() - start;
      console.log('[sync-repos]', JSON.stringify(summary));
      return summary;
    } finally {
      await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
    }
  });
}
