import { createHash } from 'node:crypto';

/**
 * Produces a stable SHA-256 hash of an arbitrary JSON-serialisable value.
 *
 * Object keys are sorted recursively so that two payloads with the same
 * content but different key order hash identically. This is the basis of the
 * sync cache: if the normalised payload hash is unchanged, the source data is
 * left untouched and only `last_seen_at` / `last_synced_at` are bumped.
 */
export function stableHash(value: unknown): string {
  return createHash('sha256').update(stableStringify(value)).digest('hex');
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`);

  return `{${entries.join(',')}}`;
}
