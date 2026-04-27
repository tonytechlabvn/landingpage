import { contentRepo } from '../src/db/repositories/content-repo.js';
import { statsRepo } from '../src/db/repositories/stats-repo.js';
import { contentDefaults } from '../src/services/content-defaults.js';
import { closeDb } from '../src/db/client.js';

// Boot-time content seed. INSERT ON CONFLICT DO NOTHING — admin edits
// survive every restart (Red Team #2). Stats also seeded the same way.
async function main(): Promise<void> {
  let inserted = 0;
  let skipped = 0;
  for (const [key, value] of Object.entries(contentDefaults)) {
    const ok = await contentRepo.insertIfMissing(key, value);
    if (ok) inserted++;
    else skipped++;
  }
  console.log(
    `[seed-content] content_blocks: inserted ${inserted}, skipped (already present) ${skipped}`,
  );

  // Default stats — values are placeholders, admin pins via /admin/stats.
  const defaultStats: Array<[string, number]> = [
    ['seats_remaining', 12],
    ['seats_total', 20],
    ['total_enrolled', 0],
  ];
  let statsInserted = 0;
  for (const [k, v] of defaultStats) {
    if (await statsRepo.insertIfMissing(k, v)) statsInserted++;
  }
  console.log(`[seed-content] stats: inserted ${statsInserted}`);

  await closeDb();
}

main().catch(async (err) => {
  console.error('[seed-content] failed:', err);
  await closeDb().catch(() => {});
  process.exit(1);
});
