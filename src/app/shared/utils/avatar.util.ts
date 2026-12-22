const AVATAR_COLORS = [
  '#16a34a', // green
  '#2563eb', // blue
  '#7c3aed', // violet
  '#db2777', // pink
  '#ea580c', // orange
  '#0891b2', // cyan
  '#4f46e5', // indigo
  '#0d9488', // teal
  '#ca8a04', // amber
  '#dc2626', // red
];

function pickColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name?: string): string {
  const clean = (name || '?').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (ch) => {
    switch (ch) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case "'": return '&apos;';
      case '"': return '&quot;';
      default: return ch;
    }
  });
}

export function getAvatarDataUrl(name?: string, bgColor?: string): string {
  const label = (name || 'User').trim() || 'User';
  const initials = escapeXml(getInitials(label));
  const bg = bgColor && /^#[0-9a-fA-F]{3,8}$/.test(bgColor) ? bgColor : pickColor(label);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">` +
    `<rect width="128" height="128" rx="24" fill="${bg}"/>` +
    `<text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" ` +
    `fill="#ffffff" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" ` +
    `font-size="48" font-weight="800" letter-spacing="1">${initials}</text>` +
    `</svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function getBannerDataUrl(title?: string, bgColor?: string): string {
  const label = (title || 'Tournament').trim() || 'Tournament';
  const bg1 = bgColor && /^#[0-9a-fA-F]{3,8}$/.test(bgColor) ? bgColor : pickColor(label);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 220" width="600" height="220">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="${bg1}"/>` +
    `</linearGradient></defs>` +
    `<rect width="600" height="220" fill="url(#g)"/>` +
    `<circle cx="520" cy="40" r="90" fill="rgba(255,255,255,0.08)"/>` +
    `<circle cx="80" cy="190" r="70" fill="rgba(255,255,255,0.06)"/>` +
    `</svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function applyAvatarFallback(event: Event, name?: string, bgColor?: string): void {
  const img = event.target as HTMLImageElement | null;
  if (!img || img.dataset['avatarFallbackApplied']) return;
  img.dataset['avatarFallbackApplied'] = '1';
  img.src = getAvatarDataUrl(name, bgColor);
}

export function applyBannerFallback(event: Event, title?: string, bgColor?: string): void {
  const img = event.target as HTMLImageElement | null;
  if (!img || img.dataset['bannerFallbackApplied']) return;
  img.dataset['bannerFallbackApplied'] = '1';
  img.src = getBannerDataUrl(title, bgColor);
}
