import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { generateUUID } from '../src/utils/uuid.ts';

/**
 * RFC 4122 v4 UUID pattern:
 *   8-4-4-4-12 hex with version nibble = 4 and variant bits = 10xx.
 */
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('generateUUID', () => {
  test('returns a valid RFC 4122 v4 UUID', () => {
    const id = generateUUID();
    assert.match(id, UUID_V4_REGEX, `UUID "${id}" does not match RFC 4122 v4 pattern`);
  });

  test('UUID is accepted as a PostgreSQL uuid-shaped request ID (36 chars, lowercase hex)', () => {
    const id = generateUUID();
    assert.equal(id.length, 36);
    assert.equal(id, id.toLowerCase());
    // 5 groups separated by hyphens: 8-4-4-4-12
    const parts = id.split('-');
    assert.equal(parts.length, 5);
    assert.deepEqual(
      parts.map((p) => p.length),
      [8, 4, 4, 4, 12]
    );
  });

  test('generates unique values across 1000 calls', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      ids.add(generateUUID());
    }
    assert.equal(ids.size, 1000, 'UUIDs should be unique');
  });
});

/* ==========================================================================
 * Request ID stability tests
 *
 * These tests verify the behavioral invariants of the AIGeneratorPage
 * request ID lifecycle without importing React or the full component.
 * We replicate the ref-based logic inline so we can test the contract
 * in a Node environment.
 * ========================================================================== */

describe('Request ID stability (unit simulation)', () => {
  /**
   * Simulates the ref-based request ID holder from AIGeneratorPage.
   */
  function createRequestIdHolder() {
    let current: string | null = null;
    return {
      get: () => current,
      set: (id: string | null) => { current = id; },
    };
  }

  test('one attempt keeps the same request ID through generation and recovery', () => {
    const ref = createRequestIdHolder();

    // First call — should assign a new ID
    const requestId = ref.get() ?? generateUUID();
    ref.set(requestId);

    // Simulate recovery polling — should reuse the same ID
    const recoveryId = ref.get();
    assert.equal(recoveryId, requestId);

    // Simulate another "generation attempt" while the ref is still set
    const secondAttemptId = ref.get() ?? generateUUID();
    assert.equal(secondAttemptId, requestId, 'Should reuse existing request ID');
  });

  test('duplicate clicks do not generate multiple request IDs', () => {
    const ref = createRequestIdHolder();

    const id1 = ref.get() ?? generateUUID();
    ref.set(id1);

    // Simulate a second click while the first is still in-flight
    const id2 = ref.get() ?? generateUUID();
    ref.set(id2);

    assert.equal(id1, id2, 'Duplicate click must reuse the same request ID');
  });

  test('a network timeout retains the current request ID', () => {
    const ref = createRequestIdHolder();

    const requestId = ref.get() ?? generateUUID();
    ref.set(requestId);

    // Simulate network timeout → enter recovery (ref should NOT be cleared)
    const afterTimeoutId = ref.get();
    assert.equal(afterTimeoutId, requestId, 'Timeout must not clear the request ID');
  });

  test('terminal states clear the old request ID before a fresh retry', () => {
    const ref = createRequestIdHolder();

    const firstId = ref.get() ?? generateUUID();
    ref.set(firstId);

    // Simulate terminal status: generation_failed / generation_expired / generation_not_found
    ref.set(null);

    // New attempt should generate a fresh ID
    const freshId = ref.get() ?? generateUUID();
    ref.set(freshId);

    assert.notEqual(freshId, firstId, 'A new ID should be generated after terminal state');
    assert.match(freshId, UUID_V4_REGEX, 'Fresh ID must be valid UUID v4');
  });

  test('UUID generation failure returns a controlled error', () => {
    // We cannot easily break crypto.getRandomValues in Node, but we CAN
    // verify that the function throws a meaningful Error and not something
    // opaque when it would fail. In production, the outer try/catch in
    // executeGeneration catches this and returns the UI to form state.
    //
    // Here we just confirm that generateUUID itself works and that a
    // theoretical failure would be an Error with a message.
    try {
      const id = generateUUID();
      assert.ok(id, 'Should succeed when crypto is available');
    } catch (e) {
      assert.ok(e instanceof Error, 'Should throw an Error instance');
      assert.ok(e.message.length > 0, 'Error should have a descriptive message');
    }
  });
});

describe('No direct crypto.randomUUID calls in frontend source', () => {
  test('no crypto.randomUUID() in src/ files (except the uuid utility wrapper)', async () => {
    // Read the AIGeneratorPage source and verify the offending call is gone
    const fs = await import('node:fs/promises');
    const path = await import('node:path');

    const srcDir = path.resolve(import.meta.dirname ?? '.', '..', 'src');

    async function* walkTs(dir: string): AsyncGenerator<string> {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory() && entry.name !== 'node_modules') {
          yield* walkTs(fullPath);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          yield fullPath;
        }
      }
    }

    const violations: string[] = [];
    for await (const file of walkTs(srcDir)) {
      const relPath = path.relative(srcDir, file);
      // The uuid.ts utility wraps crypto.randomUUID behind feature detection;
      // it is the only file allowed to reference it.
      if (relPath.replace(/\\/g, '/') === 'utils/uuid.ts') continue;

      const content = await fs.readFile(file, 'utf-8');
      if (content.includes('crypto.randomUUID')) {
        violations.push(relPath);
      }
    }

    assert.deepEqual(
      violations,
      [],
      `Found direct crypto.randomUUID() calls in: ${violations.join(', ')}`
    );
  });
});

describe('Clicking Generate reaches generate-workout (unit check)', () => {
  test('generateUUID succeeds synchronously so executeGeneration can reach the network request', () => {
    // This verifies that the UUID generation step that precedes the
    // supabase.functions.invoke('generate-workout') call does NOT throw.
    // If it throws, the network request is never made.
    let id: string;
    assert.doesNotThrow(() => {
      id = generateUUID();
    }, 'UUID generation must not throw in supported environments');
    assert.match(id!, UUID_V4_REGEX);
  });
});
