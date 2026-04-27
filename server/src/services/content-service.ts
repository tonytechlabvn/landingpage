import { contentRepo } from '../db/repositories/content-repo.js';
import { contentDefaults } from './content-defaults.js';

// Composite read for templates: merges DB rows over baked-in defaults
// so missing keys never crash a render. The version (max updated_at)
// is exposed so the route layer can cache by it.
export interface ContentSnapshot {
  content: Record<string, unknown>;
  version: number;
}

export async function getContentSnapshot(): Promise<ContentSnapshot> {
  try {
    const [dbValues, version] = await Promise.all([
      contentRepo.getAllAsMap(),
      contentRepo.getVersion(),
    ]);
    return {
      content: { ...contentDefaults, ...dbValues },
      version,
    };
  } catch (err) {
    // DB unreachable: render defaults so the page never 500s. Phase 03
    // success criterion: "Delete every row in content_blocks → page still
    // renders using defaults (no 500)." We extend that to "DB down too".
    console.error('[content-service] DB error, falling back to defaults:', (err as Error).message);
    return { content: { ...contentDefaults }, version: 0 };
  }
}
