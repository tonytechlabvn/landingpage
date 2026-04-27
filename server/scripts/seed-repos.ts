// Standalone repos seed (npm run seed:repos). Reads same data file
// as bootstrap.ts. Use this for dev when you don't want to re-run
// admin + content seeds.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { reposRepo } from '../src/db/repositories/repos-repo.js';
import { closeDb } from '../src/db/client.js';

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

async function main(): Promise<void> {
  const seedPath = path.resolve(dataDir, 'initial-repos.json');
  let raw: string;
  try {
    raw = await readFile(seedPath, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      console.log(`[seed-repos] ${seedPath} not found — nothing to seed.`);
      await closeDb();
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
  console.log(`[seed-repos] inserted ${n} of ${list.length}`);
  await closeDb();
}

main().catch(async (err) => {
  console.error('[seed-repos] failed:', err);
  await closeDb().catch(() => {});
  process.exit(1);
});
