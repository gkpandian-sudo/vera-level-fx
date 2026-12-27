"""Python bridge to the Remotion 4 + Three.js 3D Instagram Reels Studio.

Responsibilities:
- `is_3d_engine_available()` checks Node.js, `instagram/studio-3d/scripts/render-reel.mjs`,
  and `instagram/studio-3d/node_modules`.
- `build_reel_payload(...)` serializes live Myfxbook snapshot data, real OHLC candles
  (via `reels.chart.get_ohlc` for `trades` reels), monthly P&L (via
  `captions.monthly_pnl_from_daily`), weekly gain, and edu content into the exact JSON
  schema defined in `instagram/studio-3d/src/types/reelProps.ts`.
- `render_3d_reel(...)` writes a temporary JSON props file, invokes `render-reel.mjs`
  to render both the 1080x1920 MP4 video and matching 1080x1920 3D JPEG thumbnail,
  and optionally muxes an audio track cleanly when provided.
- `render_3d_still(...)` renders only a 1080x1920 3D JPEG still (`--still-only`).
"""
from __future__ import annotations

import collections
import json
import logging
import math
import os
import shutil
import subprocess
import sys
import tempfile
import threading
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

ROOT                     = Path(__file__).resolve().parent.parent.parent
INSTAGRAM_DIR            = ROOT / 'instagram'
STUDIO_3D_DIR            = INSTAGRAM_DIR / 'studio-3d'
RENDER_SCRIPT            = STUDIO_3D_DIR / 'scripts' / 'render-reel.mjs'
NODE_MODULES_DIR         = STUDIO_3D_DIR / 'node_modules'
DEFAULT_RENDER_TIMEOUT_S = 1200
DEFAULT_STILL_TIMEOUT_S  = 300

VALID_REEL_TYPES = frozenset({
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
})


def _find_node_binary() -> str | None:
    """Locate the node executable on PATH (or common user local bin)."""
    node = shutil.which('node')
    if node:
        return node
    local_node = Path.home() / '.local' / 'bin' / 'node'
    if local_node.is_file() and os.access(local_node, os.X_OK):
        return str(local_node)
    return None


def is_3d_engine_available() -> bool:
    """Return True when Node.js, render-reel.mjs, and studio-3d/node_modules exist."""
    if _find_node_binary() is None:
        return False
    if not RENDER_SCRIPT.is_file():
        return False
    if not NODE_MODULES_DIR.is_dir():
        return False
    return True


def _safe_float(val: Any, default: float = 0.0) -> float:
    if val is None or val == '':
        return default
    try:
        num = float(val)
        return num if math.isfinite(num) else default
    except (TypeError, ValueError):
        return default


def _safe_int(val: Any, default: int = 0) -> int:
    if val is None or val == '':
        return default
    try:
        return int(float(val))
    except (TypeError, ValueError):
        return default


def _safe_str(val: Any, default: str = '') -> str:
    if val is None:
        return default
    return str(val)


