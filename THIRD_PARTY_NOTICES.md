# Third-Party Notices

Qore-OSS uses the following open-source packages and fonts. Refer to each project's repository for full license texts.

## Runtime Dependencies (npm)

| Package | License | Purpose |
| --- | --- | --- |
| `@supabase/supabase-js` | MIT | Supabase Auth, Postgres, and Edge Function client |
| `@tailwindcss/vite` | MIT | Tailwind CSS v4 Vite integration |
| `@tanstack/react-query` | MIT | Async query state and pagination |
| `@tanstack/react-table` | MIT | Client data grid |
| `@types/qrcode` | MIT | TypeScript definitions for `qrcode` |
| `@vitejs/plugin-react` | MIT | Vite React plugin |
| `dotenv` | BSD-2-Clause | Local environment loading for admin/build scripts |
| `express` | MIT | Optional Node server runtime dependency |
| `jspdf` | MIT | Client-side PDF generation |
| `jspdf-autotable` | MIT | PDF table layout plugin for `jspdf` |
| `lucide-react` | ISC | UI icons |
| `motion` | MIT | UI animations |
| `qrcode` | MIT | Exercise tutorial QR code generation |
| `react` | MIT | UI library |
| `react-dom` | MIT | React DOM renderer |
| `react-router-dom` | MIT | Client-side routing |
| `recharts` | MIT | Progress charts |
| `vite` | MIT | Frontend build tool |

## Development Dependencies (npm)

| Package | License | Purpose |
| --- | --- | --- |
| `@prerenderer/renderer-puppeteer` | MIT | Static route prerendering |
| `@prerenderer/rollup-plugin` | MIT | Rollup/Vite prerender plugin |
| `@types/express` | MIT | TypeScript definitions for `express` |
| `@types/node` | MIT | TypeScript definitions for Node.js |
| `@vercel/node` | Apache-2.0 | Vercel serverless type definitions |
| `autoprefixer` | MIT | CSS vendor prefixing |
| `esbuild` | MIT | Bundler / minifier |
| `tailwindcss` | MIT | Utility-first CSS framework |
| `tsx` | MIT | TypeScript execution and `node:test` runner |
| `typescript` | Apache-2.0 | TypeScript compiler |
| `vite-plugin-pwa` | MIT | Service worker & web manifest generation |

## Edge Function Imports

- `@supabase/supabase-js` (MIT)
- `@google/genai` (Apache-2.0)

## Fonts & Icon Fonts (Loaded at Runtime via Google Fonts)

- **Inter**, **Instrument Serif**, **Bebas Neue**, **JetBrains Mono**, **Space Grotesk**, **Syne**: SIL Open Font License 1.1 (OFL-1.1) via Google Fonts.
- **Material Symbols Outlined**: Apache License 2.0 via Google Fonts.

## Removed / Excluded Unverified Assets

In Qore-OSS, all third-party assets without verified open-source redistribution rights—including scraped Lyfta/Gymvisual exercise media and datasets, Unsplash hotlinked photography, external DiceBear avatar fetches, and `images.weserv.nl` proxy calls—have been removed and replaced with self-contained SVG placeholders and local generators.
