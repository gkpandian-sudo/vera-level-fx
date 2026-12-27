"""Unit tests for instagram/higgsfield/veo_client.py (Veo 3.1 + Gemini 2.5 Director)."""
from __future__ import annotations

import json
import os
import sys
import tempfile
import types as pytypes
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from higgsfield import veo_client


SAMPLE_ACCOUNT = {
    'balance': 872.19,
    'equity': 476.24,
    'gain': -99.35,
    'daily': -1.61,
    'winRate': 90.0,
    'profitFactor': 0.79,
    'pips': 37914,
    'trades': 968,
    'drawdown': 99.89,
}


def _fake_google_genai_modules(mock_client: MagicMock) -> dict[str, pytypes.ModuleType]:
    """Build lightweight stub modules for google.genai so tests run without SDK installed."""
    google_mod = pytypes.ModuleType('google')
    genai_mod = pytypes.ModuleType('google.genai')
    types_mod = pytypes.ModuleType('google.genai.types')

    class _GenerateVideosConfig:
        def __init__(self, **kwargs):
            self.kwargs = kwargs
            for k, v in kwargs.items():
                setattr(self, k, v)

    class _GenerateContentConfig:
        def __init__(self, **kwargs):
            self.kwargs = kwargs
            for k, v in kwargs.items():
                setattr(self, k, v)

    types_mod.GenerateVideosConfig = _GenerateVideosConfig
    types_mod.GenerateContentConfig = _GenerateContentConfig
    genai_mod.Client = MagicMock(return_value=mock_client)
    genai_mod.types = types_mod
    google_mod.genai = genai_mod
    return {
        'google': google_mod,
        'google.genai': genai_mod,
        'google.genai.types': types_mod,
    }


def test_is_veo_enabled_requires_both_env_vars():
    with patch.dict(os.environ, {}, clear=True):
        assert veo_client.is_veo_enabled() is False

    with patch.dict(os.environ, {'GEMINI_API_KEY': 'key-only'}, clear=True):
        assert veo_client.is_veo_enabled() is False

    with patch.dict(os.environ, {'VEO_ENABLED': '1'}, clear=True):
        assert veo_client.is_veo_enabled() is False

    with patch.dict(os.environ, {'VEO_ENABLED': '0', 'GEMINI_API_KEY': 'k'}, clear=True):
        assert veo_client.is_veo_enabled() is False

    with patch.dict(os.environ, {'VEO_ENABLED': '1', 'GEMINI_API_KEY': 'k'}, clear=True):
        assert veo_client.is_veo_enabled() is True


def test_generate_veo_clip_blocked_when_veo_disabled():
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'veo.mp4'
        with patch.dict(os.environ, {'GEMINI_API_KEY': 'test-key'}, clear=True):
            try:
                veo_client.generate_veo_clip('obsidian trading vault', out)
                assert False, 'Expected RuntimeError when VEO_ENABLED is not set'
            except RuntimeError as exc:
                assert 'VEO_ENABLED' in str(exc)
        assert not out.exists()


def test_generate_veo_clip_polls_and_saves_mp4():
    fake_video_obj = MagicMock(spec=['save', 'video_bytes'])
    fake_video_obj.video_bytes = None

    op_pending_1 = MagicMock(done=False, error=None)
    op_pending_2 = MagicMock(done=False, error=None)
    op_done = MagicMock(
        done=True,
        error=None,
        response=MagicMock(generated_videos=[MagicMock(video=fake_video_obj)]),
    )

    mock_client = MagicMock()
    mock_client.models.generate_videos.return_value = op_pending_1
    mock_client.operations.get.side_effect = [op_pending_2, op_done]
    mock_client.files.download.return_value = b'\x00\x00\x00\x20ftypisom-fake-mp4-data'

    fake_mods = _fake_google_genai_modules(mock_client)

    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'nested' / 'clip.mp4'
        env = {'VEO_ENABLED': '1', 'GEMINI_API_KEY': 'test-key'}
        with patch.dict(os.environ, env, clear=True), \
             patch.dict(sys.modules, fake_mods), \
             patch('higgsfield.veo_client.time.sleep') as mock_sleep:
            result = veo_client.generate_veo_clip(
                'Sovereign trading vault macro shot',
                out,
                aspect_ratio='9:16',
                resolution='1080p',
                poll_interval=0.01,
                timeout_s=30.0,
            )

        assert result == out
        assert out.exists()
        assert out.read_bytes().startswith(b'\x00\x00\x00\x20ftypisom')
        assert mock_client.operations.get.call_count == 2
        assert mock_sleep.call_count == 2

        gen_kwargs = mock_client.models.generate_videos.call_args.kwargs
        assert gen_kwargs['model'] == 'veo-3.1-fast-generate-preview'
        assert gen_kwargs['config'].aspect_ratio == '9:16'
        assert gen_kwargs['config'].resolution == '1080p'


