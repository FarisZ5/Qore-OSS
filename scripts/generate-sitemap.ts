import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

export const SITE_ORIGIN = (
  process.env.SITE_URL ||
  process.env.VITE_APP_URL ||
  'http://localhost:3000'
).replace(/\/+$/, '');

interface SitemapEntry {
  path: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
}

const SITEMAP_ENTRIES: SitemapEntry[] = [
  { path: '/',         changefreq: 'weekly',   priority: 1.0 },
  { path: '/about',    changefreq: 'monthly',  priority: 0.8 },
  { path: '/contact',  changefreq: 'monthly',  priority: 0.7 },
  { path: '/blog',     changefreq: 'weekly',   priority: 0.8 },
  { path: '/privacy',  changefreq: 'yearly',   priority: 0.3 },
  { path: '/terms',    changefreq: 'yearly',   priority: 0.3 },
  { path: '/cookies',  changefreq: 'yearly',   priority: 0.3 },
  { path: '/security', changefreq: 'monthly',  priority: 0.6 },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function todayW3C(): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function generateSitemapXml(origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const lastmod = todayW3C();

  const urls = SITEMAP_ENTRIES.map(
    (entry) =>
      `  <url>\n` +
      `    <loc>${escapeXml(cleanOrigin + entry.path)}</loc>\n` +
      `    <lastmod>${lastmod}</lastmod>\n` +
      `    <changefreq>${entry.changefreq}</changefreq>\n` +
      `    <priority>${entry.priority.toFixed(1)}</priority>\n` +
      `  </url>`
  ).join('\n');

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls + '\n' +
    `</urlset>`
  );
}

export function generateRobotsTxt(origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /dashboard/',
    'Disallow: /login',
    'Disallow: /forgot-password',
    'Disallow: /update-password',
    'Disallow: /app',
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
    `Sitemap: ${cleanOrigin}/sitemap-v1.xml`,
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const publicDir = path.resolve(rootDir, 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const sitemapXml = generateSitemapXml();
  const robotsTxt = generateRobotsTxt();

  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, { encoding: 'utf-8' });
  fs.writeFileSync(path.join(publicDir, 'sitemap-v1.xml'), sitemapXml, { encoding: 'utf-8' });
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt, { encoding: 'utf-8' });

  console.log('Generated public/sitemap.xml, public/sitemap-v1.xml, and public/robots.txt');
}
