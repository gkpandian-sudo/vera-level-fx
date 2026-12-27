"""Unit tests for instagram/reels/engine_3d.py, run_reel.py 3D/2D fallback, and pipeline routing."""
from __future__ import annotations

import json
import os
import sys
import tempfile
import types as pytypes
from pathlib import Path
from unittest.mock import MagicMock, patch

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'instagram'))

from edu_content import PAIRS, RISK_RULES, SETUPS
from reels import engine_3d


def _maybe_captions_stub() -> dict[str, pytypes.ModuleType]:
    """Provide a stub `captions` module ONLY on Python <3.10 where captions.py uses PEP 604."""
    try:
        import captions  # noqa: F401
        return {}
    except TypeError:
        mod = pytypes.ModuleType('captions')
        mod.weekly = lambda *a, **kw: 'Weekly caption'
        mod.monthly = lambda *a, **kw: 'Monthly caption'
        mod.trust = lambda *a, **kw: 'Trust caption'
        mod.daily_status = lambda *a, **kw: 'Daily caption'
        mod.transparency = lambda *a, **kw: 'Transparency caption'
        mod.recovery_plan = lambda *a, **kw: 'Recovery caption'
        mod.edu = lambda *a, **kw: 'Edu caption'
        mod.broker = lambda *a, **kw: 'Broker caption'
        mod.ib_signup = lambda *a, **kw: 'Signup caption'
        mod.milestone = lambda *a, **kw: 'Milestone caption'
        mod.trades = lambda *a, **kw: 'Trades caption'
        mod.monthly_pnl_from_daily = engine_3d._monthly_pnl_fallback
        mod.weekly_gain_from_daily = engine_3d._weekly_gain_fallback
        return {'captions': mod}


SAMPLE_SNAPSHOT = {
    'fetchedAt': '2026-12-27T00:59:41Z',
    'account': {
        'id': 12044019,
        'name': 'Vera Level',
        'balance': 872.19,
        'equity': 476.24,
        'gain': -99.35,
        'daily': -1.61,
        'monthly': -38.86,
        'drawdown': 99.89,
        'profitFactor': 0.79,
        'pips': 37914.8,
        'trades': 968,
        'winRate': 90.0,
        'todayDaily': 0.0,
        'todayProfit': 0.37,
        'server': {'name': 'IC'},
    },
    'openTrades': [
        {
            'openTime': '11/12/2026 17:10',
            'symbol': 'AUDCAD',
            'action': 'Buy',
            'sizing': {'type': 'lots', 'value': '0.01'},
            'openPrice': 0.9709,
            'profit': -25.53,
            'pips': -366.2,
        }
    ],
    'history': [
        {
            'openTime': '12/23/2026 23:16',
            'closeTime': '12/23/2026 23:28',
            'symbol': 'XAUUSD',
            'action': 'Buy',
            'sizing': {'type': 'lots', 'value': '0.01'},
            'openPrice': 3621.90,
            'closePrice': 3624.03,
            'pips': 213,
            'profit': 2.05,
            'commission': -0.08,
        },
        {
            'openTime': '12/24/2026 01:02',
            'closeTime': '12/24/2026 01:07',
            'symbol': 'XAUUSD',
            'action': 'Buy',
            'sizing': {'type': 'lots', 'value': '0.01'},
            'openPrice': 3622.45,
            'closePrice': 3624.42,
            'pips': 197,
            'profit': 1.89,
            'commission': -0.08,
        },
    ],
    'dailyGain': [
        ['10/30/2026', -99.70, 5.0],
        ['11/30/2026', -99.51, 116.24],
        ['12/24/2026', -99.35, 0.37],
    ],
}


def test_is_3d_engine_available_true_when_all_present():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        script = root / 'scripts' / 'render-reel.mjs'
        script.parent.mkdir(parents=True)
        script.write_text('// stub')
        nm = root / 'node_modules'
        nm.mkdir()

        with patch.object(engine_3d, '_find_node_binary', return_value='/usr/bin/node'), \
             patch.object(engine_3d, 'RENDER_SCRIPT', script), \
             patch.object(engine_3d, 'NODE_MODULES_DIR', nm):
            assert engine_3d.is_3d_engine_available() is True


