import type { PhotographyCategory } from '@/domain/constants';

interface Palette {
  bg1: string;
  bg2: string;
  accent: string;
  glow: string;
  ink: string;
  motif: 'mandap' | 'couple' | 'rings' | 'editorial' | 'product' | 'arch' | 'window' | 'table' | 'horizon' | 'portrait';
}

const CATEGORY_PALETTES: Record<string, Palette[]> = {
  Wedding: [
    { bg1: '#3D1E1A', bg2: '#7A3E24', accent: '#E5B976', glow: '#F5D69E', ink: '#FFF4E2', motif: 'mandap' },
    { bg1: '#2C231E', bg2: '#6B4E35', accent: '#D9B183', glow: '#F0D5B2', ink: '#FAF3E8', motif: 'couple' },
    { bg1: '#4A2520', bg2: '#8B5630', accent: '#F2C97D', glow: '#FFE5B4', ink: '#FFF7EA', motif: 'rings' },
  ],
  Engagement: [
    { bg1: '#283038', bg2: '#7B634E', accent: '#E6C291', glow: '#FCE3BC', ink: '#FFF8F0', motif: 'rings' },
    { bg1: '#3A2E2A', bg2: '#9E7758', accent: '#F0D3AE', glow: '#FFF0D8', ink: '#FFF9F2', motif: 'couple' },
  ],
  'Pre-wedding': [
    { bg1: '#1E2A32', bg2: '#5B6B65', accent: '#DFB682', glow: '#F6DFB8', ink: '#F7F3EC', motif: 'horizon' },
    { bg1: '#35262B', bg2: '#8C624C', accent: '#ECC492', glow: '#FCE4C4', ink: '#FFF6EB', motif: 'couple' },
  ],
  Portrait: [
    { bg1: '#201F21', bg2: '#4A433D', accent: '#C8A276', glow: '#E8CCA8', ink: '#F5F0E8', motif: 'portrait' },
    { bg1: '#2D2A29', bg2: '#61564E', accent: '#D8B58A', glow: '#EFE0CA', ink: '#FAF6F0', motif: 'editorial' },
  ],
  Family: [
    { bg1: '#2D312C', bg2: '#756852', accent: '#E2C396', glow: '#F6E6CA', ink: '#FAF5ED', motif: 'horizon' },
    { bg1: '#3A322B', bg2: '#856B51', accent: '#EAD0A8', glow: '#FAF0DC', ink: '#FFF9F0', motif: 'couple' },
  ],
  Maternity: [
    { bg1: '#403834', bg2: '#9E8B7B', accent: '#F2DFC6', glow: '#FFF4E6', ink: '#FFF9F2', motif: 'window' },
  ],
  'Baby Photography': [
    { bg1: '#3F423E', bg2: '#8E8A7C', accent: '#EFE2C9', glow: '#FCF6E8', ink: '#FFFDF7', motif: 'window' },
  ],
  'Corporate Event': [
    { bg1: '#1B222C', bg2: '#3B4859', accent: '#C9A97D', glow: '#E8D2AE', ink: '#F2F4F7', motif: 'arch' },
  ],
  'Product Photography': [
    { bg1: '#242322', bg2: '#554E46', accent: '#D8B384', glow: '#F3DFC0', ink: '#F8F4EE', motif: 'product' },
    { bg1: '#E5DFD5', bg2: '#C7BCB0', accent: '#8B653D', glow: '#FFFFFF', ink: '#29282A', motif: 'product' },
  ],
  Fashion: [
    { bg1: '#161618', bg2: '#3F3A36', accent: '#D9B183', glow: '#F0D5B2', ink: '#F7F3EE', motif: 'editorial' },
  ],
  'Commercial Campaign': [
    { bg1: '#1E2426', bg2: '#4E5754', accent: '#D4AB78', glow: '#F0D8B4', ink: '#F5F2EC', motif: 'product' },
  ],
  'Architectural Photography': [
    { bg1: '#1E2124', bg2: '#565F63', accent: '#CFB08A', glow: '#EFE2CE', ink: '#F5F3EE', motif: 'arch' },
  ],
  'Food Photography': [
    { bg1: '#2C221D', bg2: '#734B32', accent: '#E5B976', glow: '#F9DCAA', ink: '#FFF5E6', motif: 'table' },
  ],
  'Outdoor Lifestyle': [
    { bg1: '#24302B', bg2: '#6A7158', accent: '#E2C08D', glow: '#F7E5C4', ink: '#F8F5EE', motif: 'horizon' },
  ],
};

