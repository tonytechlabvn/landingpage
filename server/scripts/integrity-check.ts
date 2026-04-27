// Pre-boot gate (Red Team #3). entrypoint.sh runs this AFTER migrations
// + bootstrap. If admin or content tables are empty, refuse to start
// the server — silent corruption is far worse than a loud crash.
import { adminRepo } from '../src/db/repositories/admin-repo.js';
import { contentRepo } from '../src/db/repositories/content-repo.js';
import { config } from '../src/config.js';
import { closeDb } from '../src/db/client.js';

async function main(): Promise<void> {
  const admin = await adminRepo.findByUsername(config.ADMIN_USERNAME);
  const contentCount = await contentRepo.count();

  const errors: string[] = [];
  if (!admin) errors.push(`admin_users: no row for username "${config.ADMIN_USERNAME}"`);
  if (contentCount === 0) errors.push('content_blocks: empty');

  await closeDb();

  if (errors.length > 0) {
    console.error('[integrity-check] FAILED:\n  - ' + errors.join('\n  - '));
    process.exit(1);
  }
  console.log('[integrity-check] ok');
}

main().catch(async (err) => {
  console.error('[integrity-check] error:', err);
  await closeDb().catch(() => {});
  process.exit(1);
});