def test_is_3d_engine_available_false_when_missing_components():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        script = root / 'scripts' / 'render-reel.mjs'
        script.parent.mkdir(parents=True)
        script.write_text('// stub')
        nm = root / 'node_modules'
        nm.mkdir()

        # Missing node binary
        with patch.object(engine_3d, '_find_node_binary', return_value=None), \
             patch.object(engine_3d, 'RENDER_SCRIPT', script), \
             patch.object(engine_3d, 'NODE_MODULES_DIR', nm):
            assert engine_3d.is_3d_engine_available() is False

        # Missing render-reel.mjs
        with patch.object(engine_3d, '_find_node_binary', return_value='/usr/bin/node'), \
             patch.object(engine_3d, 'RENDER_SCRIPT', root / 'missing.mjs'), \
             patch.object(engine_3d, 'NODE_MODULES_DIR', nm):
            assert engine_3d.is_3d_engine_available() is False

        # Missing node_modules
        with patch.object(engine_3d, '_find_node_binary', return_value='/usr/bin/node'), \
             patch.object(engine_3d, 'RENDER_SCRIPT', script), \
             patch.object(engine_3d, 'NODE_MODULES_DIR', root / 'no_modules'):
            assert engine_3d.is_3d_engine_available() is False


def test_build_reel_payload_all_11_types():
    snapshot_path = ROOT / 'data' / 'vera-snapshot.json'
    real_snap = json.loads(snapshot_path.read_text()) if snapshot_path.is_file() else SAMPLE_SNAPSHOT

    for post_type in sorted(engine_3d.VALID_REEL_TYPES):
        payload = engine_3d.build_reel_payload(
            post_type=post_type,
            data=real_snap,
            recovery_day=42,
            weekly_gain=3.17 if post_type == 'weekly' else None,
            edu_type='risk' if post_type == 'edu' else None,
            edu_content=RISK_RULES[0] if post_type == 'edu' else None,
            milestone_label='1,000 Verified Trades' if post_type == 'milestone' else None,
            lang='hindi' if post_type == 'broker' else 'en',
        )
        # Must round-trip cleanly as JSON
        encoded = json.dumps(payload)
        decoded = json.loads(encoded)
        assert decoded['reelType'] == post_type
        assert decoded['lang'] in ('en', 'tamil')
        assert isinstance(decoded['account']['balance'], (int, float))
        assert isinstance(decoded['account']['gain'], (int, float))
        assert decoded['recoveryDay'] == 42

        if post_type == 'milestone':
            assert decoded['milestoneLabel'] == '1,000 Verified Trades'
        else:
            assert 'milestoneLabel' not in decoded

        if post_type == 'edu':
            assert decoded['edu']['eduType'] == 'risk'
            assert decoded['edu']['rule_num'] == '01'
        else:
            assert 'edu' not in decoded


def test_build_reel_payload_monthly_computes_monthly_pnl():
    payload = engine_3d.build_reel_payload('monthly', SAMPLE_SNAPSHOT)
    assert set(payload['monthlyPnl'].keys()) == {'Oct 26', 'Nov 26', 'Dec 26'}
    # Verify exact time-weighted formula matches captions.monthly_pnl_from_daily
    assert abs(payload['monthlyPnl']['Oct 26'] - (-99.70)) < 0.05
    assert payload['monthlyPnl']['Nov 26'] > 0
    assert payload['monthlyPnl']['Dec 26'] > 0
    try:
        from captions import monthly_pnl_from_daily
        expected = monthly_pnl_from_daily(SAMPLE_SNAPSHOT['dailyGain'])
        for k, v in expected.items():
            assert abs(payload['monthlyPnl'][k] - round(v, 2)) < 0.02
    except TypeError:
        pass  # Python 3.9 fallback already verified above


def test_build_reel_payload_trades_includes_ohlc_candles():
    # Explicit OHLC list
    custom_ohlc = [
        {'time': '12/23 23:00', 'open': 3620.0, 'high': 3622.5, 'low': 3619.2, 'close': 3621.8},
        {'time': '12/23 23:05', 'open': 3621.8, 'high': 3624.0, 'low': 3621.0, 'close': 3623.9},
    ]
    payload = engine_3d.build_reel_payload('trades', SAMPLE_SNAPSHOT, ohlc=custom_ohlc)
    assert len(payload['ohlc']) == 2
    assert payload['ohlc'][0]['open'] == 3620.0

    # Auto OHLC fallback when reels.chart.get_ohlc raises (e.g., no pandas/yfinance)
    with patch.object(engine_3d, '_fetch_trades_ohlc', wraps=engine_3d._fetch_trades_ohlc):
        fallback_payload = engine_3d.build_reel_payload('trades', SAMPLE_SNAPSHOT)
    assert len(fallback_payload['ohlc']) >= 10
    for candle in fallback_payload['ohlc']:
        assert set(candle.keys()) >= {'time', 'open', 'high', 'low', 'close'}
        assert candle['high'] >= max(candle['open'], candle['close'])
        assert candle['low'] <= min(candle['open'], candle['close'])


