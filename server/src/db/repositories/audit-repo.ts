import { db } from '../client.js';
import { auditEvents, type NewAuditEvent } from '../schema/audit-events.js';

// Append-only audit log writer.
export const auditRepo = {
  async append(row: NewAuditEvent): Promise<void> {
    await db.insert(auditEvents).values(row);
  },
};