def _sanitize_account(raw: dict[str, Any] | None) -> dict[str, Any]:
    """Normalize account dict so every field satisfies AccountDataSchema (no None numbers)."""
    a = raw or {}
    out: dict[str, Any] = {
        'id':            _safe_int(a.get('id'), 12044019),
        'name':          _safe_str(a.get('name'), 'Vera Level') or 'Vera Level',
        'gain':          _safe_float(a.get('gain'), 0.0),
        'absGain':       _safe_float(a.get('absGain'), 0.0),
        'daily':         _safe_float(a.get('daily'), 0.0),
        'monthly':       _safe_float(a.get('monthly'), 0.0),
        'withdrawals':   _safe_float(a.get('withdrawals'), 0.0),
        'deposits':      _safe_float(a.get('deposits'), 0.0),
        'interest':      _safe_float(a.get('interest'), 0.0),
        'profit':        _safe_float(a.get('profit'), 0.0),
        'balance':       _safe_float(a.get('balance'), 0.0),
        'drawdown':      _safe_float(a.get('drawdown'), 0.0),
        'equity':        _safe_float(a.get('equity'), _safe_float(a.get('balance'), 0.0)),
        'equityPercent': _safe_float(a.get('equityPercent'), 100.0),
        'demo':          bool(a.get('demo', False)),
        'lastUpdateDate': _safe_str(a.get('lastUpdateDate'), ''),
        'commission':    _safe_float(a.get('commission'), 0.0),
        'currency':      _safe_str(a.get('currency'), 'USD') or 'USD',
        'profitFactor':  _safe_float(a.get('profitFactor'), 0.0),
        'pips':          _safe_float(a.get('pips'), 0.0),
        'trades':        _safe_int(a.get('trades'), 0),
        'winRate':       _safe_float(a.get('winRate'), 0.0),
        'todayDaily':    _safe_float(a.get('todayDaily', a.get('daily')), 0.0),
        'todayProfit':   _safe_float(a.get('todayProfit'), 0.0),
    }
    if a.get('accountId') is not None:
        out['accountId'] = _safe_int(a.get('accountId'))
    if a.get('creationDate'):
        out['creationDate'] = _safe_str(a.get('creationDate'))
    if a.get('firstTradeDate'):
        out['firstTradeDate'] = _safe_str(a.get('firstTradeDate'))
    server = a.get('server')
    if isinstance(server, dict) and server.get('name'):
        out['server'] = {'name': _safe_str(server.get('name'))}
    return out


def _sanitize_sizing(raw: Any) -> dict[str, str]:
    if isinstance(raw, dict):
        return {
            'type':  _safe_str(raw.get('type'), 'lots') or 'lots',
            'value': _safe_str(raw.get('value'), '0.01') or '0.01',
        }
    return {'type': 'lots', 'value': _safe_str(raw, '0.01') or '0.01'}