function renderMotif(p: Palette, seed: number): string {
  const shift = ((seed % 7) - 3) * 18;
  switch (p.motif) {
    case 'mandap':
      return `
        <path d="M120 560 L120 220 Q400 70 680 220 L680 560" fill="none" stroke="${p.accent}" stroke-width="2.5" opacity="0.55"/>
        <path d="M170 560 L170 250 Q400 120 630 250 L630 560" fill="none" stroke="${p.glow}" stroke-width="1" opacity="0.35"/>
        <circle cx="${260 + shift}" cy="240" r="6" fill="${p.glow}" opacity="0.7"/>
        <circle cx="${330 - shift}" cy="200" r="4" fill="${p.glow}" opacity="0.5"/>
        <circle cx="${470 + shift}" cy="195" r="5" fill="${p.glow}" opacity="0.6"/>
        <circle cx="${540 - shift}" cy="255" r="7" fill="${p.glow}" opacity="0.5"/>
        <circle cx="400" cy="340" r="95" fill="none" stroke="${p.accent}" stroke-width="1.2" opacity="0.4"/>
      `;
    case 'rings':
      return `
        <circle cx="${365 + shift / 2}" cy="310" r="78" fill="none" stroke="${p.accent}" stroke-width="8" opacity="0.8"/>
        <circle cx="${435 + shift / 2}" cy="310" r="78" fill="none" stroke="${p.glow}" stroke-width="5" opacity="0.65"/>
        <polygon points="${365 + shift / 2},216 380,236 350,236" fill="${p.glow}" opacity="0.9"/>
      `;
    case 'couple':
      return `
        <circle cx="${340 + shift}" cy="250" r="38" fill="${p.bg1}" opacity="0.6"/>
        <path d="M275 ${560} Q340 295 405 560 Z" fill="${p.bg1}" opacity="0.55"/>
        <circle cx="${430 + shift}" cy="268" r="34" fill="${p.bg1}" opacity="0.5"/>
        <path d="M368 ${560} Q430 315 502 560 Z" fill="${p.bg1}" opacity="0.48"/>
        <circle cx="400" cy="240" r="160" fill="${p.glow}" opacity="0.12"/>
      `;
    case 'product':
      return `
        <rect x="250" y="370" width="300" height="190" fill="${p.bg1}" opacity="0.35"/>
        <ellipse cx="400" cy="370" rx="150" ry="26" fill="${p.accent}" opacity="0.32"/>
        <rect x="${345 + shift / 2}" y="210" width="110" height="158" rx="10" fill="${p.bg1}" stroke="${p.accent}" stroke-width="1.8" opacity="0.78"/>
        <rect x="${368 + shift / 2}" y="182" width="64" height="28" rx="4" fill="${p.accent}" opacity="0.8"/>
      `;
    case 'arch':
      return `
        <polygon points="100,560 100,190 280,120 280,560" fill="${p.bg1}" opacity="0.42"/>
        <polygon points="310,560 310,100 500,165 500,560" fill="${p.bg1}" opacity="0.34"/>
        <polygon points="530,560 530,220 710,170 710,560" fill="${p.bg1}" opacity="0.48"/>
        <line x1="120" y1="260" x2="690" y2="260" stroke="${p.accent}" stroke-width="1" opacity="0.3"/>
        <line x1="120" y1="340" x2="690" y2="340" stroke="${p.accent}" stroke-width="1" opacity="0.25"/>
      `;
    case 'window':
      return `
        <rect x="220" y="90" width="360" height="390" fill="none" stroke="${p.glow}" stroke-width="2" opacity="0.45"/>
        <line x1="400" y1="90" x2="400" y2="480" stroke="${p.glow}" stroke-width="1.5" opacity="0.35"/>
        <line x1="220" y1="285" x2="580" y2="285" stroke="${p.glow}" stroke-width="1.5" opacity="0.35"/>
        <polygon points="220,480 580,480 760,560 100,560" fill="${p.glow}" opacity="0.16"/>
      `;
    case 'table':
      return `
        <ellipse cx="400" cy="360" rx="190" ry="62" fill="${p.bg1}" stroke="${p.accent}" stroke-width="2" opacity="0.72"/>
        <ellipse cx="400" cy="356" rx="135" ry="42" fill="none" stroke="${p.glow}" stroke-width="1.2" opacity="0.5"/>
        <circle cx="${350 + shift}" cy="348" r="24" fill="${p.accent}" opacity="0.55"/>
        <circle cx="${435 - shift}" cy="362" r="20" fill="${p.glow}" opacity="0.45"/>
      `;
    case 'horizon':
      return `
        <path d="M0 390 Q200 320 400 380 T800 365 L800 560 L0 560 Z" fill="${p.bg1}" opacity="0.45"/>
        <path d="M0 440 Q250 380 500 435 T800 420 L800 560 L0 560 Z" fill="${p.bg1}" opacity="0.62"/>
        <circle cx="${400 + shift * 2}" cy="240" r="68" fill="${p.glow}" opacity="0.45"/>
      `;
    case 'editorial':
      return `
        <rect x="210" y="70" width="380" height="420" fill="none" stroke="${p.accent}" stroke-width="1.4" opacity="0.55"/>
        <line x1="80" y1="500" x2="720" y2="90" stroke="${p.glow}" stroke-width="0.9" opacity="0.22"/>
        <circle cx="400" cy="245" r="72" fill="${p.glow}" opacity="0.16"/>
      `;
    default:
      return `
        <circle cx="400" cy="245" r="88" fill="${p.glow}" opacity="0.18"/>
        <circle cx="400" cy="230" r="46" fill="${p.bg1}" opacity="0.55"/>
        <path d="M290 560 Q400 295 510 560 Z" fill="${p.bg1}" opacity="0.55"/>
      `;
  }
}

