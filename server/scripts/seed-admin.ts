import { config } from '../src/config.js';
import { adminRepo } from '../src/db/repositories/admin-repo.js';
import { closeDb } from '../src/db/client.js';

// Bootstrap-only admin seed. INSERT ON CONFLICT DO NOTHING so a
// container restart NEVER overwrites a rotated password (Red Team #7).
//
// Generate a hash beforehand:
//   node -e "console.log(require('bcryptjs').hashSync('your-pwd', 12))"
async function main(): Promise<void> {
  const username = config.ADMIN_USERNAME;
  const passwordHash = config.ADMIN_PASSWORD_HASH;

  if (!passwordHash) {
    console.error(
      '[seed-admin] ADMIN_PASSWORD_HASH not set. Skipping (use seed-admin only at bootstrap).',
    );
    await closeDb();
    process.exit(0);
  }

  const inserted = await adminRepo.insertIfMissing({ username, passwordHash });
  if (inserted) {
    console.log(`[seed-admin] inserted bootstrap admin "${username}"`);
  } else {
    console.log(`[seed-admin] admin "${username}" already exists — left alone (no clobber)`);
  }
  await closeDb();
}

main().catch(async (err) => {
  console.error('[seed-admin] failed:', err);
  await closeDb().catch(() => {});
  process.exit(1);
});
