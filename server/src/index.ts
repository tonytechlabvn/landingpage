import { buildApp } from './app.js';
import { config, isProd } from './config.js';
import { startCronJobs, stopCronJobs } from './jobs/cron-runner.js';

// Process entry point.
//   - registers SIGTERM/SIGINT for graceful shutdown
//   - binds 0.0.0.0:PORT (Docker-friendly)
//   - cron / sync jobs are wired here in later phases
async function main(): Promise<void> {
  const app = await buildApp();

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, 'shutdown initiated');
    try {
      await stopCronJobs();
      await app.close();
      process.exit(0);
    } catch (err) {
      app.log.error({ err }, 'error during shutdown');
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    app.log.error({ reason }, 'unhandled promise rejection');
  });

  try {
    await app.listen({ host: '0.0.0.0', port: config.PORT });
    // Cron only runs in production by default; opt in for dev with
    // ENABLE_CRON_DEV=1 if you need to test locally.
    if (isProd || process.env.ENABLE_CRON_DEV === '1') {
      startCronJobs();
    }
  } catch (err) {
    app.log.error({ err }, 'failed to bind port');
    process.exit(1);
  }
}

void main();