def test_generate_veo_clip_respects_veo_model_env_override():
    fake_video_obj = MagicMock()
    fake_video_obj.video_bytes = b'fake-mp4-bytes'
    op_done = MagicMock(
        done=True,
        error=None,
        response=MagicMock(generated_videos=[MagicMock(video=fake_video_obj)]),
    )
    mock_client = MagicMock()
    mock_client.models.generate_videos.return_value = op_done
    fake_mods = _fake_google_genai_modules(mock_client)

    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'veo_pro.mp4'
        env = {
            'VEO_ENABLED': '1',
            'GEMINI_API_KEY': 'test-key',
            'VEO_MODEL': 'veo-3.1-generate-preview',
        }
        with patch.dict(os.environ, env, clear=True), \
             patch.dict(sys.modules, fake_mods):
            veo_client.generate_veo_clip('macro candlesticks', out)

        gen_kwargs = mock_client.models.generate_videos.call_args.kwargs
        assert gen_kwargs['model'] == 'veo-3.1-generate-preview'


def test_generate_veo_clip_raises_timeout_when_never_done():
    op_pending = MagicMock(done=False, error=None)
    mock_client = MagicMock()
    mock_client.models.generate_videos.return_value = op_pending
    fake_mods = _fake_google_genai_modules(mock_client)

    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'timeout.mp4'
        env = {'VEO_ENABLED': '1', 'GEMINI_API_KEY': 'test-key'}
        with patch.dict(os.environ, env, clear=True), \
             patch.dict(sys.modules, fake_mods):
            try:
                veo_client.generate_veo_clip(
                    'slow shot', out, poll_interval=0.0, timeout_s=0.0
                )
                assert False, 'Expected TimeoutError'
            except TimeoutError as exc:
                assert 'timed out' in str(exc)


def test_generate_veo_clip_raises_on_operation_error():
    op_err = MagicMock(done=True, error='safety_blocked', response=None)
    mock_client = MagicMock()
    mock_client.models.generate_videos.return_value = op_err
    fake_mods = _fake_google_genai_modules(mock_client)

    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'err.mp4'
        env = {'VEO_ENABLED': '1', 'GEMINI_API_KEY': 'test-key'}
        with patch.dict(os.environ, env, clear=True), \
             patch.dict(sys.modules, fake_mods):
            try:
                veo_client.generate_veo_clip('shot', out)
                assert False, 'Expected RuntimeError'
            except RuntimeError as exc:
                assert 'safety_blocked' in str(exc)


def test_direct_reel_script_structured_json_with_gemini():
    gemini_json = {
        'hook_line': '90% win rate — and still down 99%. Watch why risk rules win.',
        'veo_prompts': [
            'Obsidian vault 9:16 shot with emerald light',
            'Glass monolith 9:16 telemetry rise',
            'Bullion gold rim light macro shot',
        ],
        'voiceover_script': '968 live trades on Myfxbook #12044019.',
        'tamil_idiom': 'Fake screenshot illa, Myfxbook-la direct-aa check pannunga.',
        'cta': 'Verify Myfxbook #12044019',  # intentionally missing ?camp=91936 to test enforcement
        'risk_disclaimer': '',  # intentionally empty to test P&L disclaimer enforcement
    }
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = MagicMock(text=json.dumps(gemini_json))
    fake_mods = _fake_google_genai_modules(mock_client)

    env = {
        'GEMINI_API_KEY': 'test-key',
        'GEMINI_DIRECTOR_MODEL': 'gemini-2.5-pro',
    }
    with patch.dict(os.environ, env, clear=True), \
         patch.dict(sys.modules, fake_mods):
        result = veo_client.direct_reel_script(
            'trust', SAMPLE_ACCOUNT, language='tamil'
        )

    assert result['source'] == 'gemini'
    assert result['model'] == 'gemini-2.5-pro'
    assert len(result['veo_prompts']) == 3
    assert '?camp=91936' in result['cta']
    assert 'risk' in result['risk_disclaimer'].lower()
    assert 'Myfxbook' in result['tamil_idiom']

    call_kwargs = mock_client.models.generate_content.call_args.kwargs
    assert call_kwargs['model'] == 'gemini-2.5-pro'
    assert call_kwargs['config'].response_mime_type == 'application/json'


def test_direct_reel_script_graceful_fallback_without_key():
    with patch.dict(os.environ, {}, clear=True):
        result = veo_client.direct_reel_script('weekly', SAMPLE_ACCOUNT, language='tamil')
        assert result['source'] == 'fallback'
        assert len(result['veo_prompts']) == 3
        assert '?camp=91936' in result['cta']
        assert 'risk' in result['risk_disclaimer'].lower()
        assert result['tamil_idiom'] != ''

        try:
            veo_client.direct_reel_script('weekly', SAMPLE_ACCOUNT, fallback=False)
            assert False, 'Expected EnvironmentError when fallback=False'
        except EnvironmentError:
            pass
