import { Readable } from 'node:stream';
import QueryStream from 'pg-query-stream';
import { withPgClient } from '../db/client.js';

// Real DB cursor → Node Readable. Drizzle's `db.select()` buffers the
// full result set; at 200k+ leads that's a 100MB+ heap blow → OOM in a
// VPS container (Red Team #15).
//
// pg-query-stream wraps `cursor` and emits row objects. We re-shape
// each row into a CSV line and push it. Memory stays O(batch).

function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (v instanceof Date) s = v.toISOString();
  if (/[",\n\r]/.test(s)) {
    s = `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

const COLS = ['id', 'created_at', 'name', 'email', 'phone', 'tier', 'source', 'message'] as const;

interface LeadRow {
  id: string;
  created_at: Date;
  name: string;
  email: string;
  phone: string;
  tier: string | null;
  source: string | null;
  message: string | null;
}

export function streamLeadsCsv(): Readable {
  // Outer stream — we write the header immediately, then proxy from
  // the cursor stream below.
  const out = new Readable({ read() { /* push-driven */ } });
  out.push(COLS.join(',') + '\n');

  // Kick off the DB stream in the background. Errors on either side
  // destroy the outer stream so the HTTP response ends cleanly.
  void (async () => {
    try {
      await withPgClient(async (client) => {
        const sql = `SELECT id, created_at, name, email, phone, tier, source, message
                     FROM leads ORDER BY created_at DESC`;
        const cursor = new QueryStream(sql, [], { batchSize: 500 });
        const stream = client.query(cursor);
        await new Promise<void>((resolve, reject) => {
          stream.on('data', (row: LeadRow) => {
            const line = COLS.map((c) => csvEscape(row[c])).join(',') + '\n';
            if (!out.push(line)) {
              stream.pause();
              out.once('drain', () => stream.resume());
            }
          });
          stream.on('end', resolve);
          stream.on('error', reject);
        });
      });
      out.push(null);
    } catch (err) {
      out.destroy(err as Error);
    }
  })();

  return out;
}
