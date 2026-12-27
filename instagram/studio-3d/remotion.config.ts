import { Config } from '@remotion/cli/config';

type SupportedGlRenderer =
  | 'angle'
  | 'egl'
  | 'swiftshader'
  | 'swangle'
  | 'vulkan'
  | 'angle-egl';

const VALID_GL_RENDERERS: ReadonlySet<SupportedGlRenderer> = new Set([
  'angle',
  'egl',
  'swiftshader',
  'swangle',
  'vulkan',
  'angle-egl',
]);

function resolveGlRenderer(): SupportedGlRenderer {
  const raw = (process.env.REMOTION_GL ?? '').trim().toLowerCase();
  if (VALID_GL_RENDERERS.has(raw as SupportedGlRenderer)) {
    return raw as SupportedGlRenderer;
  }
  return process.platform === 'darwin' ? 'angle' : 'swangle';
}

Config.setChromiumOpenGlRenderer(resolveGlRenderer());
Config.setVideoImageFormat('jpeg');
Config.setPixelFormat('yuv420p');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setConcurrency(2);
