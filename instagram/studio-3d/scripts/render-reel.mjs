#!/usr/bin/env node
/**
 * Vera Level FX — Headless 3D Reel & Still Renderer CLI
 *
 * Usage:
 *   node scripts/render-reel.mjs \
 *     --type <daily|weekly|monthly|trust|edu|transparency|recovery-plan|broker|signup|milestone|trades> \
 *     [--props <path/to/payload.json>] \
 *     [--out <path/to/output.mp4>] \
 *     [--thumb <path/to/thumb.jpg>] \
 *     [--still-only] \
 *     [--gl <angle|swiftshader|swangle|egl|vulkan|angle-egl>] \
 *     [--frame <number>] \
 *     [--concurrency <number>] \
 *     [--browser <path/to/chrome>]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import {
  renderMedia,
  renderStill,
  selectComposition,
} from '@remotion/renderer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STUDIO_ROOT = path.resolve(__dirname, '..');

const VALID_TYPES = new Set([
  'daily',
  'weekly',
  'monthly',
  'trust',
  'edu',
  'transparency',
  'recovery-plan',
  'broker',
  'signup',
  'milestone',
  'trades',
]);

// Canonical 30fps hero frames for 1080x1920 3D stills (matches src/types/reelProps.ts).
// Rendered directly from Reel-<type> so 30fps spring() physics and ThreeCanvas settle cleanly.
const THUMB_HERO_FRAMES = {
  daily: 75,
  weekly: 75,
  monthly: 185,
  trust: 90,
  edu: 85,
  transparency: 75,
  'recovery-plan': 75,
  broker: 75,
  signup: 75,
  milestone: 75,
  trades: 150,
};

const VALID_GL = new Set([
  'angle',
  'swiftshader',
  'swangle',
  'egl',
  'vulkan',
  'angle-egl',
]);

function parseArgs(argv) {
  const args = {
    type: null,
    props: null,
    out: null,
    thumb: null,
    stillOnly: false,
    gl: null,
    frame: null,
    concurrency: null,
    browser: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (token === '--still-only') {
      args.stillOnly = true;
    } else if (token === '--type') {
      args.type = argv[++i] ?? null;
    } else if (token === '--props') {
      args.props = argv[++i] ?? null;
    } else if (token === '--out') {
      args.out = argv[++i] ?? null;
    } else if (token === '--thumb') {
      args.thumb = argv[++i] ?? null;
    } else if (token === '--gl') {
      args.gl = argv[++i] ?? null;
    } else if (token === '--frame') {
      const parsed = Number.parseInt(argv[++i] ?? '', 10);
      args.frame = Number.isNaN(parsed) ? null : parsed;
    } else if (token === '--concurrency') {
      const parsed = Number.parseInt(argv[++i] ?? '', 10);
      if (!Number.isNaN(parsed) && parsed > 0) {
        args.concurrency = parsed;
      }
    } else if (token === '--browser') {
      args.browser = argv[++i] ?? null;
    } else {
      throw new Error(`Unknown CLI argument: ${token}`);
    }
  }

  return args;
}

function resolveGl(cliGl) {
  const candidate = (cliGl ?? process.env.REMOTION_GL ?? '')
    .trim()
    .toLowerCase();
  if (candidate && VALID_GL.has(candidate)) {
    return candidate;
  }
  return process.platform === 'darwin' ? 'angle' : 'swangle';
}

function resolveConcurrency(cliConcurrency) {
  if (typeof cliConcurrency === 'number' && cliConcurrency > 0) {
    return cliConcurrency;
  }
  const envRaw = (process.env.REMOTION_CONCURRENCY ?? '').trim();
  if (envRaw) {
    const parsed = Number.parseInt(envRaw, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  if (process.platform === 'linux') {
    return Math.min(3, Math.max(2, os.cpus().length));
  }
  return undefined;
}

function resolveBrowserExecutable(cliBrowser) {
  const candidates = [
    cliBrowser,
    process.env.REMOTION_CHROME_EXECUTABLE,
    ...(process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
        ]
      : []),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  // undefined => Remotion uses its managed Chromium binary (Linux CI)
  return undefined;
}

function loadInputProps(propsPath, reelType) {
  if (!propsPath) {
    return { reelType };
  }
  const absPath = path.resolve(propsPath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Props JSON file not found: ${absPath}`);
  }
  const raw = fs.readFileSync(absPath, 'utf-8');
  const parsed = JSON.parse(raw);
  return {
    ...parsed,
    reelType: parsed.reelType ?? reelType,
  };
}

function ensureParentDir(filePath) {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
}

function printUsage() {
  console.log(
    [
      'Vera Level FX — 3D Studio Renderer',
      'Usage:',
      '  node scripts/render-reel.mjs --type <post_type> [--props <json>] --out <mp4_path> [--thumb <jpg_path>] [--still-only] [--gl <angle|swiftshader|swangle>] [--frame <n>] [--concurrency <n>] [--browser <path>]',
      `Valid types: ${Array.from(VALID_TYPES).join(', ')}`,
    ].join('\n')
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printUsage();
    process.exit(0);
  }

  if (!args.type || !VALID_TYPES.has(args.type)) {
    throw new Error(
      `Invalid or missing --type "${args.type ?? ''}". Must be one of: ${Array.from(VALID_TYPES).join(', ')}`
    );
  }

  const stillTarget = args.thumb ?? (args.stillOnly ? args.out : null);
  if (!args.stillOnly && !args.out) {
    throw new Error('Missing --out <mp4_path> (or pass --still-only with --thumb/--out).');
  }
  if (args.stillOnly && !stillTarget) {
    throw new Error('With --still-only, provide --thumb <jpg_path> or --out <jpg_path>.');
  }

  const gl = resolveGl(args.gl);
  const concurrency = resolveConcurrency(args.concurrency);
  const browserExecutable = resolveBrowserExecutable(args.browser);
  const inputProps = loadInputProps(args.props, args.type);
  const entryPoint = path.join(STUDIO_ROOT, 'src', 'index.ts');

  if (!fs.existsSync(entryPoint)) {
    throw new Error(`Remotion entry point not found: ${entryPoint}`);
  }

  console.log(
    `[studio-3d] Bundling ${entryPoint} (type=${args.type}, gl=${gl}, concurrency=${concurrency ?? 'auto'}, browser=${browserExecutable ?? 'remotion-managed'})`
  );

  const serveUrl = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });

  const chromiumOptions = { gl };
  const reelId = `Reel-${args.type}`;
  let reelComposition = null;

  // 1. Render MP4 video unless --still-only
  if (!args.stillOnly && args.out) {
    const outAbs = path.resolve(args.out);
    ensureParentDir(outAbs);

    reelComposition = await selectComposition({
      serveUrl,
      id: reelId,
      inputProps,
      chromiumOptions,
      browserExecutable,
    });

    console.log(
      `[studio-3d] Rendering video ${reelId} (${reelComposition.width}x${reelComposition.height}, ${reelComposition.durationInFrames} frames @ ${reelComposition.fps}fps) -> ${outAbs}`
    );

    const renderStartMs = Date.now();
    let lastLoggedPct = 0;
    await renderMedia({
      composition: reelComposition,
      serveUrl,
      codec: 'h264',
      x264Preset: 'veryfast',
      pixelFormat: 'yuv420p',
      imageFormat: 'jpeg',
      jpegQuality: 92,
      outputLocation: outAbs,
      inputProps,
      chromiumOptions,
      browserExecutable,
      concurrency,
      muted: true,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 100);
        if (pct >= lastLoggedPct + 10 || (pct === 100 && lastLoggedPct < 100)) {
          lastLoggedPct = pct;
          const elapsedSec = ((Date.now() - renderStartMs) / 1000).toFixed(1);
          console.log(`[studio-3d] Video progress: ${pct}% (${elapsedSec}s)`);
        }
      },
    });

    const stats = fs.statSync(outAbs);
    console.log(
      `[studio-3d] Video written: ${outAbs} (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`
    );
  }

  // 2. Render 1080x1920 JPEG thumbnail still if requested.
  // Always render from Reel-<type> (30fps) at the canonical hero frame rather than
  // <Still> (which forces fps=1, durationInFrames=1 and breaks spring()/ThreeCanvas reveal).
  if (stillTarget) {
    const thumbAbs = path.resolve(stillTarget);
    ensureParentDir(thumbAbs);

    if (!reelComposition) {
      reelComposition = await selectComposition({
        serveUrl,
        id: reelId,
        inputProps,
        chromiumOptions,
        browserExecutable,
      });
    }

    const defaultHeroFrame =
      THUMB_HERO_FRAMES[args.type] ??
      Math.floor(reelComposition.durationInFrames * 0.35);
    const rawFrame = args.frame ?? defaultHeroFrame;
    const stillFrame = Math.min(
      reelComposition.durationInFrames - 1,
      Math.max(0, rawFrame)
    );

    console.log(
      `[studio-3d] Rendering still ${reelComposition.id} @ frame ${stillFrame} -> ${thumbAbs}`
    );

    await renderStill({
      composition: reelComposition,
      serveUrl,
      output: thumbAbs,
      frame: stillFrame,
      imageFormat: 'jpeg',
      jpegQuality: 92,
      inputProps,
      chromiumOptions,
      browserExecutable,
    });

    const stats = fs.statSync(thumbAbs);
    console.log(
      `[studio-3d] Still written: ${thumbAbs} (${(stats.size / 1024).toFixed(1)} KB)`
    );
  }
}

main().catch((err) => {
  console.error('[studio-3d] Render failed:', err?.stack ?? err?.message ?? err);
  process.exit(1);
});