def test_build_reel_payload_history_newest_first_sorted_chronologically():
    # Simulate live Myfxbook newest-first order (12 trades, index 0 is newest)
    newest_first = [
        {
            'openTime': f'12/{24 - i:02d}/2026 01:00',
            'closeTime': f'12/{24 - i:02d}/2026 01:15',
            'symbol': 'XAUUSD',
            'action': 'Buy',
            'openPrice': 3620.0 + i,
            'closePrice': 3622.0 + i,
            'profit': 2.0,
            'pips': 20,
            'commission': -0.08,
        }
        for i in range(12)
    ]
    snap = {**SAMPLE_SNAPSHOT, 'history': newest_first}
    captured_ohlc_input = []

    def spy_ohlc(hist):
        captured_ohlc_input.extend(hist[-5:])
        return engine_3d._fallback_synthetic_ohlc(hist[-5:])

    with patch.object(engine_3d, '_fetch_trades_ohlc', side_effect=spy_ohlc):
        payload = engine_3d.build_reel_payload('trades', snap)

    # payload['history'] keeps the 10 most recent trades in ascending chronological order
    assert len(payload['history']) == 10
    assert payload['history'][0]['closeTime'] == '12/15/2026 01:15'
    assert payload['history'][-1]['closeTime'] == '12/24/2026 01:15'
    # The 5 trades passed to OHLC must be the 5 NEWEST trades (12/20 .. 12/24)
    assert [t['closeTime'] for t in captured_ohlc_input] == [
        '12/20/2026 01:15',
        '12/21/2026 01:15',
        '12/22/2026 01:15',
        '12/23/2026 01:15',
        '12/24/2026 01:15',
    ]

    # Also verify live vera-snapshot.json selects the newest 12/24/2026 trades last
    snap_path = ROOT / 'data' / 'vera-snapshot.json'
    if snap_path.is_file():
        real_snap = json.loads(snap_path.read_text())
        real_payload = engine_3d.build_reel_payload('trades', real_snap)
        assert real_payload['history'][-1]['closeTime'].startswith('12/24/2026')
        assert real_payload['history'][-5]['closeTime'].startswith('12/23/2026')


def test_build_reel_payload_edu_all_three_subtypes():
    p_risk = engine_3d.build_reel_payload('edu', SAMPLE_SNAPSHOT, edu_type='risk', edu_content=RISK_RULES[0])
    assert p_risk['edu']['eduType'] == 'risk'
    assert p_risk['edu']['title'] == RISK_RULES[0]['title']

    p_pairs = engine_3d.build_reel_payload('edu', SAMPLE_SNAPSHOT, edu_type='pairs', edu_content=PAIRS[0])
    assert p_pairs['edu']['eduType'] == 'pairs'
    assert p_pairs['edu']['pair'] == PAIRS[0]['pair']

    p_setup = engine_3d.build_reel_payload('edu', SAMPLE_SNAPSHOT, edu_type='setup', edu_content=SETUPS[0])
    assert p_setup['edu']['eduType'] == 'setup'
    assert len(p_setup['edu']['steps']) >= 3
    assert isinstance(p_setup['edu']['steps'][0], list)


def test_build_reel_payload_invalid_type_raises():
    try:
        engine_3d.build_reel_payload('nonexistent', SAMPLE_SNAPSHOT)
        assert False, 'Expected ValueError for unsupported reel type'
    except ValueError as exc:
        assert 'nonexistent' in str(exc)


def _make_fake_popen(on_spawn):
    """Build a Popen mock that streams lines from stdout and honors wait(timeout=...)."""
    def _factory(cmd, **kwargs):
        lines, returncode = on_spawn(cmd, **kwargs)
        proc = MagicMock()
        proc.stdout = iter(lines)
        proc.wait.return_value = returncode
        return proc
    return _factory


