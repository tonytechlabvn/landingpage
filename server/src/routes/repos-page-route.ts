import type { FastifyInstance } from 'fastify';
import { reposRepo } from '../db/repositories/repos-repo.js';

const CATEGORY_LABELS: Record<string, { label: string; description: string }> = {
  scraping: {
    label: 'Scraping & Web Crawling',
    description: 'Cào dữ liệu từ web vào pipeline AI.',
  },
  content: {
    label: 'AI / Content Generation',
    description: 'Tự host LLM, build agent, sinh content.',
  },
  media: {
    label: 'Media (Image / Video / Audio)',
    description: 'Edit, generate, transcribe — batch hoá cho campaign.',
  },
  automation: {
    label: 'Automation & Browser Agents',
    description: 'Workflow, orchestration, RPA white-hat.',
  },
};

export async function registerReposPageRoute(app: FastifyInstance): Promise<void> {
  app.get('/repos', async (_req, reply) => {
    let groups: Awaited<ReturnType<typeof reposRepo.listGroupedByCategory>> = [];
    try {
      groups = await reposRepo.listGroupedByCategory();
    } catch (err) {
      _req.log.warn({ err: (err as Error).message }, 'repos DB error — empty page');
    }
    const decorated = groups.map((g) => ({
      ...g,
      label: CATEGORY_LABELS[g.category]?.label ?? g.category,
      description: CATEGORY_LABELS[g.category]?.description ?? '',
    }));
    return reply.view('repo-catalog.njk', { categories: decorated });
  });
}
