import { defineConfig } from 'tsup';

// Multiple entrypoints — each runnable as `node dist/<name>.js`.
// Scripts are bundled separately so the entrypoint can run them
// before the main server boots.
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'scripts/migrate': 'scripts/migrate.ts',
    'scripts/seed-admin': 'scripts/seed-admin.ts',
    'scripts/seed-content-defaults': 'scripts/seed-content-defaults.ts',
    'scripts/seed-repos': 'scripts/seed-repos.ts',
    'scripts/bootstrap': 'scripts/bootstrap.ts',
    'scripts/integrity-check': 'scripts/integrity-check.ts',
  },
  format: ['esm'],
  target: 'node20',
  outDir: 'dist',
  splitting: false,
  clean: true,
  sourcemap: true,
  shims: true,
  // Keep these external — they have native deps or large surface area.
  external: ['pg-native'],
});
