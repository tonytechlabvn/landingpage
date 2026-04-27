import { z } from 'zod';

// Public lead form schema. Honeypot field `hp` and `loaded_at` are
// CHECKED OUTSIDE this schema (Red Team #11) — putting them inside
// surfaces them in the validation error map and lets bots probe the
// trap. Here we just require / reject the user-facing fields.
export const leadInputSchema = z.object({
  name: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(8).max(30),
  message: z.string().max(2000).optional(),
  tier: z.string().trim().max(100).optional(),
  source: z.string().max(100).optional(),
  // Cloudflare Turnstile token — required iff TURNSTILE_SECRET_KEY set;
  // verification handled in the route handler, not here.
  turnstile_token: z.string().max(2048).optional(),
});

export type LeadInput = z.infer<typeof leadInputSchema>;
