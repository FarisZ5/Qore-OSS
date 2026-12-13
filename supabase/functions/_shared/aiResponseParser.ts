/**
 * Shared JSON response parsing and safety utilities for AI generation.
 *
 * Implements strict, safe parsing for model output without repair hacks
 * or dangerous regex replacements.
 */

export type JsonParseErrorReason = 'empty_model_response' | 'invalid_json' | 'truncated_json';

export type ParseJsonResult =
  | { ok: true; data: unknown; rawTextLength: number }
  | { ok: false; error: JsonParseErrorReason; rawTextLength: number };

/**
 * Classifies a character into a non-sensitive structural category for logging.
 */
export function classifyChar(char: string | undefined): string {
  if (!char) return 'none';
  if (char === '{') return 'brace_open';
  if (char === '}') return 'brace_close';
  if (char === '[') return 'bracket_open';
  if (char === ']') return 'bracket_close';
  if (char === '"') return 'quote';
  if (char === '`') return 'backtick';
  if (/[0-9]/.test(char)) return 'digit';
  if (/[a-zA-Z]/.test(char)) return 'alpha';
  if (/\s/.test(char)) return 'whitespace';
  return 'symbol';
}

/**
 * Checks if a string appears to be truncated JSON based on unclosed delimiters
 * or trailing incomplete tokens.
 */
export function isLikelyTruncated(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;

  let inString = false;
  let escaped = false;
  let braceDepth = 0;
  let bracketDepth = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
    } else {
      if (char === '"') {
        inString = true;
      } else if (char === '{') {
        braceDepth++;
      } else if (char === '}') {
        braceDepth--;
      } else if (char === '[') {
        bracketDepth++;
      } else if (char === ']') {
        bracketDepth--;
      }
    }
  }

  const lastChar = trimmed[trimmed.length - 1];
  const endsIncompleteChar = [':', ',', '[', '{', '\\', '"'].includes(lastChar);

  return inString || braceDepth > 0 || bracketDepth > 0 || endsIncompleteChar;
}

/**
 * Safely cleans and parses raw model output.
 *
 * 1. Trims whitespace and removes UTF-8 BOM if present.
 * 2. Strips only an exact outer ```json ... ``` or ``` ... ``` code fence.
 * 3. Rejects empty responses with `empty_model_response`.
 * 4. Parses JSON and distinguishes `truncated_json` from `invalid_json` on failure.
 */
export function cleanAndParseJson(rawText: string): ParseJsonResult {
  const rawTextLength = rawText.length;
  let text = rawText.trim();

  // Strip UTF-8 BOM if present
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1).trim();
  }

  if (!text) {
    return { ok: false, error: 'empty_model_response', rawTextLength };
  }

  // Strip exact outer markdown code fence if present
  if (text.startsWith('```')) {
    const firstLineEnd = text.indexOf('\n');
    if (firstLineEnd !== -1 && text.endsWith('```')) {
      const firstLine = text.slice(0, firstLineEnd).trim().toLowerCase();
      if (firstLine === '```' || firstLine === '```json') {
        text = text.slice(firstLineEnd + 1, -3).trim();
      }
    }
  }

  if (!text) {
    return { ok: false, error: 'empty_model_response', rawTextLength };
  }

  try {
    const data = JSON.parse(text);
    return { ok: true, data, rawTextLength };
  } catch {
    const isTruncated = isLikelyTruncated(text);
    return {
      ok: false,
      error: isTruncated ? 'truncated_json' : 'invalid_json',
      rawTextLength,
    };
  }
}