def _sanitize_open_trades(raw_list: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    cleaned: list[dict[str, Any]] = []
    for item in raw_list or []:
        if not isinstance(item, dict) or not item.get('symbol'):
            continue
        entry: dict[str, Any] = {
            'openTime':  _safe_str(item.get('openTime'), ''),
            'symbol':    _safe_str(item.get('symbol'), ''),
            'action':    _safe_str(item.get('action'), 'Buy') or 'Buy',
            'sizing':    _sanitize_sizing(item.get('sizing')),
            'openPrice': _safe_float(item.get('openPrice'), 0.0),
            'tp':        _safe_float(item.get('tp'), 0.0),
            'sl':        _safe_float(item.get('sl'), 0.0),
            'comment':   _safe_str(item.get('comment'), ''),
            'profit':    _safe_float(item.get('profit'), 0.0),
            'pips':      _safe_float(item.get('pips'), 0.0),
            'swap':      _safe_float(item.get('swap'), 0.0),
        }
        if item.get('magic') is not None:
            entry['magic'] = _safe_str(item.get('magic'))
        cleaned.append(entry)
    return cleaned


def _parse_trade_timestamp(raw: str) -> datetime | None:
    s = (raw or '').strip()
    if not s:
        return None
    for fmt in ('%m/%d/%Y %H:%M', '%Y-%m-%d %H:%M', '%Y-%m-%dT%H:%M:%S', '%m/%d/%Y', '%Y-%m-%d'):
        try:
            return datetime.strptime(s[:19], fmt)
        except ValueError:
            continue
    return None


def _sort_history_chronological(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Ensure trade history is ordered chronologically ascending (oldest -> newest).

    Myfxbook's `vera-snapshot.json` stores `history` newest-first, whereas downstream
    3D scenes (`TradesReel.tsx`) and OHLC chart windows slice from the end (`[-5:]`)
    expecting the latest trades last. Preserves original order if timestamps are absent.
    """
    if len(items) < 2:
        return items

    keyed: list[tuple[datetime, datetime, int, dict[str, Any]]] = []
    parsed_count = 0
    for idx, item in enumerate(items):
        close_dt = _parse_trade_timestamp(item.get('closeTime', ''))
        open_dt  = _parse_trade_timestamp(item.get('openTime', ''))
        if close_dt is not None or open_dt is not None:
            parsed_count += 1
        primary   = close_dt or open_dt or datetime.min
        secondary = open_dt or close_dt or datetime.min
        keyed.append((primary, secondary, idx, item))

    if parsed_count < 2:
        return items

    keyed.sort(key=lambda t: (t[0], t[1], t[2]))
    return [t[3] for t in keyed]


def _sanitize_history(raw_list: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    cleaned: list[dict[str, Any]] = []
    for item in raw_list or []:
        if not isinstance(item, dict) or not item.get('symbol'):
            continue
        cleaned.append({
            'openTime':   _safe_str(item.get('openTime'), ''),
            'closeTime':  _safe_str(item.get('closeTime'), ''),
            'symbol':     _safe_str(item.get('symbol'), ''),
            'action':     _safe_str(item.get('action'), 'Buy') or 'Buy',
            'sizing':     _sanitize_sizing(item.get('sizing')),
            'openPrice':  _safe_float(item.get('openPrice'), 0.0),
            'closePrice': _safe_float(item.get('closePrice'), 0.0),
            'tp':         _safe_float(item.get('tp'), 0.0),
            'sl':         _safe_float(item.get('sl'), 0.0),
            'pips':       _safe_float(item.get('pips'), 0.0),
            'profit':     _safe_float(item.get('profit'), 0.0),
            'comment':    _safe_str(item.get('comment'), ''),
            'interest':   _safe_float(item.get('interest'), 0.0),
            'commission': _safe_float(item.get('commission'), 0.0),
        })
    return _sort_history_chronological(cleaned)


def _sanitize_daily_gain(raw_list: list[Any] | None) -> list[list[Any]]:
    cleaned: list[list[Any]] = []
    for row in raw_list or []:
        if isinstance(row, (list, tuple)) and len(row) >= 2:
            ds = _safe_str(row[0], '')
            cum = _safe_float(row[1], 0.0)
            prof = _safe_float(row[2], 0.0) if len(row) >= 3 else 0.0
            if ds:
                cleaned.append([ds, cum, prof])
        elif isinstance(row, dict) and row.get('date'):
            cleaned.append([
                _safe_str(row.get('date'), ''),
                _safe_float(row.get('value', row.get('gain', 0.0)), 0.0),
                _safe_float(row.get('profit', 0.0), 0.0),
            ])
    return cleaned


def _normalize_ohlc_records(ohlc_obj: Any, max_candles: int = 48) -> list[dict[str, Any]]:
    """Convert a pandas DataFrame or list of OHLC dicts to OhlcCandleSchema records."""
    if ohlc_obj is None:
        return []

    records: list[dict[str, Any]] = []

    # Handle pandas DataFrame without requiring pandas as a hard import
    if hasattr(ohlc_obj, 'iterrows') and hasattr(ohlc_obj, 'columns'):
        for ts, row in ohlc_obj.iterrows():
            if hasattr(ts, 'strftime'):
                t_str = ts.strftime('%m/%d %H:%M')
            else:
                t_str = str(ts)
            o = _safe_float(row.get('Open', row.get('open')))
            h = _safe_float(row.get('High', row.get('high')))
            l = _safe_float(row.get('Low', row.get('low')))
            c = _safe_float(row.get('Close', row.get('close')))
            records.append({
                'time':  t_str,
                'open':  round(o, 5),
                'high':  round(max(h, o, c), 5),
                'low':   round(min(l, o, c), 5),
                'close': round(c, 5),
            })
    elif isinstance(ohlc_obj, list):
        for item in ohlc_obj:
            if not isinstance(item, dict):
                continue
            o = _safe_float(item.get('open', item.get('Open')))
            h = _safe_float(item.get('high', item.get('High')))
            l = _safe_float(item.get('low', item.get('Low')))
            c = _safe_float(item.get('close', item.get('Close')))
            rec: dict[str, Any] = {
                'time':  _safe_str(item.get('time', item.get('Time', '')), ''),
                'open':  round(o, 5),
                'high':  round(max(h, o, c), 5),
                'low':   round(min(l, o, c), 5),
                'close': round(c, 5),
            }
            if item.get('volume') is not None:
                rec['volume'] = _safe_float(item.get('volume'))
            records.append(rec)

    if len(records) > max_candles:
        records = records[-max_candles:]
    return records


def _fallback_synthetic_ohlc(trades: list[dict[str, Any]], n_candles: int = 24) -> list[dict[str, Any]]:
    """Pure-Python deterministic OHLC fallback when pandas/yfinance is unavailable."""
    if trades:
        start_price = _safe_float(trades[0].get('openPrice'), 2500.0) or 2500.0
        end_price   = _safe_float(trades[-1].get('closePrice'), start_price) or start_price
    else:
        start_price, end_price = 2500.0, 2505.0

    span = abs(end_price - start_price)
    step_noise = max(span * 0.08, start_price * 0.0005, 0.0005)
    candles: list[dict[str, Any]] = []
    prev_close = start_price
    for i in range(n_candles):
        frac = (i + 1) / float(n_candles)
        wave = math.sin(i * 1.15) * step_noise * (1.0 - frac * 0.5)
        target = start_price + (end_price - start_price) * frac + wave
        if i == n_candles - 1:
            target = end_price
        op = prev_close
        cl = target
        wick = max(abs(cl - op) * 0.45, step_noise * 0.25)
        hi = max(op, cl) + wick
        lo = min(op, cl) - wick * 0.85
        candles.append({
            'time':  f'T-{n_candles - i:02d}',
            'open':  round(op, 5),
            'high':  round(hi, 5),
            'low':   round(lo, 5),
            'close': round(cl, 5),
        })
        prev_close = cl
    return candles


def _fetch_trades_ohlc(history: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Fetch OHLC candles for the last 5 trades via reels.chart.get_ohlc, with fallback."""
    recent = history[-5:] if history else []
    try:
        insta_str = str(INSTAGRAM_DIR)
        if insta_str not in sys.path:
            sys.path.insert(0, insta_str)
        from reels.chart import get_ohlc
        df = get_ohlc(recent)
        records = _normalize_ohlc_records(df)
        if records:
            return records
    except Exception as exc:
        logger.warning('reels.chart.get_ohlc unavailable (%s); using fallback OHLC', exc)
    return _fallback_synthetic_ohlc(recent)


def _monthly_pnl_fallback(daily_gain: list[list[Any]]) -> dict[str, float]:
    """Pure-Python fallback mirroring captions.monthly_pnl_from_daily (Python 3.9 safe)."""
    month_end: dict[str, float] = {}
    for item in daily_gain:
        ds  = item[0] if isinstance(item, (list, tuple)) else item.get('date', '')
        val = item[1] if isinstance(item, (list, tuple)) else item.get('value', 0)
        d = None
        for fmt in ('%m/%d/%Y', '%Y-%m-%d'):
            try:
                d = datetime.strptime(str(ds)[:10], fmt)
                break
            except ValueError:
                continue
        if d is None:
            continue
        month_end[d.strftime('%b %y')] = float(val)

    result: dict[str, float] = {}
    prev = 0.0
    for month, cum in month_end.items():
        base = 100.0 + prev
        result[month] = round(((100.0 + cum) / base - 1.0) * 100.0, 2) if base > 0 else 0.0
        prev = cum
    return result


def _weekly_gain_fallback(daily_gain: list[list[Any]]) -> float | None:
    """Pure-Python fallback mirroring captions.weekly_gain_from_daily (Python 3.9 safe)."""
    from datetime import timedelta
    today = date.today()
    last_monday = today - timedelta(days=today.weekday())
    pre_monday_cum: float | None = None
    latest_cum: float | None = None
    for item in daily_gain:
        ds  = item[0] if isinstance(item, (list, tuple)) else item.get('date', '')
        val = item[1] if isinstance(item, (list, tuple)) else item.get('value', 0)
        d = None
        for fmt in ('%m/%d/%Y', '%Y-%m-%d'):
            try:
                d = datetime.strptime(str(ds)[:10], fmt).date()
                break
            except ValueError:
                continue
        if d is None:
            continue
        if d < last_monday:
            pre_monday_cum = float(val)
        elif d <= today:
            latest_cum = float(val)
    if pre_monday_cum is None or latest_cum is None:
        return None
    base = 100.0 + pre_monday_cum
    if base <= 0:
        return None
    return round(((100.0 + latest_cum) / base - 1.0) * 100.0, 2)


def _compute_monthly_pnl(daily_gain: list[list[Any]]) -> dict[str, float]:
    """Compute monthly P&L dict via captions.monthly_pnl_from_daily."""
    if not daily_gain:
        return {}
    try:
        insta_str = str(INSTAGRAM_DIR)
        if insta_str not in sys.path:
            sys.path.insert(0, insta_str)
        from captions import monthly_pnl_from_daily
        raw = monthly_pnl_from_daily(daily_gain)
        return {str(k): round(_safe_float(v), 2) for k, v in raw.items()}
    except Exception:
        return _monthly_pnl_fallback(daily_gain)


def _compute_weekly_gain(daily_gain: list[list[Any]]) -> float | None:
    if not daily_gain:
        return None
    try:
        insta_str = str(INSTAGRAM_DIR)
        if insta_str not in sys.path:
            sys.path.insert(0, insta_str)
        from captions import weekly_gain_from_daily
        val = weekly_gain_from_daily(daily_gain)
        return round(float(val), 2) if val is not None else None
    except Exception:
        return _weekly_gain_fallback(daily_gain)


def _sanitize_edu(edu_type: str | None, edu_content: dict[str, Any] | None) -> dict[str, Any] | None:
    if not edu_content:
        return None
    et = edu_type if edu_type in ('risk', 'pairs', 'setup') else 'risk'
    payload: dict[str, Any] = {'eduType': et}
    str_keys = (
        'rule_num', 'title', 'body', 'example_rr', 'tag',
        'pair', 'full_name', 'best_session', 'avg_spread',
        'volatility', 'my_edge', 'direction', 'setup_type',
        'timeframe', 'rr',
    )
    num_keys = ('example_account', 'example_risk', 'example_target')

    for k in str_keys:
        if edu_content.get(k) is not None:
            payload[k] = str(edu_content[k])
    for k in num_keys:
        if edu_content.get(k) is not None:
            payload[k] = _safe_float(edu_content[k])

    steps = edu_content.get('steps')
    if isinstance(steps, (list, tuple)) and steps:
        norm_steps = []
        for s in steps:
            if isinstance(s, (list, tuple)) and len(s) >= 2:
                norm_steps.append([str(s[0]), str(s[1])])
            elif isinstance(s, dict):
                norm_steps.append({
                    'title':  _safe_str(s.get('title'), ''),
                    'detail': _safe_str(s.get('detail', s.get('desc', '')), ''),
                })
        if norm_steps:
            payload['steps'] = norm_steps
    return payload


def build_reel_payload(
    post_type: str,
    data: dict[str, Any],
    recovery_day: int = 0,
    weekly_gain: float | None = None,
    edu_type: str | None = None,
    edu_content: dict[str, Any] | None = None,
    milestone_label: str | None = None,
    ohlc: Any = None,
    *,
    lang: str = 'en',
    show_safe_zone: bool = False,
    camera_preset: str = 'cinematic',
) -> dict[str, Any]:
    """Build a JSON-serializable payload strictly matching `studio-3d/src/types/reelProps.ts`."""
    if post_type not in VALID_REEL_TYPES:
        raise ValueError(
            f'Unsupported reel post_type: {post_type!r}. '
            f'Expected one of: {sorted(VALID_REEL_TYPES)}'
        )

    snap = data or {}
    account     = _sanitize_account(snap.get('account'))
    open_trades = _sanitize_open_trades(snap.get('openTrades'))
    history     = _sanitize_history(snap.get('history'))
    daily_gain  = _sanitize_daily_gain(snap.get('dailyGain'))

    # Monthly P&L via captions.monthly_pnl_from_daily (required for monthly, useful for all)
    monthly_pnl = _compute_monthly_pnl(daily_gain)

    # Weekly gain computation when not explicitly supplied
    resolved_weekly_gain = weekly_gain
    if resolved_weekly_gain is None and post_type == 'weekly':
        resolved_weekly_gain = _compute_weekly_gain(daily_gain)

    # OHLC candles for trades reels (or when explicitly supplied)
    if ohlc is not None:
        ohlc_records = _normalize_ohlc_records(ohlc)
    elif post_type == 'trades':
        ohlc_records = _fetch_trades_ohlc(history)
    else:
        ohlc_records = []

    norm_lang = 'tamil' if lang == 'tamil' else 'en'
    norm_preset = camera_preset if camera_preset in ('cinematic', 'hero', 'desk') else 'cinematic'

    fetched_at = _safe_str(
        snap.get('fetchedAt'),
        datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
    )

    payload: dict[str, Any] = {
        'reelType':     post_type,
        'fetchedAt':    fetched_at,
        'asOfDate':     date.today().isoformat(),
        'lang':         norm_lang,
        'account':      account,
        'openTrades':   open_trades,
        'history':      history[-10:] if len(history) > 10 else history,
        'dailyGain':    daily_gain,
        'monthlyPnl':   monthly_pnl,
        'weeklyGain':   round(float(resolved_weekly_gain), 2) if resolved_weekly_gain is not None else None,
        'recoveryDay':  max(0, _safe_int(recovery_day, 0)),
        'ohlc':         ohlc_records,
        'showSafeZone': bool(show_safe_zone),
        'cameraPreset': norm_preset,
    }

    if milestone_label:
        payload['milestoneLabel'] = str(milestone_label)

    edu_payload = _sanitize_edu(edu_type, edu_content)
    if edu_payload is not None:
        payload['edu'] = edu_payload

    return payload


def _mux_audio_into_video(video_path: Path, audio_path: Path) -> None:
    """Mux an ambient audio track into a rendered MP4 in-place.

    Tries ffmpeg CLI first (stream copy for video, fast & lossless), then MoviePy.
    Logs a warning and preserves the silent video if neither tool is available.
    """
    if not audio_path.is_file():
        logger.warning('Audio track not found at %s; leaving video silent', audio_path)
        return

    tmp_out = video_path.with_suffix('.muxed.mp4')
    ffmpeg = shutil.which('ffmpeg')

    if ffmpeg:
        cmd = [
            ffmpeg, '-y',
            '-i', str(video_path),
            '-i', str(audio_path),
            '-map', '0:v:0',
            '-map', '1:a:0',
            '-c:v', 'copy',
            '-c:a', 'aac',
            '-filter:a', 'volume=0.18',
            '-shortest',
            str(tmp_out),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode == 0 and tmp_out.is_file() and tmp_out.stat().st_size > 0:
            tmp_out.replace(video_path)
            logger.info('Muxed audio via ffmpeg into %s', video_path.name)
            return
        tmp_out.unlink(missing_ok=True)
        logger.warning('ffmpeg audio mux failed (%s); trying moviepy', res.stderr.strip()[:200])

    try:
        from moviepy.editor import VideoFileClip
        insta_str = str(INSTAGRAM_DIR)
        if insta_str not in sys.path:
            sys.path.insert(0, insta_str)
        from reels.audio import build_audio_clip

        video = VideoFileClip(str(video_path))
        try:
            audio_clip = build_audio_clip(audio_path, video.duration)
            if audio_clip is not None:
                with_audio = video.set_audio(audio_clip)
                with_audio.write_videofile(
                    str(tmp_out),
                    codec='libx264',
                    audio_codec='aac',
                    preset='fast',
                    logger=None,
                    ffmpeg_params=['-pix_fmt', 'yuv420p'],
                )
                try:
                    audio_clip.close()
                except Exception:
                    pass
                if tmp_out.is_file() and tmp_out.stat().st_size > 0:
                    tmp_out.replace(video_path)
                    logger.info('Muxed audio via moviepy into %s', video_path.name)
        finally:
            video.close()
    except Exception as exc:
        tmp_out.unlink(missing_ok=True)
        logger.warning('Skipping audio mux (%s); keeping silent 3D video', exc)


def _resolve_timeout_s(timeout_s: int | None, default: int = DEFAULT_RENDER_TIMEOUT_S) -> int:
    """Resolve render timeout: explicit arg > REEL_3D_TIMEOUT_S env var > default."""
    if timeout_s is not None:
        return int(timeout_s)
    raw = os.environ.get('REEL_3D_TIMEOUT_S', '').strip()
    if raw:
        try:
            val = int(raw)
            if val > 0:
                return val
        except ValueError:
            pass
    return default


def _run_renderer_streaming(cmd: list[str], cwd: Path, timeout_s: int) -> tuple[int, str]:
    """Run render-reel.mjs streaming combined stdout/stderr live while buffering tail lines."""
    proc = subprocess.Popen(
        cmd,
        cwd=str(cwd),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    tail: collections.deque[str] = collections.deque(maxlen=40)

    def _drain() -> None:
        if proc.stdout is None:
            return
        for line in proc.stdout:
            tail.append(line)
            sys.stdout.write(line)
            sys.stdout.flush()

    reader = threading.Thread(target=_drain, daemon=True)
    reader.start()
    try:
        returncode = proc.wait(timeout=timeout_s)
    except subprocess.TimeoutExpired:
        proc.kill()
        reader.join(timeout=5)
        raise
    reader.join(timeout=5)
    return returncode, ''.join(tail).strip()


def render_3d_reel(
    post_type: str,
    data: dict[str, Any],
    out_path: str | Path,
    thumb_path: str | Path,
    *,
    recovery_day: int = 0,
    weekly_gain: float | None = None,
    edu_type: str | None = None,
    edu_content: dict[str, Any] | None = None,
    milestone_label: str | None = None,
    ohlc: Any = None,
    lang: str = 'en',
    audio_path: str | Path | None = None,
    gl: str | None = None,
    timeout_s: int | None = None,
) -> tuple[Path, Path]:
    """Render a real 3D MP4 reel and matching 1080x1920 3D thumbnail via Remotion.

    Streams `render-reel.mjs` progress live to stdout and defaults to a 1200s (20 min)
    timeout configurable via `REEL_3D_TIMEOUT_S`.
    Returns `(out_path, thumb_path)`.
    """
    node_bin = _find_node_binary()
    if not is_3d_engine_available() or node_bin is None:
        raise RuntimeError(
            '3D studio engine unavailable (requires node, studio-3d/scripts/render-reel.mjs, '
            'and studio-3d/node_modules).'
        )

    out_p   = Path(out_path).resolve()
    thumb_p = Path(thumb_path).resolve()
    out_p.parent.mkdir(parents=True, exist_ok=True)
    thumb_p.parent.mkdir(parents=True, exist_ok=True)
    effective_timeout = _resolve_timeout_s(timeout_s, DEFAULT_RENDER_TIMEOUT_S)

    payload = build_reel_payload(
        post_type=post_type,
        data=data,
        recovery_day=recovery_day,
        weekly_gain=weekly_gain,
        edu_type=edu_type,
        edu_content=edu_content,
        milestone_label=milestone_label,
        ohlc=ohlc,
        lang=lang,
    )

    tmp_props: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode='w', suffix='.json', prefix=f'reel-{post_type}-', delete=False, encoding='utf-8'
        ) as fh:
            json.dump(payload, fh, indent=2)
            tmp_props = Path(fh.name)

        cmd = [
            node_bin,
            str(RENDER_SCRIPT),
            '--type', post_type,
            '--props', str(tmp_props),
            '--out', str(out_p),
            '--thumb', str(thumb_p),
        ]
        resolved_gl = (gl or os.environ.get('REMOTION_GL', '')).strip()
        if resolved_gl:
            cmd.extend(['--gl', resolved_gl])

        logger.info('Invoking 3D studio renderer (timeout=%ds): %s', effective_timeout, ' '.join(cmd))
        returncode, output_tail = _run_renderer_streaming(
            cmd, cwd=STUDIO_3D_DIR, timeout_s=effective_timeout
        )
        if returncode != 0:
            err_tail = output_tail[-800:]
            raise RuntimeError(
                f'render-reel.mjs failed (exit {returncode}) for type={post_type}: {err_tail}'
            )

        if not out_p.is_file() or out_p.stat().st_size == 0:
            raise RuntimeError(f'3D renderer did not produce video file: {out_p}')
        if not thumb_p.is_file() or thumb_p.stat().st_size == 0:
            raise RuntimeError(f'3D renderer did not produce thumbnail file: {thumb_p}')

        if audio_path is not None:
            _mux_audio_into_video(out_p, Path(audio_path))

        return out_p, thumb_p
    finally:
        if tmp_props is not None:
            tmp_props.unlink(missing_ok=True)


def render_3d_still(
    post_type: str,
    data: dict[str, Any],
    thumb_path: str | Path,
    *,
    recovery_day: int = 0,
    weekly_gain: float | None = None,
    edu_type: str | None = None,
    edu_content: dict[str, Any] | None = None,
    milestone_label: str | None = None,
    ohlc: Any = None,
    lang: str = 'en',
    gl: str | None = None,
    timeout_s: int | None = None,
) -> Path:
    """Render ONLY a 1080x1920 3D JPEG still via `render-reel.mjs --still-only`."""
    node_bin = _find_node_binary()
    if not is_3d_engine_available() or node_bin is None:
        raise RuntimeError(
            '3D studio engine unavailable (requires node, studio-3d/scripts/render-reel.mjs, '
            'and studio-3d/node_modules).'
        )

    thumb_p = Path(thumb_path).resolve()
    thumb_p.parent.mkdir(parents=True, exist_ok=True)
    effective_timeout = _resolve_timeout_s(timeout_s, DEFAULT_STILL_TIMEOUT_S)

    payload = build_reel_payload(
        post_type=post_type,
        data=data,
        recovery_day=recovery_day,
        weekly_gain=weekly_gain,
        edu_type=edu_type,
        edu_content=edu_content,
        milestone_label=milestone_label,
        ohlc=ohlc,
        lang=lang,
    )

    tmp_props: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode='w', suffix='.json', prefix=f'still-{post_type}-', delete=False, encoding='utf-8'
        ) as fh:
            json.dump(payload, fh, indent=2)
            tmp_props = Path(fh.name)

        cmd = [
            node_bin,
            str(RENDER_SCRIPT),
            '--type', post_type,
            '--props', str(tmp_props),
            '--thumb', str(thumb_p),
            '--still-only',
        ]
        resolved_gl = (gl or os.environ.get('REMOTION_GL', '')).strip()
        if resolved_gl:
            cmd.extend(['--gl', resolved_gl])

        returncode, output_tail = _run_renderer_streaming(
            cmd, cwd=STUDIO_3D_DIR, timeout_s=effective_timeout
        )
        if returncode != 0:
            err_tail = output_tail[-800:]
            raise RuntimeError(
                f'render-reel.mjs --still-only failed (exit {returncode}): {err_tail}'
            )
        if not thumb_p.is_file() or thumb_p.stat().st_size == 0:
            raise RuntimeError(f'3D renderer did not produce still file: {thumb_p}')
        return thumb_p
    finally:
        if tmp_props is not None:
            tmp_props.unlink(missing_ok=True)
