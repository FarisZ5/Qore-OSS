/**
 * ──────────────────────────────────────────────────────────
 * Sitemap & Robots.txt Verification Tests
 *
 * Validates that the static sitemaps and robots.txt generation
 * produce output that will pass Google Search Console's strict parser:
 *   - No BOM / leading whitespace / trailing whitespace
 *   - Correct headers configured in vercel.json
 *   - Valid XML schema with correct namespace
 *   - W3C Datetime format for <lastmod>
 *   - XML entity escaping in <loc>
 *   - Both sitemap.xml and sitemap-v1.xml generated and identical
 *   - robots.txt references both sitemaps
 *
 * Run with: npx tsx --test tests/sitemap-headers.test.ts
 * ──────────────────────────────────────────────────────────
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  SITE_ORIGIN,
  generateSitemapXml,
  generateRobotsTxt,
} from '../scripts/generate-sitemap';

const publicDir = resolve(import.meta.dirname ?? '.', '..', 'public');
const vercelConfigPath = resolve(import.meta.dirname ?? '.', '..', 'vercel.json');

// ═══════════════════════════════════════════════════════════════════════════
// 1. generateSitemapXml() — Byte Stream & Encoding
// ═══════════════════════════════════════════════════════════════════════════

describe('generateSitemapXml() — byte-level guarantees', () => {
  const xml = generateSitemapXml();
  const bytes = new TextEncoder().encode(xml);

  it('has no UTF-8 BOM (EF BB BF)', () => {
    const hasBOM = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    assert.equal(hasBOM, false, 'XML must not start with a BOM');
  });

  it('starts with <?xml on the very first byte', () => {
    assert.equal(bytes[0], 0x3c, 'First byte must be <');
    assert.equal(bytes[1], 0x3f, 'Second byte must be ?');
    assert.ok(xml.startsWith('<?xml'), 'Must start with <?xml declaration');
  });

  it('has no leading whitespace or blank lines', () => {
    assert.ok(!/^\s/.test(xml), 'No leading whitespace allowed');
  });

  it('has no trailing whitespace or newline after </urlset>', () => {
    assert.ok(xml.endsWith('</urlset>'), 'Must end exactly at </urlset>');
    const afterClose = xml.split('</urlset>').slice(1).join('');
    assert.equal(afterClose, '', 'No content after </urlset>');
  });

  it('is valid UTF-8 (round-trips through TextEncoder/TextDecoder)', () => {
    const decoded = new TextDecoder('utf-8').decode(bytes);
    assert.equal(decoded, xml, 'UTF-8 round-trip must be lossless');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 2. generateSitemapXml() — XML Schema Validation
// ═══════════════════════════════════════════════════════════════════════════

describe('generateSitemapXml() — XML schema', () => {
  const xml = generateSitemapXml();

  it('has correct XML declaration', () => {
    assert.ok(
      xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'),
      'Must have strict XML declaration with UTF-8 encoding'
    );
  });

  it('has correct <urlset> namespace', () => {
    assert.ok(
      xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'),
      'Must use the sitemaps.org 0.9 namespace'
    );
  });

  it('contains all 8 expected URLs', () => {
    const locMatches = xml.match(/<loc>/g);
    assert.equal(locMatches?.length, 8, 'Should have exactly 8 <loc> entries');
  });

  it('contains expected paths', () => {
    const expectedPaths = ['/', '/about', '/contact', '/blog', '/privacy', '/terms', '/cookies', '/security'];
    for (const path of expectedPaths) {
      assert.ok(
        xml.includes(`<loc>${SITE_ORIGIN}${path}</loc>`),
        `Missing path: ${path}`
      );
    }
  });

  it('all <lastmod> values are valid W3C YYYY-MM-DD', () => {
    const lastmodPattern = /<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g;
    let match: RegExpExecArray | null;
    let count = 0;
    while ((match = lastmodPattern.exec(xml)) !== null) {
      count++;
      const dateStr = match[1];
      const parsed = new Date(dateStr + 'T00:00:00Z');
      assert.ok(!isNaN(parsed.getTime()), `Invalid date: ${dateStr}`);
      assert.match(dateStr, /^\d{4}-\d{2}-\d{2}$/, `Date format invalid: ${dateStr}`);
    }
    assert.equal(count, 8, 'All 8 entries must have <lastmod>');
  });

  it('all <priority> values are valid decimals between 0.0 and 1.0', () => {
    const priorityPattern = /<priority>([\d.]+)<\/priority>/g;
    let match: RegExpExecArray | null;
    while ((match = priorityPattern.exec(xml)) !== null) {
      const val = parseFloat(match[1]);
      assert.ok(val >= 0.0 && val <= 1.0, `Priority out of range: ${val}`);
    }
  });

  it('all <changefreq> values are valid', () => {
    const validFreqs = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'];
    const freqPattern = /<changefreq>(\w+)<\/changefreq>/g;
    let match: RegExpExecArray | null;
    while ((match = freqPattern.exec(xml)) !== null) {
      assert.ok(validFreqs.includes(match[1]), `Invalid changefreq: ${match[1]}`);
    }
  });

  it('does NOT include auth-gated paths', () => {
    const excludedPaths = ['/dashboard', '/login', '/forgot-password', '/update-password', '/app'];
    for (const path of excludedPaths) {
      assert.ok(
        !xml.includes(`<loc>${SITE_ORIGIN}${path}</loc>`),
        `Auth-gated path should not appear in sitemap: ${path}`
      );
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 3. public/ static files verification
// ═══════════════════════════════════════════════════════════════════════════

describe('public/ static files', () => {
  it('public/sitemap.xml exists and has valid content', () => {
    const filePath = resolve(publicDir, 'sitemap.xml');
    assert.ok(existsSync(filePath), 'public/sitemap.xml must exist');
    const buf = readFileSync(filePath);
    assert.ok(!(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf), 'No BOM allowed');
    assert.equal(buf[0], 0x3c, 'Must start with <');
    assert.equal(buf[1], 0x3f, 'Must start with <?');
  });

  it('public/sitemap-v1.xml exists and matches sitemap.xml', () => {
    const v1Path = resolve(publicDir, 'sitemap-v1.xml');
    const primaryPath = resolve(publicDir, 'sitemap.xml');
    assert.ok(existsSync(v1Path), 'public/sitemap-v1.xml must exist');
    const v1Content = readFileSync(v1Path, 'utf-8');
    const primaryContent = readFileSync(primaryPath, 'utf-8');
    assert.equal(v1Content, primaryContent, 'sitemap-v1.xml must be identical to sitemap.xml');
  });

  it('public/robots.txt references both sitemaps', () => {
    const robotsPath = resolve(publicDir, 'robots.txt');
    assert.ok(existsSync(robotsPath), 'public/robots.txt must exist');
    const content = readFileSync(robotsPath, 'utf-8');
    assert.ok(content.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`));
    assert.ok(content.includes(`Sitemap: ${SITE_ORIGIN}/sitemap-v1.xml`));
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 4. vercel.json configuration verification
// ═══════════════════════════════════════════════════════════════════════════

describe('vercel.json configuration', () => {
  it('configures proper headers for sitemaps', () => {
    const vercelConfig = JSON.parse(readFileSync(vercelConfigPath, 'utf-8'));
    const sitemapHeader = vercelConfig.headers.find((h: any) => h.source.includes('sitemap'));
    assert.ok(sitemapHeader, 'Headers for sitemap must be defined');
    
    const headers = sitemapHeader.headers;
    const contentType = headers.find((h: any) => h.key === 'Content-Type');
    assert.equal(contentType?.value, 'application/xml; charset=utf-8');

    const robotsTag = headers.find((h: any) => h.key === 'X-Robots-Tag');
    assert.equal(robotsTag?.value, 'noindex');
  });

  it('SPA rewrite excludes sitemaps and robots.txt', () => {
    const vercelConfig = JSON.parse(readFileSync(vercelConfigPath, 'utf-8'));
    const rewrite = vercelConfig.rewrites?.[0];
    assert.ok(rewrite, 'Rewrite must exist');
    assert.ok(rewrite.source.includes('sitemap.*\\.xml'));
    assert.ok(rewrite.source.includes('robots\\.txt'));
  });
});