def test_render_3d_reel_invokes_node_and_returns_paths():
    captured_cmd = []
    captured_props_path = []
    captured_timeout = []

    def fake_spawn(cmd, **kwargs):
        captured_cmd.extend(cmd)
        props_idx = cmd.index('--props') + 1
        out_idx = cmd.index('--out') + 1
        thumb_idx = cmd.index('--thumb') + 1
        props_file = Path(cmd[props_idx])
        captured_props_path.append(props_file)

        # Verify temp props file exists and has valid JSON during subprocess run
        loaded = json.loads(props_file.read_text(encoding='utf-8'))
        assert loaded['reelType'] == 'daily'
        assert loaded['account']['id'] == 12044019

        Path(cmd[out_idx]).write_bytes(b'\x00\x00\x00\x20ftypisom-3d-reel')
        Path(cmd[thumb_idx]).write_bytes(b'\xff\xd8\xff\xe0-fake-jpeg')
        return ['[studio-3d] Video progress: 50% (10.0s)\n', '[studio-3d] Video progress: 100% (20.0s)\n'], 0

    def fake_popen(cmd, **kwargs):
        lines, rc = fake_spawn(cmd, **kwargs)
        proc = MagicMock()
        proc.stdout = iter(lines)
        def _wait(timeout=None):
            captured_timeout.append(timeout)
            return rc
        proc.wait.side_effect = _wait
        return proc

    with tempfile.TemporaryDirectory() as tmp:
        out_mp4 = Path(tmp) / 'daily.mp4'
        out_jpg = Path(tmp) / 'daily-thumb.jpg'
        with patch.dict(os.environ, {}, clear=False), \
             patch.object(engine_3d, 'is_3d_engine_available', return_value=True), \
             patch.object(engine_3d, '_find_node_binary', return_value='/usr/local/bin/node'), \
             patch('reels.engine_3d.subprocess.Popen', side_effect=fake_popen):
            os.environ.pop('REEL_3D_TIMEOUT_S', None)
            vid, thumb = engine_3d.render_3d_reel(
                'daily', SAMPLE_SNAPSHOT, out_mp4, out_jpg, gl='swangle'
            )

        assert vid == out_mp4.resolve()
        assert thumb == out_jpg.resolve()
        assert vid.is_file() and thumb.is_file()
        assert '--type' in captured_cmd and 'daily' in captured_cmd
        assert '--gl' in captured_cmd and 'swangle' in captured_cmd
        assert captured_timeout == [1200]
        # Temp props JSON must be deleted after render
        assert not captured_props_path[0].exists()


def test_render_3d_reel_respects_timeout_env_override():
    seen_timeout = []

    def fake_popen(cmd, **kwargs):
        out_idx = cmd.index('--out') + 1
        thumb_idx = cmd.index('--thumb') + 1
        Path(cmd[out_idx]).write_bytes(b'mp4')
        Path(cmd[thumb_idx]).write_bytes(b'jpg')
        proc = MagicMock()
        proc.stdout = iter(['[studio-3d] ok\n'])
        def _wait(timeout=None):
            seen_timeout.append(timeout)
            return 0
        proc.wait.side_effect = _wait
        return proc

    with tempfile.TemporaryDirectory() as tmp:
        out_mp4 = Path(tmp) / 'trades.mp4'
        out_jpg = Path(tmp) / 'trades.jpg'
        with patch.dict(os.environ, {'REEL_3D_TIMEOUT_S': '1500'}, clear=False), \
             patch.object(engine_3d, 'is_3d_engine_available', return_value=True), \
             patch.object(engine_3d, '_find_node_binary', return_value='/usr/local/bin/node'), \
             patch('reels.engine_3d.subprocess.Popen', side_effect=fake_popen):
            engine_3d.render_3d_reel('trades', SAMPLE_SNAPSHOT, out_mp4, out_jpg)
        assert seen_timeout == [1500]


def test_render_3d_reel_raises_on_nonzero_exit():
    with tempfile.TemporaryDirectory() as tmp:
        out_mp4 = Path(tmp) / 'fail.mp4'
        out_jpg = Path(tmp) / 'fail.jpg'
        fake_popen = _make_fake_popen(lambda cmd, **kw: (['WebGL context lost\n'], 1))
        with patch.object(engine_3d, 'is_3d_engine_available', return_value=True), \
             patch.object(engine_3d, '_find_node_binary', return_value='/usr/local/bin/node'), \
             patch('reels.engine_3d.subprocess.Popen', side_effect=fake_popen):
            try:
                engine_3d.render_3d_reel('trust', SAMPLE_SNAPSHOT, out_mp4, out_jpg)
                assert False, 'Expected RuntimeError on nonzero exit'
            except RuntimeError as exc:
                assert 'WebGL context lost' in str(exc)


