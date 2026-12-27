"""2026 Google Veo 3.1 video generation + Gemini 2.5 Art Director client.

Zero-cost safety guarantee:
- Veo 3.1 (`generate_veo_clip`) ONLY executes when BOTH `VEO_ENABLED=1` and
  `GEMINI_API_KEY` are explicitly set in the environment. Otherwise it refuses
  to make any paid API call.
- `direct_reel_script` uses `gemini-2.5-flash` (or `GEMINI_DIRECTOR_MODEL`,
  e.g. `gemini-2.5-pro`) with structured JSON output (`response_mime_type='application/json'`)
  to generate Sovereign Trading Vault cinematic prompts, 3-second hooks, and
  natural colloquial Tamil lines.
"""
from __future__ import annotations

import json
import logging
import os
import time
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

DEFAULT_VEO_MODEL      = 'veo-3.1-fast-generate-preview'
DEFAULT_DIRECTOR_MODEL = 'gemini-2.5-flash'
DEFAULT_POLL_INTERVAL  = 10.0
DEFAULT_POLL_TIMEOUT   = 300.0

_TRUTHY = {'1', 'true', 'yes', 'on'}
_PNL_REEL_TYPES = {
    'daily', 'weekly', 'monthly', 'trust',
    'transparency', 'recovery-plan', 'trades', 'milestone',
}
_RISK_DISCLAIMER = (
    'Trading FX on margin carries high risk. '
    'Past performance is not indicative of future results. '
    'IC Markets IB #91936 (icmarkets.com/?camp=91936).'
)


def is_veo_enabled() -> bool:
    """Return True only when Veo 3.1 is explicitly opted-in AND API key is set."""
    enabled = os.environ.get('VEO_ENABLED', '').strip().lower() in _TRUTHY
    has_key = bool(os.environ.get('GEMINI_API_KEY', '').strip())
    return enabled and has_key


def _get_genai_client() -> Any:
    """Create a google-genai Client lazily so module import requires no API key."""
    key = os.environ.get('GEMINI_API_KEY', '').strip()
    if not key:
        raise EnvironmentError('GEMINI_API_KEY not set')
    from google import genai
    return genai.Client(api_key=key)


def _save_generated_video(client: Any, gen_video: Any, out: Path) -> Path:
    """Persist a google-genai GeneratedVideo object to `out`."""
    video_obj = getattr(gen_video, 'video', None)
    if video_obj is None:
        raise RuntimeError('Veo response item missing .video payload')

    out.parent.mkdir(parents=True, exist_ok=True)

    # First check if raw bytes are already embedded
    raw_bytes = getattr(video_obj, 'video_bytes', None)
    if isinstance(raw_bytes, (bytes, bytearray)) and len(raw_bytes) > 0:
        out.write_bytes(bytes(raw_bytes))
        return out

    # Standard google-genai SDK flow: client.files.download(file=video_obj)
    files_api = getattr(client, 'files', None)
    if files_api is not None and hasattr(files_api, 'download'):
        downloaded = files_api.download(file=video_obj)
        if isinstance(downloaded, (bytes, bytearray)) and len(downloaded) > 0:
            out.write_bytes(bytes(downloaded))
            return out

    # After download(), SDK Video objects expose .save(path) or .video_bytes
    if hasattr(video_obj, 'save') and callable(video_obj.save):
        video_obj.save(str(out))
        if out.exists() and out.stat().st_size > 0:
            return out

    raw_bytes = getattr(video_obj, 'video_bytes', None)
    if isinstance(raw_bytes, (bytes, bytearray)) and len(raw_bytes) > 0:
        out.write_bytes(bytes(raw_bytes))
        return out

    raise RuntimeError('Unable to extract non-empty video bytes from Veo response')


