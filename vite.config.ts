import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import prerender from '@prerenderer/rollup-plugin';
import {VitePWA} from 'vite-plugin-pwa';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const prerenderRoutes = ['/', '/about', '/contact', '/blog', '/privacy', '/terms', '/cookies', '/security'];

// Explicit allowlist of browser-safe environment variables.
// Broad prefixes (like VITE_*) are intentionally disabled so server-side
// secrets can never be accidentally compiled into client bundles.
const PUBLIC_ENV_ALLOWLIST = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'VITE_APP_URL',
  'VITE_SUPPORT_EMAIL',
  'VITE_ENABLE_META_PIXEL',
  'VITE_META_PIXEL_ID',
] as const;

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const publicEnvDefines = Object.fromEntries(
    PUBLIC_ENV_ALLOWLIST.map((key) => [
      `import.meta.env.${key}`,
      JSON.stringify(env[key] ?? ''),
    ]),
  );

  return {
    // Disable Vite's automatic prefix exposure; only PUBLIC_ENV_ALLOWLIST keys
    // defined above are exposed to client code.
    envPrefix: '__QORE_EXPLICIT_ALLOWLIST_ONLY__',
    define: publicEnvDefines,
    plugins: [
      react(),
      tailwindcss(),
      prerender({
        routes: prerenderRoutes,
        renderer: '@prerenderer/renderer-puppeteer',
        rendererOptions: {
          renderAfterDocumentEvent: 'qore-prerender-ready',
          launchOptions: {
            // Chromium can take longer than Puppeteer's 30-second default to
            // start in constrained CI/Windows build environments.
            timeout: 120000,
          },
          async pageSetup(page) {
            // The renderer package's navigationOptions schema rejects Puppeteer's
            // valid waitUntil values, so normalize navigation at the page boundary.
            const originalGoto = page.goto.bind(page);
            page.goto = ((url, options = {}) =>
              originalGoto(url, { ...options, waitUntil: 'domcontentloaded' })) as typeof page.goto;

            await page.evaluateOnNewDocument(() => {
              (window as Window & { __QORE_PRERENDER__?: boolean }).__QORE_PRERENDER__ = true;
            });
          },
          timeout: 30000,
          skipThirdPartyRequests: true,
        },
      }),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          name: 'QORE® - Program Creation for Online Coaches',
          short_name: 'QORE',
          description: 'Create editable workout programs and export Qore PDFs with exercise tutorial QR codes.',
          start_url: '/',
          display: 'standalone',
          background_color: '#000000',
          theme_color: '#000000',
          orientation: 'portrait-primary',
          categories: ['fitness', 'health', 'productivity'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
