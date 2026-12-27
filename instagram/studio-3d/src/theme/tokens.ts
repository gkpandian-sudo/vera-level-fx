import * as THREE from 'three';
import { loadFont as loadSpaceGrotesk } from '@remotion/google-fonts/SpaceGrotesk';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';
import { loadFont as loadPlusJakartaSans } from '@remotion/google-fonts/PlusJakartaSans';
import type { CSSProperties } from 'react';

/**
 * Sovereign Trading Vault — Art Direction Design Tokens
 * Vera Level FX (@veralevel.fx · Myfxbook #12044019 · IC Markets IB #91936)
 */

export const COLORS = {
  obsidianVault: '#030914',
  sovereignNavy: '#071A33',
  vaultSlate: '#0B2242',
  brushedTitanium: '#DCE6F2',
  verifiedJade: '#10B981',
  jadeBright: '#34D399',
  drawdownCrimson: '#F43F5E',
  crimsonDeep: '#BE123C',
  bullionGold: '#E5B567',
  goldBright: '#F6D48F',
  mutedSlate: '#8EA3BC',
  hairline: 'rgba(220, 230, 242, 0.14)',
  hairlineStrong: 'rgba(220, 230, 242, 0.26)',
  glassSurface: 'rgba(7, 26, 51, 0.70)',
  glassSurfaceDeep: 'rgba(3, 9, 20, 0.84)',
} as const;

export type CoreColorKey =
  | 'obsidianVault'
  | 'sovereignNavy'
  | 'brushedTitanium'
  | 'verifiedJade'
  | 'drawdownCrimson'
  | 'bullionGold'
  | 'mutedSlate';

export const COLORS_RGB: Record<CoreColorKey, readonly [number, number, number]> = {
  obsidianVault: [3, 9, 20],
  sovereignNavy: [7, 26, 51],
  brushedTitanium: [220, 230, 242],
  verifiedJade: [16, 185, 129],
  drawdownCrimson: [244, 63, 94],
  bullionGold: [229, 181, 103],
  mutedSlate: [142, 163, 188],
} as const;

export const COLORS_HEX_NUM: Record<CoreColorKey, number> = {
  obsidianVault: 0x030914,
  sovereignNavy: 0x071a33,
  brushedTitanium: 0xdce6f2,
  verifiedJade: 0x10b981,
  drawdownCrimson: 0xf43f5e,
  bullionGold: 0xe5b567,
  mutedSlate: 0x8ea3bc,
} as const;

export function createThreeColors(): Record<CoreColorKey, THREE.Color> {
  return {
    obsidianVault: new THREE.Color(COLORS.obsidianVault),
    sovereignNavy: new THREE.Color(COLORS.sovereignNavy),
    brushedTitanium: new THREE.Color(COLORS.brushedTitanium),
    verifiedJade: new THREE.Color(COLORS.verifiedJade),
    drawdownCrimson: new THREE.Color(COLORS.drawdownCrimson),
    bullionGold: new THREE.Color(COLORS.bullionGold),
    mutedSlate: new THREE.Color(COLORS.mutedSlate),
  };
}

export const THREE_COLORS: Readonly<Record<CoreColorKey, THREE.Color>> =
  createThreeColors();

