// Phone normalization for Vietnamese numbers (v1 audience).
// Strips spaces/dashes/parens; converts a leading "0" to "+84".
// Returns the input as-is for already-international formats we don't
// recognize — the admin can clean those up manually.
export function normalizePhone(input: string): string {
  if (!input) return input;
  const cleaned = input.replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('84')) return `+${cleaned}`;
  if (cleaned.startsWith('0')) return `+84${cleaned.slice(1)}`;
  return cleaned;
}
