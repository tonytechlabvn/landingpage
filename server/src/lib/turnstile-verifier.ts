import { request } from 'undici';
import { config } from '../config.js';

// Cloudflare Turnstile siteverify. Skips verification if no secret is
// set (dev mode). On any failure, returns false — the caller should
// silent-200 (no enumeration) per Red Team #11.
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export interface VerifyResult {
  ok: boolean;
  reason?: string;
}

export async function verifyTurnstile(
  token: string | undefined,
  remoteIp?: string,
): Promise<VerifyResult> {
  if (!config.TURNSTILE_SECRET_KEY) return { ok: true, reason: 'disabled' };
  if (!token) return { ok: false, reason: 'missing_token' };

  const body = new URLSearchParams({
    secret: config.TURNSTILE_SECRET_KEY,
    response: token,
  });
  if (remoteIp) body.set('remoteip', remoteIp);

  try {
    const res = await request(VERIFY_URL, {
      method: 'POST',
      body: body.toString(),
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      headersTimeout: 5_000,
      bodyTimeout: 5_000,
    });
    const json = (await res.body.json()) as { success: boolean; 'error-codes'?: string[] };
    if (json.success) return { ok: true };
    return { ok: false, reason: (json['error-codes'] ?? []).join(',') || 'verify_failed' };
  } catch (err) {
    return { ok: false, reason: `network:${(err as Error).message}` };
  }
}