export function rgba(key: CoreColorKey, alpha: number): string {
  const [r, g, b] = COLORS_RGB[key];
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export type Sentiment = 'positive' | 'negative' | 'neutral';

export const SENTIMENT_PALETTE: Record<
  Sentiment,
  {
    hex: string;
    hexNum: number;
    rgb: readonly [number, number, number];
    glow: string;
    tint: string;
    rimHex: string;
  }
> = {
  positive: {
    hex: COLORS.verifiedJade,
    hexNum: COLORS_HEX_NUM.verifiedJade,
    rgb: COLORS_RGB.verifiedJade,
    glow: rgba('verifiedJade', 0.35),
    tint: rgba('verifiedJade', 0.12),
    rimHex: COLORS.jadeBright,
  },
  negative: {
    hex: COLORS.drawdownCrimson,
    hexNum: COLORS_HEX_NUM.drawdownCrimson,
    rgb: COLORS_RGB.drawdownCrimson,
    glow: rgba('drawdownCrimson', 0.32),
    tint: rgba('drawdownCrimson', 0.12),
    rimHex: COLORS.crimsonDeep,
  },
  neutral: {
    hex: COLORS.bullionGold,
    hexNum: COLORS_HEX_NUM.bullionGold,
    rgb: COLORS_RGB.bullionGold,
    glow: rgba('bullionGold', 0.30),
    tint: rgba('bullionGold', 0.12),
    rimHex: COLORS.goldBright,
  },
};

export function sentimentFromValue(value: number): Sentiment {
  if (value > 0) return 'positive';
  if (value < 0) return 'negative';
  return 'neutral';
}

/**
 * Typography & @remotion/google-fonts loaders
 */
export interface LoadedStudioFonts {
  display: string;
  mono: string;
  body: string;
  waitUntilDone: () => Promise<void>;
}

let cachedFonts: LoadedStudioFonts | null = null;

export function loadStudioFonts(): LoadedStudioFonts {
  if (cachedFonts) {
    return cachedFonts;
  }

  const spaceGrotesk = loadSpaceGrotesk('normal', {
    weights: ['500', '600', '700'],
    subsets: ['latin'],
  });
  const jetBrainsMono = loadJetBrainsMono('normal', {
    weights: ['400', '500', '600', '700'],
    subsets: ['latin'],
  });
  const plusJakarta = loadPlusJakartaSans('normal', {
    weights: ['400', '500', '600', '700'],
    subsets: ['latin'],
  });

  cachedFonts = {
    display: `'${spaceGrotesk.fontFamily}', 'Space Grotesk', system-ui, sans-serif`,
    mono: `'${jetBrainsMono.fontFamily}', 'JetBrains Mono', ui-monospace, monospace`,
    body: `'${plusJakarta.fontFamily}', 'Plus Jakarta Sans', system-ui, sans-serif`,
    waitUntilDone: async () => {
      await Promise.all([
        spaceGrotesk.waitUntilDone(),
        jetBrainsMono.waitUntilDone(),
        plusJakarta.waitUntilDone(),
      ]);
    },
  };

  return cachedFonts;
}

export const TYPOGRAPHY = {
  display: "'Space Grotesk', system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  body: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
  tracking: {
    display: '-0.03em',
    tight: '-0.02em',
    normal: '0em',
    label: '0.08em',
    micro: '0.14em',
  },
  scale: {
    heroNumeral: 112,
    heroTitle: 68,
    sectionTitle: 44,
    cardMetric: 38,
    bodyLarge: 28,
    body: 24,
    label: 18,
    micro: 15,
  },
  tabularStyle: {
    fontVariantNumeric: 'tabular-nums',
    fontFeatureSettings: '"tnum" 1, "zero" 1',
  } as CSSProperties,
} as const;

/**
 * Instagram Reels 9:16 Video & Safe-Zone Constants (1080 × 1920 @ 30fps)
 * Keeps all vital HUD copy, numerals, tickers, and watermarks outside native IG occlusion rails.
 */
export const VIDEO_CONFIG = {
  width: 1080,
  height: 1920,
  fps: 30,
  aspectRatio: 9 / 16,
} as const;

export const SAFE_ZONE = {
  top: 220,
  bottom: 380,
  right: 160,
  left: 64,
  width: 1080 - 64 - 160, // 856px
  height: 1920 - 220 - 380, // 1320px
  stageX: [64, 920] as const,
  stageY: [220, 1540] as const,
  goldenStage: {
    left: 64,
    right: 920,
    top: 240,
    bottom: 1520,
    width: 856,
    height: 1280,
  },
  brandTop: 225,
  tickerBottom: 390,
  disclaimerBottom: 384,
} as const;

/**
 * Deterministic Remotion spring() physics presets
 */
export const SPRING_CONFIGS = {
  snappy: { damping: 18, stiffness: 180, mass: 0.8 },
  monolith: { damping: 22, stiffness: 95, mass: 1.2 },
  odometer: { damping: 26, stiffness: 110, mass: 1.0 },
  gyro: { damping: 20, stiffness: 75, mass: 1.4 },
  cinematic: { damping: 28, stiffness: 60, mass: 1.5 },
  gentle: { damping: 30, stiffness: 55, mass: 1.2 },
} as const;

export type SpringPresetKey = keyof typeof SPRING_CONFIGS;

/**
 * Institutional Brand Invariants (matches CLAUDE.md & instagram/captions.py)
 */
export const BRAND = {
  name: 'Vera Level FX',
  handle: '@veralevel.fx',
  location: 'Singapore',
  myfxbookId: '12044019',
  myfxbookLabel: 'Myfxbook #12044019',
  brokerName: 'IC Markets',
  brokerIb: 'IB #91936',
  brokerUrl: 'icmarkets.com/?camp=91936',
  brokerFullUrl: 'https://icmarkets.com/?camp=91936',
  brokerSpecs: 'Raw Spread · ASIC + CySEC',
  riskDisclaimer:
    'Trading FX on margin carries high risk. Past performance is not indicative of future results. IB #91936.',
} as const;
