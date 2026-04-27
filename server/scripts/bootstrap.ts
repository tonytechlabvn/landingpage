// Combined bootstrap — runs the three idempotent seeds in sequence.
// Used by entrypoint.sh in production. Each seed is INSERT ON CONFLICT
// DO NOTHING so re-runs across restarts never overwrite live data.
//
// Order matters: admin first (so the audit log can resolve admin_id
// for repo seed if ever needed), then content+stats, then repos.
import { adminRepo } from '../src/db/repositories/admin-repo.js';
import { contentRepo } from '../src/db/repositories/content-repo.js';
import { statsRepo } from '../src/db/repositories/stats-repo.js';
import { reposRepo } from '../src/db/repositories/repos-repo.js';
import { contentDefaults } from '../src/services/content-defaults.js';
import { config } from '../src/config.js';
import { closeDb } from '../src/db/client.js';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

// cwd-relative — works in dev (cwd=server/) and prod (cwd=/app per Dockerfile WORKDIR).
const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');

interface InitialRepo {
  owner: string;
  name: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  code_snippet?: string;
  description?: string;
  display_order: number;
}

async function seedAdmin(): Promise<void> {
  if (!config.ADMIN_PASSWORD_HASH) {
    console.log('[bootstrap] ADMIN_PASSWORD_HASH not set — skipping admin seed.');
    return;
  }
  const inserted = await adminRepo.insertIfMissing({
    username: config.ADMIN_USERNAME,
    passwordHash: config.ADMIN_PASSWORD_HASH,
  });
  console.log(`[bootstrap] admin: ${inserted ? 'inserted' : 'already exists (left alone)'}`);
}

async function seedContent(): Promise<void> {
  let n = 0;
  for (const [key, value] of Object.entries(contentDefaults)) {
    if (await contentRepo.insertIfMissing(key, value)) n++;
  }
  console.log(`[bootstrap] content_blocks: inserted ${n}`);

  const defaultStats: Array<[string, number]> = [
    ['seats_remaining', 12],
    ['seats_total', 20],
    ['total_enrolled', 0],
  ];
  let s = 0;
  for (const [k, v] of defaultStats) {
    if (await statsRepo.insertIfMissing(k, v)) s++;
  }
  console.log(`[bootstrap] stats: inserted ${s}`);
}

async function seedRepos(): Promise<void> {
  const seedPath = path.resolve(dataDir, 'initial-repos.json');
  let raw: string;
  try {
    raw = await readFile(seedPath, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      console.log('[bootstrap] data/initial-repos.json not found — skipping repos seed.');
      return;
    }
    throw err;
  }
  const list = JSON.parse(raw) as InitialRepo[];
  let n = 0;
  for (const r of list) {
    const ok = await reposRepo.insertIfMissing({
      owner: r.owner,
      name: r.name,
      category: r.category,
      difficulty: r.difficulty,
      codeSnippet: r.code_snippet ?? null,
      description: r.description ?? null,
      displayOrder: r.display_order,
    });
    if (ok) n++;
  }
  console.log(`[bootstrap] repos: inserted ${n} of ${list.length}`);
}

async function main(): Promise<void> {
  console.log('[bootstrap] starting (idempotent INSERT ON CONFLICT DO NOTHING)...');
  await seedAdmin();
  await seedContent();
  await seedRepos();
  console.log('[bootstrap] done');
  await closeDb();
}

main().catch(async (err) => {
  console.error('[bootstrap] failed:', err);
  await closeDb().catch(() => {});
  process.exit(1);
});
