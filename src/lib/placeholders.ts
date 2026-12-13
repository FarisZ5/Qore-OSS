/**
 * Local SVG placeholder and deterministic avatar generators.
 * Replaces external third-party image hotlinks (Unsplash, DiceBear, Lyfta/Gymvisual)
 * with legally self-contained, zero-network SVG data URIs.
 */

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const AVATAR_PALETTES = [
  { bg: '#141414', accent: '#CEFF00', fg: '#FFFFFF' },
  { bg: '#18181B', accent: '#38BDF8', fg: '#FFFFFF' },
  { bg: '#171717', accent: '#F472B6', fg: '#FFFFFF' },
  { bg: '#111827', accent: '#34D399', fg: '#FFFFFF' },
  { bg: '#1E1B4B', accent: '#A78BFA', fg: '#FFFFFF' },
  { bg: '#1F2937', accent: '#FBBF24', fg: '#FFFFFF' },
];

export function getLocalAvatarDataUri(seed: string, size = 128): string {
  const normalized = (seed || 'Coach').trim();
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = ((hash << 5) - hash + normalized.charCodeAt(i)) | 0;
  }
  const palette = AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
  const parts = normalized.split(/\s+/).filter(Boolean);
  const initials = parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : normalized.slice(0, 2).toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128" role="img" aria-label="${escapeXml(normalized)}">
  <rect width="128" height="128" rx="64" fill="${palette.bg}"/>
  <circle cx="64" cy="64" r="56" fill="none" stroke="${palette.accent}" stroke-width="3" stroke-opacity="0.7"/>
  <circle cx="96" cy="30" r="8" fill="${palette.accent}"/>
  <text x="64" y="75" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="40" font-weight="700" fill="${palette.fg}">${escapeXml(initials)}</text>
</svg>`;
  return toDataUri(svg);
}

export function getProgressPhotoPlaceholderDataUri(label: string, dateLabel?: string): string {
  const safeLabel = escapeXml(label);
  const safeDate = escapeXml(dateLabel || '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="480" viewBox="0 0 400 480" role="img" aria-label="${safeLabel}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111111"/>
      <stop offset="100%" stop-color="#1C1C1E"/>
    </linearGradient>
  </defs>
  <rect width="400" height="480" fill="url(#g)"/>
  <rect x="20" y="20" width="360" height="440" rx="16" fill="none" stroke="#FFFFFF" stroke-opacity="0.1" stroke-dasharray="6 6"/>
  <circle cx="200" cy="175" r="44" fill="#CEFF00" fill-opacity="0.12" stroke="#CEFF00" stroke-opacity="0.5"/>
  <path d="M200 156c10 0 18 8 18 18s-8 18-18 18-18-8-18-18 8-18 18-18zm-34 62c0-15 15-24 34-24s34 9 34 24" fill="none" stroke="#CEFF00" stroke-width="2.5" stroke-linecap="round"/>
  <text x="200" y="275" text-anchor="middle" font-family="monospace" font-size="14" font-weight="700" fill="#CEFF00">${safeLabel}</text>
  <text x="200" y="302" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" fill="#9CA3AF">Upload client photo in workspace</text>
  ${safeDate ? `<text x="200" y="330" text-anchor="middle" font-family="monospace" font-size="11" fill="#6B7280">${safeDate}</text>` : ''}
</svg>`;
  return toDataUri(svg);
}

export function getExercisePlaceholderDataUri(
  name: string,
  muscle: string,
  accentColor = '#CEFF00',
): string {
  const safeName = escapeXml(name.slice(0, 32));
  const safeMuscle = escapeXml(muscle.toUpperCase());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360" role="img" aria-label="${safeName}">
  <rect width="640" height="360" fill="#0D0D0D"/>
  <rect x="24" y="24" width="592" height="312" rx="20" fill="#141414" stroke="#FFFFFF" stroke-opacity="0.08"/>
  <circle cx="320" cy="148" r="42" fill="${accentColor}" fill-opacity="0.15" stroke="${accentColor}" stroke-opacity="0.6" stroke-width="2"/>
  <path d="M294 148h52M300 132v32M340 132v32M292 138v20M348 138v20" stroke="${accentColor}" stroke-width="4" stroke-linecap="round"/>
  <text x="320" y="226" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="${accentColor}">${safeMuscle}</text>
  <text x="320" y="256" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="20" font-weight="600" fill="#FFFFFF">${safeName}</text>
</svg>`;
  return toDataUri(svg);
}
