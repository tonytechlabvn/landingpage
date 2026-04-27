import { Octokit } from 'octokit';
import { config } from '../config.js';

// Thin wrapper around Octokit. Returns shape:
//   { kind: 'updated', data, etag }
//   { kind: 'not_modified' }       — 304 from ETag
//   { kind: 'archived' }           — 404 / not found / transferred
//   { kind: 'rate_limited' }       — 403 secondary rate-limit
//   { kind: 'error', message }
let _client: Octokit | null = null;
function client(): Octokit {
  if (_client) return _client;
  _client = new Octokit({
    auth: config.GITHUB_TOKEN, // anonymous if undefined (60 req/h)
    userAgent: 'landingpage-sync/0.1',
    request: { timeout: 15_000 },
  });
  return _client;
}

export interface RepoMetadata {
  description: string | null;
  stars: number;
  license: string | null;
  topics: string[];
  lastPushedAt: Date | null;
}

export type FetchResult =
  | { kind: 'updated'; data: RepoMetadata; etag?: string }
  | { kind: 'not_modified' }
  | { kind: 'archived' }
  | { kind: 'rate_limited'; resetAt?: Date }
  | { kind: 'error'; message: string };

export async function fetchRepo(
  owner: string,
  name: string,
  etag?: string | null,
): Promise<FetchResult> {
  try {
    const headers: Record<string, string> = {};
    if (etag) headers['If-None-Match'] = etag;
    const res = await client().request('GET /repos/{owner}/{repo}', {
      owner,
      repo: name,
      headers,
    });
    const respEtag = (res.headers as Record<string, string | undefined>).etag;
    return {
      kind: 'updated',
      data: {
        description: res.data.description,
        stars: res.data.stargazers_count,
        license: res.data.license?.spdx_id ?? null,
        topics: res.data.topics ?? [],
        lastPushedAt: res.data.pushed_at ? new Date(res.data.pushed_at) : null,
      },
      etag: respEtag,
    };
  } catch (err) {
    const e = err as { status?: number; response?: { headers?: Record<string, string> }; message?: string };
    if (e.status === 304) return { kind: 'not_modified' };
    if (e.status === 404) return { kind: 'archived' };
    if (e.status === 403) {
      const reset = e.response?.headers?.['x-ratelimit-reset'];
      const resetAt = reset ? new Date(Number(reset) * 1000) : undefined;
      return { kind: 'rate_limited', resetAt };
    }
    return { kind: 'error', message: e.message ?? 'unknown' };
  }
}
