import cron from 'node-cron';
import { syncReposJob } from './sync-repos-job.js';
import { reposRepo } from '../db/repositories/repos-repo.js';

const STALE_CUTOFF_MS = 30 * 60 * 1000; // 30 minutes

let scheduled: cron.ScheduledTask | null = null;

// Schedules:
//   - Hourly at minute 0  (production sync cadence)
//   - Boot-stale check after a 10-40s jitter; runs only if no sync
//     happened in the last 30 minutes (Red Team #9: spread restart-storm).
export function startCronJobs(): void {
  if (scheduled) return;
  scheduled = cron.schedule('0 * * * *', () => {
    syncReposJob().catch((err) => console.error('[cron] hourly sync failed:', err));
  });

  const jitter = 10_000 + Math.floor(Math.random() * 30_000);
  setTimeout(() => {
    void runBootSyncIfStale();
  }, jitter);

  console.log(`[cron] hourly sync scheduled; boot-stale check in ${jitter}ms`);
}

export async function stopCronJobs(): Promise<void> {
  if (scheduled) {
    scheduled.stop();
    scheduled = null;
  }
}

async function runBootSyncIfStale(): Promise<void> {
  try {
    const last = await reposRepo.lastSyncedAtMax();
    if (last && Date.now() - last.getTime() < STALE_CUTOFF_MS) {
      console.log('[cron] boot-stale: recent sync exists, skipping.');
      return;
    }
    await syncReposJob();
  } catch (err) {
    console.error('[cron] boot-stale sync failed:', err);
  }
}