def test_render_3d_still_invokes_still_only_flag():
    captured_cmd = []

    def fake_spawn(cmd, **kwargs):
        captured_cmd.extend(cmd)
        thumb_idx = cmd.index('--thumb') + 1
        Path(cmd[thumb_idx]).write_bytes(b'\xff\xd8\xff\xe0-still-jpg')
        return ['[studio-3d] Still written\n'], 0

    with tempfile.TemporaryDirectory() as tmp:
        still = Path(tmp) / 'trust-still.jpg'
        with patch.object(engine_3d, 'is_3d_engine_available', return_value=True), \
             patch.object(engine_3d, '_find_node_binary', return_value='/usr/local/bin/node'), \
             patch('reels.engine_3d.subprocess.Popen', side_effect=_make_fake_popen(fake_spawn)):
            out = engine_3d.render_3d_still('trust', SAMPLE_SNAPSHOT, still)

        assert out == still.resolve()
        assert '--still-only' in captured_cmd
        assert '--out' not in captured_cmd


def test_run_reel_3d_default_and_dry_run_skips_publish():
    import run_reel

    def fake_render_3d(**kwargs):
        Path(kwargs['out_path']).write_bytes(b'mp4-bytes')
        Path(kwargs['thumb_path']).write_bytes(b'jpg-bytes')
        return Path(kwargs['out_path']), Path(kwargs['thumb_path'])

    with tempfile.TemporaryDirectory() as tmp:
        env = {'POST_TYPE': 'daily', 'REEL_ENGINE': '3d', 'DRY_RUN': '1'}
        with patch.dict(os.environ, env, clear=True), \
             patch.dict(sys.modules, _maybe_captions_stub()), \
             patch.object(run_reel, 'REEL_DIR', Path(tmp)), \
             patch.object(run_reel, 'load_data', return_value=SAMPLE_SNAPSHOT), \
             patch('reels.engine_3d.is_3d_engine_available', return_value=True), \
             patch('reels.engine_3d.render_3d_reel', side_effect=fake_render_3d) as mock_3d, \
             patch.object(run_reel, '_render_2d_fallback') as mock_2d, \
             patch.object(run_reel, 'commit_and_push') as mock_git:
            run_reel.main()

        mock_3d.assert_called_once()
        mock_2d.assert_not_called()
        mock_git.assert_not_called()


def test_run_reel_falls_back_to_2d_when_3d_fails():
    import run_reel

    def fake_2d(post_type, data, out_path, thumb_path, audio_path, **kwargs):
        Path(out_path).write_bytes(b'2d-mp4')
        Path(thumb_path).write_bytes(b'2d-jpg')
        return Path(out_path), Path(thumb_path)

    with tempfile.TemporaryDirectory() as tmp:
        env = {'POST_TYPE': 'weekly', 'REEL_ENGINE': '3d', 'DRY_RUN': '1'}
        with patch.dict(os.environ, env, clear=True), \
             patch.dict(sys.modules, _maybe_captions_stub()), \
             patch.object(run_reel, 'REEL_DIR', Path(tmp)), \
             patch.object(run_reel, 'load_data', return_value=SAMPLE_SNAPSHOT), \
             patch('reels.engine_3d.is_3d_engine_available', return_value=True), \
             patch('reels.engine_3d.render_3d_reel', side_effect=RuntimeError('chromium crash')), \
             patch.object(run_reel, '_render_2d_fallback', side_effect=fake_2d) as mock_2d, \
             patch.object(run_reel, 'commit_and_push') as mock_git:
            run_reel.main()

        mock_2d.assert_called_once()
        mock_git.assert_not_called()


def test_run_reel_respects_reel_engine_2d():
    import run_reel

    def fake_2d(post_type, data, out_path, thumb_path, audio_path, **kwargs):
        Path(out_path).write_bytes(b'2d-mp4')
        Path(thumb_path).write_bytes(b'2d-jpg')
        return Path(out_path), Path(thumb_path)

    with tempfile.TemporaryDirectory() as tmp:
        env = {'POST_TYPE': 'trust', 'REEL_ENGINE': '2d', 'DRY_RUN': '1'}
        with patch.dict(os.environ, env, clear=True), \
             patch.dict(sys.modules, _maybe_captions_stub()), \
             patch.object(run_reel, 'REEL_DIR', Path(tmp)), \
             patch.object(run_reel, 'load_data', return_value=SAMPLE_SNAPSHOT), \
             patch('reels.engine_3d.is_3d_engine_available', return_value=True), \
             patch('reels.engine_3d.render_3d_reel') as mock_3d, \
             patch.object(run_reel, '_render_2d_fallback', side_effect=fake_2d) as mock_2d:
            run_reel.main()

        mock_3d.assert_not_called()
        mock_2d.assert_called_once()