def generate_veo_clip(
    prompt: str,
    out_path: str | Path,
    aspect_ratio: str = '9:16',
    resolution: str = '1080p',
    model: str | None = None,
    *,
    poll_interval: float = DEFAULT_POLL_INTERVAL,
    timeout_s: float = DEFAULT_POLL_TIMEOUT,
) -> Path:
    """Generate a native 9:16 cinematic video clip via Google Veo 3.1.

    Zero-cost safety: raises RuntimeError unless `VEO_ENABLED=1` and
    `GEMINI_API_KEY` are both set.

    Args:
        prompt:       Cinematic visual + ambient audio prompt for Veo 3.1.
        out_path:     Destination MP4 path.
        aspect_ratio: Target aspect ratio (default '9:16' for Instagram Reels).
        resolution:   Target resolution (default '1080p').
        model:        Optional model override; defaults to `VEO_MODEL` env var
                      or `veo-3.1-fast-generate-preview`.
        poll_interval: Seconds between operation status checks.
        timeout_s:    Maximum seconds to wait before raising TimeoutError.

    Returns:
        Path to the saved MP4 file.
    """
    if not os.environ.get('VEO_ENABLED', '').strip().lower() in _TRUTHY:
        raise RuntimeError(
            'Veo 3.1 is disabled for zero-cost safety. '
            'Set VEO_ENABLED=1 and GEMINI_API_KEY to enable Veo generation.'
        )

    client = _get_genai_client()
    from google.genai import types

    target_model = (
        (model or '').strip()
        or os.environ.get('VEO_MODEL', '').strip()
        or DEFAULT_VEO_MODEL
    )
    out = Path(out_path)

    logger.info(
        'Starting Veo generation: model=%s aspect=%s res=%s',
        target_model, aspect_ratio, resolution,
    )
    config = types.GenerateVideosConfig(
        aspect_ratio=aspect_ratio,
        resolution=resolution,
    )
    op = client.models.generate_videos(
        model=target_model,
        prompt=prompt,
        config=config,
    )

    deadline = time.monotonic() + max(0.0, float(timeout_s))
    while not getattr(op, 'done', False):
        if time.monotonic() >= deadline:
            raise TimeoutError(
                f'Veo generation timed out after {timeout_s:.0f}s (model={target_model})'
            )
        time.sleep(max(0.0, float(poll_interval)))
        op = client.operations.get(op)

    op_error = getattr(op, 'error', None)
    if op_error:
        raise RuntimeError(f'Veo generation failed: {op_error}')

    response = getattr(op, 'response', None)
    generated_videos = getattr(response, 'generated_videos', None) if response is not None else None
    if not generated_videos:
        raise RuntimeError('Veo operation completed with no generated_videos')

    saved = _save_generated_video(client, generated_videos[0], out)
    if not saved.exists() or saved.stat().st_size == 0:
        raise RuntimeError(f'Veo output file is empty: {saved}')

    logger.info('Veo clip saved: %s (%d KB)', saved, saved.stat().st_size // 1024)
    return saved


def _fallback_director_payload(
    reel_type: str,
    account: dict,
    edu_content: dict | None,
    language: str,
    model_name: str,
) -> dict[str, Any]:
    """Deterministic Sovereign Trading Vault Art-Director payload when Gemini is unavailable."""
    gain = float(account.get('gain') or 0.0)
    wr = float(account.get('winRate') or 0.0)
    pf = float(account.get('profitFactor') or 0.0)
    trades = int(account.get('trades') or 0)
    sign = '+' if gain >= 0 else ''

    if reel_type == 'edu' and edu_content:
        topic = edu_content.get('title') or edu_content.get('pair') or 'Risk Discipline'
        hook = f'One rule separates survivors from blown accounts: {topic}.'
    elif reel_type == 'broker':
        hook = 'Same broker, same raw spreads, 18 months of audited trades.'
    elif reel_type == 'trust':
        hook = f'{wr:.0f}% win rate across {trades:,} trades. Verify every single one.'
    else:
        hook = f'{sign}{gain:.1f}% live return. Real broker data, nothing hidden.'

    veo_prompts = [
        (
            'Vertical 9:16 cinematic macro shot inside a dark obsidian financial vault, '
            'anodized navy metal desk catching warm bullion-gold rim light, subtle emerald '
            'volumetric telemetry light rays, ultra-shallow depth of field, slow 24fps dolly-in, '
            'no on-screen text, crisp ambient sub-bass pulse.'
        ),
        (
            'Vertical 9:16 precision glass monolith reflecting rising gold and emerald light ribbons '
            'in a minimalist Singapore trading studio at dawn, architectural fog, brushed titanium '
            'edges, smooth crane-orbit camera motion, no text overlays.'
        ),
        (
            'Vertical 9:16 macro close-up of liquid glass financial bars rising over a reflective '
            'obsidian floor, verified emerald glow and bullion-gold specular highlights, calm '
            'institutional cinematography, no text.'
        ),
    ]

    tamil_idiom = ''
    if language == 'tamil':
        tamil_idiom = (
            'Fake screenshot illa — live IC Markets account, '
            'Myfxbook #12044019-la neengale check pannunga.'
        )

    voiceover = (
        f'{hook} Profit factor {pf:.2f}, live on Myfxbook account 12044019. '
        f'IC Markets Raw Spread, IB 91936.'
    )

    return {
        'reel_type': reel_type,
        'language': language,
        'model': model_name,
        'source': 'fallback',
        'hook_line': hook,
        'veo_prompts': veo_prompts,
        'voiceover_script': voiceover,
        'tamil_idiom': tamil_idiom,
        'cta': 'Audit Myfxbook #12044019 · IC Markets Raw Spread: icmarkets.com/?camp=91936',
        'risk_disclaimer': _RISK_DISCLAIMER if reel_type in _PNL_REEL_TYPES else '',
    }


def direct_reel_script(
    reel_type: str,
    account: dict,
    edu_content: dict | None = None,
    language: str = 'en',
    model: str | None = None,
    *,
    fallback: bool = True,
) -> dict[str, Any]:
    """Use Gemini 2.5 Flash/Pro as Art Director to produce structured Reel JSON.

    Returns a dictionary containing:
      - hook_line:        Punchy 3-second opening hook
      - veo_prompts:      List of 3 cinematic 9:16 Veo 3.1 visual prompts
      - voiceover_script: Concise spoken narration grounded in real account metrics
      - tamil_idiom:      Colloquial Singapore/Tamil line (populated when language='tamil')
      - cta:              Instagram-native CTA referencing Myfxbook #12044019 & IB ?camp=91936
      - risk_disclaimer:  Mandatory FX risk disclaimer for P&L posts
      - model:            Model identifier used
      - source:           'gemini' or 'fallback'
    """
    target_model = (
        (model or '').strip()
        or os.environ.get('GEMINI_DIRECTOR_MODEL', '').strip()
        or DEFAULT_DIRECTOR_MODEL
    )

    account_summary = {
        'balance': account.get('balance', 0),
        'equity': account.get('equity', 0),
        'gain': account.get('gain', 0),
        'daily': account.get('todayDaily', account.get('daily', 0)),
        'winRate': account.get('winRate', 0),
        'profitFactor': account.get('profitFactor', 0),
        'trades': account.get('trades', 0),
        'drawdown': account.get('drawdown', 0),
        'pips': account.get('pips', 0),
    }

    prompt = (
        'You are the Executive Art Director for @veralevel.fx (Pandian, Singapore FX trader).\n'
        'Visual Identity: "Sovereign Trading Vault" — obsidian void (#030914), sovereign navy (#071A33), '
        'brushed titanium (#DCE6F2), verified jade (#10B981), drawdown crimson (#F43F5E), bullion gold (#E5B567).\n'
        'Voice: Direct, transparent, zero hype. Never hide losses or drawdowns. Cite Myfxbook #12044019 '
        'and IC Markets Raw Spread (icmarkets.com/?camp=91936, IB #91936).\n\n'
        f'Reel type: {reel_type}\n'
        f'Language: {language}\n'
        f'Live account telemetry: {json.dumps(account_summary)}\n'
        f'Educational content (if any): {json.dumps(edu_content or {})}\n\n'
        'Return ONLY valid JSON matching this exact schema:\n'
        '{\n'
        '  "hook_line": "<punchy 3-second hook, max 16 words, grounded in real telemetry>",\n'
        '  "veo_prompts": [\n'
        '    "<9:16 cinematic Veo 3.1 prompt for opening hook scene — NO embedded text>",\n'
        '    "<9:16 cinematic Veo 3.1 prompt for core data/insight scene — NO embedded text>",\n'
        '    "<9:16 cinematic Veo 3.1 prompt for verification/CTA scene — NO embedded text>"\n'
        '  ],\n'
        '  "voiceover_script": "<concise 25-35s spoken narration using exact real numbers>",\n'
        '  "tamil_idiom": "<natural colloquial spoken Tamil trader idiom if language is tamil, else empty string>",\n'
        '  "cta": "<Instagram-native CTA referencing Myfxbook #12044019 and icmarkets.com/?camp=91936>",\n'
        '  "risk_disclaimer": "<required margin FX risk disclaimer for P&L posts>"\n'
        '}\n'
    )

    try:
        client = _get_genai_client()
        from google.genai import types

        resp = client.models.generate_content(
            model=target_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type='application/json',
            ),
        )
        raw_text = (getattr(resp, 'text', '') or '').strip()
        parsed = json.loads(raw_text)
        if not isinstance(parsed, dict):
            raise ValueError('Gemini director returned non-object JSON')

        veo_prompts = parsed.get('veo_prompts')
        if not isinstance(veo_prompts, list) or not veo_prompts:
            veo_prompts = _fallback_director_payload(
                reel_type, account, edu_content, language, target_model
            )['veo_prompts']

        cta = str(parsed.get('cta') or '').strip()
        if '?camp=91936' not in cta:
            cta = f'{cta} · icmarkets.com/?camp=91936'.strip(' ·')

        risk_disclaimer = str(parsed.get('risk_disclaimer') or '').strip()
        if reel_type in _PNL_REEL_TYPES and not risk_disclaimer:
            risk_disclaimer = _RISK_DISCLAIMER

        return {
            'reel_type': reel_type,
            'language': language,
            'model': target_model,
            'source': 'gemini',
            'hook_line': str(parsed.get('hook_line') or '').strip(),
            'veo_prompts': [str(p).strip() for p in veo_prompts if str(p).strip()],
            'voiceover_script': str(parsed.get('voiceover_script') or '').strip(),
            'tamil_idiom': str(parsed.get('tamil_idiom') or '').strip(),
            'cta': cta,
            'risk_disclaimer': risk_disclaimer,
        }
    except Exception as exc:
        if not fallback:
            raise
        logger.warning('direct_reel_script falling back (%s): %s', type(exc).__name__, exc)
        return _fallback_director_payload(
            reel_type, account, edu_content, language, target_model
        )