export function generateDemoPhotoDataUrl(opts: {
  title: string;
  subtitle?: string;
  category: PhotographyCategory;
  seed: number;
  width?: number;
  height?: number;
}): string {
  const palettes = CATEGORY_PALETTES[opts.category] || CATEGORY_PALETTES.Portrait;
  const p = palettes[Math.abs(opts.seed) % palettes.length];
  const w = opts.width ?? 800;
  const h = opts.height ?? 560;
  const safeTitle = opts.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeSub = (opts.subtitle || `${opts.category} · Demo Asset`).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <defs>
      <linearGradient id="g${opts.seed}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.bg1}"/>
        <stop offset="100%" stop-color="${p.bg2}"/>
      </linearGradient>
      <radialGradient id="r${opts.seed}" cx="${30 + (opts.seed % 45)}%" cy="${22 + (opts.seed % 30)}%" r="60%">
        <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="${p.glow}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#g${opts.seed})"/>
    <rect width="${w}" height="${h}" fill="url(#r${opts.seed})"/>
    <g transform="scale(${w / 800}, ${h / 560})">${renderMotif(p, opts.seed)}</g>
    <rect x="24" y="24" width="${w - 48}" height="${h - 48}" fill="none" stroke="${p.accent}" stroke-width="0.9" opacity="0.28"/>
    <text x="40" y="${h - 56}" fill="${p.ink}" font-family="Georgia, serif" font-size="${Math.round(h * 0.046)}" letter-spacing="0.4" opacity="0.94">${safeTitle}</text>
    <text x="40" y="${h - 34}" fill="${p.accent}" font-family="system-ui, sans-serif" font-size="${Math.round(h * 0.022)}" letter-spacing="2" opacity="0.9">${safeSub.toUpperCase()}</text>
    <text x="${w - 40}" y="48" text-anchor="end" fill="${p.ink}" font-family="system-ui, sans-serif" font-size="${Math.round(h * 0.018)}" letter-spacing="1.6" opacity="0.5">LEO DEMO FRAME #${String(opts.seed).padStart(3, '0')}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
