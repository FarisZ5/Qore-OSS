import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { cleanAndParseJson, isLikelyTruncated, classifyChar } from '../supabase/functions/_shared/aiResponseParser.ts';

describe('aiResponseParser - cleanAndParseJson & isLikelyTruncated', () => {
  test('valid raw JSON parses successfully', () => {
    const raw = '{"plan_name":"Hypertrophy","muscle_groups":[]}';
    const res = cleanAndParseJson(raw);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.data, { plan_name: 'Hypertrophy', muscle_groups: [] });
      assert.equal(res.rawTextLength, raw.length);
    }
  });

  test('JSON wrapped in ```json fences parses successfully', () => {
    const raw = '```json\n{"plan_name":"Fenced","muscle_groups":[]}\n```';
    const res = cleanAndParseJson(raw);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal((res.data as any).plan_name, 'Fenced');
    }
  });

  test('JSON wrapped in plain ``` fences parses successfully', () => {
    const raw = '```\n{"plan_name":"Plain Fenced","muscle_groups":[]}\n```';
    const res = cleanAndParseJson(raw);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal((res.data as any).plan_name, 'Plain Fenced');
    }
  });

  test('BOM-prefixed JSON parses successfully', () => {
    const raw = '\uFEFF{"plan_name":"BOM Test","muscle_groups":[]}';
    const res = cleanAndParseJson(raw);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal((res.data as any).plan_name, 'BOM Test');
    }
  });

  test('empty response returns empty_model_response', () => {
    assert.deepEqual(cleanAndParseJson(''), {
      ok: false,
      error: 'empty_model_response',
      rawTextLength: 0,
    });
    assert.deepEqual(cleanAndParseJson('   \n\t  '), {
      ok: false,
      error: 'empty_model_response',
      rawTextLength: 7,
    });
  });

  test('truncated JSON returns truncated_json', () => {
    const truncated1 = '{"plan_name":"Incomplete", "muscle_groups": [';
    const res1 = cleanAndParseJson(truncated1);
    assert.equal(res1.ok, false);
    if (!res1.ok) {
      assert.equal(res1.error, 'truncated_json');
    }

    const truncated2 = '{"plan_name":"Unclosed string';
    const res2 = cleanAndParseJson(truncated2);
    assert.equal(res2.ok, false);
    if (!res2.ok) {
      assert.equal(res2.error, 'truncated_json');
    }

    const truncated3 = '{"plan_name":';
    const res3 = cleanAndParseJson(truncated3);
    assert.equal(res3.ok, false);
    if (!res3.ok) {
      assert.equal(res3.error, 'truncated_json');
    }
  });

  test('malformed non-truncated JSON returns invalid_json', () => {
    const malformed = '{"plan_name": undefined_symbol}';
    const res = cleanAndParseJson(malformed);
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.error, 'invalid_json');
    }
  });

  test('classifyChar safely categorizes character types', () => {
    assert.equal(classifyChar('{'), 'brace_open');
    assert.equal(classifyChar('}'), 'brace_close');
    assert.equal(classifyChar('['), 'bracket_open');
    assert.equal(classifyChar(']'), 'bracket_close');
    assert.equal(classifyChar('"'), 'quote');
    assert.equal(classifyChar('`'), 'backtick');
    assert.equal(classifyChar('5'), 'digit');
    assert.equal(classifyChar('x'), 'alpha');
    assert.equal(classifyChar(' '), 'whitespace');
    assert.equal(classifyChar(undefined), 'none');
  });
});
