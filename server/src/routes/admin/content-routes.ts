import type { FastifyInstance } from 'fastify';
import { contentRepo } from '../../db/repositories/content-repo.js';
import { auditRepo } from '../../db/repositories/audit-repo.js';
import { contentDefaults, htmlBearingKeys } from '../../services/content-defaults.js';
import { contentGroups, buildKeyIndex } from '../../services/content-grouping.js';
import { contentSchema, inferKind, type KeySchema, type FieldKind } from '../../services/content-schema.js';
import { cleanDeep } from '../../lib/html-sanitizer.js';

interface FieldDescriptor {
  key: string;
  label: string;
  help?: string;
  kind: FieldKind;
  options?: string[];
  itemFields?: KeySchema['itemFields'];
  itemFieldsJson?: string;
  itemTitleField?: string;
  value: unknown;
  isHtml: boolean;
  flash?: 'saved';
}

// Build a FieldDescriptor for one key, merging schema + value + html flag.
function describeField(key: string, value: unknown, flash?: 'saved'): FieldDescriptor {
  const schema = contentSchema[key];
  const kind: FieldKind = schema?.kind ?? inferKind(value);
  return {
    key,
    label: schema?.label ?? key,
    help: schema?.help,
    kind,
    options: schema?.options,
    itemFields: schema?.itemFields,
    itemFieldsJson: schema?.itemFields ? JSON.stringify(schema.itemFields) : '[]',
    itemTitleField: schema?.itemTitleField,
    value,
    isHtml: htmlBearingKeys.includes(key),
    flash,
  };
}

// Edit-in-place via HTMX. PATCH validates JSON shape, sanitizes
// HTML-bearing fields at WRITE time (Red Team #6), persists, and
// returns an updated <form> fragment for HTMX swap.
export async function registerContentRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/admin/content',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const dbMap = await contentRepo.getAllAsMap();
      const merged: Record<string, unknown> = { ...contentDefaults, ...dbMap };

      // Build per-key fields. Then bucket by group/section.
      const fieldsByKey: Record<string, FieldDescriptor> = {};
      for (const [key, val] of Object.entries(merged)) {
        fieldsByKey[key] = describeField(key, val);
      }

      // Detect orphan keys (defaults present but not assigned to any group).
      const idx = buildKeyIndex();
      const orphanFields: FieldDescriptor[] = [];
      for (const key of Object.keys(merged)) {
        if (!idx.has(key)) {
          const f = fieldsByKey[key];
          if (f) orphanFields.push(f);
        }
      }

      const csrf = await reply.generateCsrf();
      return reply.view('admin/content.njk', {
        admin: req.admin,
        groups: contentGroups,
        fieldsByKey,
        orphanFields,
        csrf,
      });
    },
  );

  app.patch<{ Params: { key: string }; Body: { value?: string; _csrf?: string } }>(
    '/admin/content/:key',
    { preHandler: [app.requireAdmin] },
    async (req, reply) => {
      const { key } = req.params;
      const raw = req.body.value ?? '';
      const def = (contentDefaults as Record<string, unknown>)[key];
      const schema = contentSchema[key];
      const kind: FieldKind = schema?.kind ?? inferKind(def);

      // Decide shape based on kind. Booleans/arrays come in as JSON;
      // text/textarea/html/select arrive as raw string.
      let next: unknown;
      try {
        if (kind === 'boolean') {
          next = raw === 'true' || raw === 'on' || raw === '1';
        } else if (kind === 'list-string' || kind === 'list-object') {
          next = JSON.parse(raw || '[]');
        } else if (typeof def !== 'string' && def !== undefined) {
          // Legacy/unknown JSON shape — try parse, fall back to raw string.
          try {
            next = JSON.parse(raw);
          } catch {
            next = raw;
          }
        } else {
          next = raw;
        }
      } catch (err) {
        return reply.code(400).send({
          ok: false,
          error: 'invalid_json',
          message: (err as Error).message,
        });
      }

      // Sanitize HTML-bearing fields at write time.
      if (htmlBearingKeys.includes(key)) {
        next = cleanDeep(next);
      }

      await contentRepo.upsertByKey(key, next, req.admin!.id);
      await auditRepo.append({
        adminId: req.admin!.id,
        action: 'content.update',
        target: key,
        ip: req.ip,
        userAgent: req.headers['user-agent'] ?? null,
      });

      // Return updated <form> fragment so HTMX can swap in place
      // (and preserve the section it was inside of).
      const csrf = await reply.generateCsrf();
      return reply.view('admin/partials/field-card.njk', {
        field: describeField(key, next, 'saved'),
        csrf,
      });
    },
  );
}
