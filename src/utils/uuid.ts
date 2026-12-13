/**
 * Shared browser-safe UUID v4 generator.
 *
 * Uses `crypto.randomUUID()` when available (secure contexts in modern
 * browsers), with a `crypto.getRandomValues()` fallback that produces
 * RFC 4122 v4 UUIDs. Both paths use a CSPRNG — `Math.random()` is never
 * used as a production fallback.
 *
 * The returned string is valid for PostgreSQL `uuid` columns and Supabase
 * RPC parameters.
 *
 * Throws `Error` synchronously if neither Web Crypto API is available
 * (virtually impossible in any browser that can run React).
 */
export function generateUUID(): string {
  // Fast path: native implementation (Chrome 92+, Firefox 95+, Safari 15.4+
  // in secure contexts).
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  // Fallback: construct a v4 UUID from crypto.getRandomValues().
  // Supported in all browsers since IE 11 (and every modern browser).
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);

    // Set version (4) and variant (RFC 4122) bits.
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10xx

    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

    return (
      hex.slice(0, 8) +
      '-' +
      hex.slice(8, 12) +
      '-' +
      hex.slice(12, 16) +
      '-' +
      hex.slice(16, 20) +
      '-' +
      hex.slice(20, 32)
    );
  }

  throw new Error(
    'UUID generation failed: Web Crypto API is not available in this browser. ' +
    'Please use a supported modern browser.'
  );
}
