import sanitizeHtml from 'sanitize-html';

// Strict allowlist for admin-supplied HTML in content_blocks
// (Red Team #6). Sanitization runs at WRITE time in the admin route —
// DB stores already-clean HTML so the render path can stay simple.
//
// Anything outside this allowlist is silently dropped (no errors —
// the admin sees the result in the preview). Block-level tags are
// intentionally minimal: we don't want admin to restructure layout
// via markup, only emphasis + line breaks + safe links.
const allowedTags = ['b', 'i', 'em', 'strong', 'br', 'p', 'a', 'span'];
const allowedAttrs: Record<string, string[]> = {
  a: ['href', 'target', 'rel'],
  span: ['class'],
};
// span class allowlist — only the few utility classes used in headlines.
const allowedClasses = [
  'gradient-text',
  'gradient-text-google',
  'gradient-text-danger',
  'text-neon',
  'text-warning',
  'text-accent',
  'text-white',
];

const baseOptions: sanitizeHtml.IOptions = {
  allowedTags,
  allowedAttributes: allowedAttrs,
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesAppliedToAttributes: ['href'],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        rel: 'nofollow noopener noreferrer',
        target: attribs.target === '_blank' ? '_blank' : '_self',
      },
    }),
  },
  // Drop disallowed classes. sanitize-html doesn't expose per-class
  // filtering directly, so we whitelist the class string post-hoc.
  exclusiveFilter: (frame) => {
    if (frame.tag !== 'span') return false;
    const cls = frame.attribs.class;
    if (!cls) return false;
    const ok = cls
      .split(/\s+/)
      .every((c) => allowedClasses.includes(c));
    return !ok; // exclude if any class isn't allowlisted
  },
};

// Sanitize a single HTML string. Returns clean HTML.
export function cleanHtml(input: string): string {
  return sanitizeHtml(input, baseOptions);
}

// Recursively sanitize string fields in an arbitrary value (for jsonb
// content blocks like `pricing.tiers` arrays). Walks into arrays and
// plain objects; leaves numbers/booleans/null untouched.
export function cleanDeep(value: unknown): unknown {
  if (typeof value === 'string') return cleanHtml(value);
  if (Array.isArray(value)) return value.map(cleanDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = cleanDeep(v);
    return out;
  }
  return value;
}
