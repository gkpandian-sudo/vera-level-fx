"""
Entry point for the Instagram Reels automation workflow.

Env vars:
  POST_TYPE         — daily|weekly|monthly|trust|edu|transparency|recovery-plan|
                      broker|signup|milestone|trades (default weekly)
  POST_LANG         — en|tamil (default en)
  REEL_ENGINE       — 3d|2d (default 3d; auto-falls back to 2d if 3D studio unavailable/fails)
  DRY_RUN           — 1|true to render locally without git commit/push or IG publish
  RECOVERY_START    — YYYY-MM-DD (repo secret, optional)
  MILESTONE_LABEL   — custom milestone string (for POST_TYPE=milestone)
  IG_USER_ID        — Instagram Business account numeric ID (not required when DRY_RUN=1)
  META_ACCESS_TOKEN — long-lived Page Access Token (not required when DRY_RUN=1)
  GITHUB_TOKEN      — automatically provided
  GITHUB_REPOSITORY — automatically provided (owner/repo)
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from datetime import date, datetime
from pathlib import Path

ROOT         = Path(__file__).resolve().parent.parent
DATA_FILE    = ROOT / 'data' / 'vera-snapshot.json'
COUNTER_FILE = ROOT / 'data' / 'edu-counter.json'
REEL_DIR     = ROOT / 'instagram' / 'reels'

_TRUTHY = {'1', 'true', 'yes', 'on'}


def _is_dry_run() -> bool:
    return os.environ.get('DRY_RUN', '').strip().lower() in _TRUTHY


def _read_edu_counter_local() -> int:
    try:
        return int(json.loads(COUNTER_FILE.read_text()).get('index', 0))
    except Exception:
        return 0


def load_data() -> dict:
    with open(DATA_FILE) as f:
        d = json.load(f)
    account = d.get('account', {})

    # Patch winRate/trades from known baseline when snapshot has None/0
    known_file = ROOT / 'data' / 'known-trades.json'
    if known_file.exists():
        known = json.loads(known_file.read_text())
        if not account.get('winRate'):
            account['winRate'] = float(known.get('winRate', 0))
        if not account.get('trades'):
            account['trades'] = int(known.get('trades', 0))

    # Compute todayDaily from dailyGain when not stored by fetch_snapshot.py
    if 'todayDaily' not in account:
        dg = d.get('dailyGain', [])
        if len(dg) >= 2:
            account['todayDaily']  = round(dg[-1][1] - dg[-2][1], 2)
            account['todayProfit'] = dg[-1][2]
        elif len(dg) == 1:
            account['todayDaily']  = round(dg[-1][1], 2)
            account['todayProfit'] = dg[-1][2]

    return d


def commit_and_push(*paths: Path) -> list:
    """Commit one or more files and return their raw GitHub URLs."""
    repo   = os.environ.get('GITHUB_REPOSITORY', '')
    branch = 'master'

    cmds = [
        ['git', 'config', 'user.email', 'github-actions[bot]@users.noreply.github.com'],
        ['git', 'config', 'user.name',  'github-actions[bot]'],
        ['git', 'add'] + [str(p) for p in paths],
        ['git', 'commit', '-m', f'auto: instagram reel {date.today()} [skip ci]'],
        ['git', 'pull',   '--rebase', 'origin', branch],
        ['git', 'push',   'origin', branch],
    ]
    for cmd in cmds:
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        if r.returncode != 0:
            if 'nothing to commit' in r.stdout or 'nothing to commit' in r.stderr:
                continue
            print(r.stderr, file=sys.stderr)
            raise RuntimeError(f'git command failed: {cmd[1]}')

    base = f'https://raw.githubusercontent.com/{repo}/{branch}'
    return [f'{base}/{p.relative_to(ROOT).as_posix()}' for p in paths]


def _render_2d_fallback(
    post_type: str,
    data: dict,
    out_path: Path,
    thumb_path: Path,
    audio_path: Path | None,
    *,
    recovery_day: int = 0,
    weekly_gain: float | None = None,
    edu_type: str | None = None,
    edu_content: dict | None = None,
    milestone_label: str | None = None,
) -> tuple[Path, Path]:
    """Legacy 2D PIL + MoviePy reel and thumbnail renderer."""
    from reels.scenes import (
        make_daily_reel, make_weekly_reel, make_trust_reel,
        make_monthly_reel, make_transparency_reel,
        make_recovery_plan_reel, make_edu_reel, make_broker_reel,
        make_signup_reel, make_milestone_reel, make_trades_reel,
        make_thumbnail,
    )
    from reels.render import render

    account = data.get('account', {})

    if post_type == 'daily':
        clips = make_daily_reel(data, recovery_day=recovery_day)
    elif post_type == 'weekly':
        clips = make_weekly_reel(data, recovery_day=recovery_day, weekly_gain=weekly_gain)
    elif post_type == 'monthly':
        clips = make_monthly_reel(data)
    elif post_type == 'transparency':
        clips = make_transparency_reel(data)
    elif post_type == 'recovery-plan':
        clips = make_recovery_plan_reel(
            recovery_day=recovery_day,
            balance=float(account.get('balance') or 0),
            pf=float(account.get('profitFactor') or 0),
        )
    elif post_type == 'edu':
        clips = make_edu_reel(edu_type or 'risk', edu_content or {})
    elif post_type == 'trust':
        clips = make_trust_reel(data)
    elif post_type == 'signup':
        clips = make_signup_reel()
    elif post_type == 'milestone':
        clips = make_milestone_reel(data, milestone_label or 'Milestone reached.')
    elif post_type == 'broker':
        clips = make_broker_reel()
    elif post_type == 'trades':
        clips = make_trades_reel(data)
    else:
        raise ValueError(f'Unknown POST_TYPE: {post_type!r}')

    # Cinematic transitions per post type; gaps beyond the list get 'dissolve'.
    _TRANSITION_BASE = {
        'daily':   ['zoom_punch', 'zoom_punch', 'dissolve', 'dissolve'],
        'weekly':  ['zoom_punch', 'zoom_punch', 'dissolve', 'dissolve'],
        'monthly': ['zoom_punch', 'zoom_punch', 'dissolve', 'dissolve'],
        'trust':   ['glitch', 'zoom_punch', 'dissolve', 'dissolve'],
        'edu':     ['zoom_punch', 'zoom_punch', 'dissolve', 'dissolve'],
        'broker':  ['zoom_punch', 'dissolve'],
        'trades':  ['dissolve'],
    }
    transitions = None
    base = _TRANSITION_BASE.get(post_type)
    if base is not None and len(clips) > 1:
        n_gaps = len(clips) - 1
        transitions = (base + ['dissolve'] * max(0, n_gaps - len(base)))[:n_gaps]

    render(clips, audio_path, str(out_path), transitions=transitions)
    thumb_img = make_thumbnail(
        post_type, data, recovery_day=recovery_day, weekly_gain=weekly_gain
    )
    thumb_img.save(str(thumb_path), 'JPEG', quality=92)
    return out_path, thumb_path


def main():
    sys.path.insert(0, str(ROOT))
    sys.path.insert(0, str(ROOT / 'instagram'))

    from reels.audio     import get_track
    from reels.engine_3d import is_3d_engine_available, render_3d_reel
    from captions        import (
        weekly, monthly, trust, daily_status,
        transparency, recovery_plan, edu as edu_caption,
        broker as broker_caption, ib_signup, milestone,
        trades as trades_caption,
        monthly_pnl_from_daily, weekly_gain_from_daily,
    )

    data        = load_data()
    account     = data.get('account', {})
    today       = date.today()
    post_type   = os.environ.get('POST_TYPE', 'weekly')
    lang        = os.environ.get('POST_LANG', 'en')
    reel_engine = os.environ.get('REEL_ENGINE', '3d').strip().lower() or '3d'
    dry_run     = _is_dry_run()

    if reel_engine not in ('3d', '2d'):
        print(f'  [warn] Unknown REEL_ENGINE={reel_engine!r}, defaulting to 3d')
        reel_engine = '3d'

    # Recovery day counter — shown whenever RECOVERY_START is set, regardless of current gain
    recovery_day = 0
    rs = os.environ.get('RECOVERY_START', '')
    if rs:
        try:
            _start       = datetime.strptime(rs, '%Y-%m-%d').date()
            recovery_day = max(1, (today - _start).days + 1)
        except Exception:
            pass

    print(
        f'Generating Reel: {post_type} ({today}) lang={lang} '
        f'recovery_day={recovery_day} engine={reel_engine} dry_run={dry_run}'
    )

    REEL_DIR.mkdir(parents=True, exist_ok=True)
    out_path   = REEL_DIR / f'{today.isoformat()}-{post_type}.mp4'
    thumb_path = REEL_DIR / f'{today.isoformat()}-{post_type}-thumb.jpg'

    weekly_gain = (
        weekly_gain_from_daily(data.get('dailyGain', []))
        if post_type == 'weekly' else None
    )

    # ── Build caption & per-type parameters (preserves all existing contracts) ──
    edu_type        = None
    edu_content     = None
    milestone_label = None
    next_edu_idx    = None

    if post_type == 'daily':
        caption = daily_status(
            account, data.get('openTrades', []),
            lang=lang, recovery_day=recovery_day,
        )

    elif post_type == 'weekly':
        caption = weekly(
            account, lang=lang, recovery_day=recovery_day, weekly_gain=weekly_gain,
        )

    elif post_type == 'monthly':
        monthly_pnl = monthly_pnl_from_daily(data.get('dailyGain', []))
        caption     = monthly(account, monthly_pnl, lang=lang)

    elif post_type == 'transparency':
        caption = transparency(account, lang=lang)

    elif post_type == 'recovery-plan':
        caption = recovery_plan(
            lang=lang,
            recovery_day=recovery_day,
            recovery_start_str=rs,
            balance=float(account.get('balance') or 0),
            pf=float(account.get('profitFactor') or 0),
        )

    elif post_type == 'edu':
        from edu_content import ROTATION_SEQUENCE, get_edu_content
        if dry_run:
            idx = _read_edu_counter_local()
        else:
            from run import read_counter
            idx = read_counter()
        edu_type, edu_content = get_edu_content(idx)
        next_edu_idx          = (idx + 1) % len(ROTATION_SEQUENCE)
        caption               = edu_caption(edu_type, edu_content, lang=lang)

    elif post_type == 'trust':
        caption = trust(account, lang=lang)

    elif post_type == 'signup':
        caption = ib_signup(lang=lang)

    elif post_type == 'milestone':
        milestone_label = os.environ.get('MILESTONE_LABEL', 'Milestone reached.')
        caption         = milestone(account, milestone_label, lang=lang)

    elif post_type == 'broker':
        caption = broker_caption(lang=lang)

    elif post_type == 'trades':
        from reels.engine_3d import _sort_history_chronological
        history = _sort_history_chronological(list(data.get('history', [])))[-5:]
        caption = trades_caption(account, history, lang=lang)

    else:
        raise ValueError(
            f'Unknown POST_TYPE: {post_type!r}. '
            f'Expected: daily|weekly|monthly|trust|edu|transparency|'
            f'recovery-plan|broker|signup|milestone|trades'
        )

    # ── Render (3D Remotion default with clean automatic 2D fallback) ─────────
    audio_path  = get_track(post_type)
    rendered_3d = False

    if reel_engine == '3d':
        if is_3d_engine_available():
            try:
                print('  [engine] rendering via Remotion 3D Studio...')
                render_3d_reel(
                    post_type=post_type,
                    data=data,
                    out_path=out_path,
                    thumb_path=thumb_path,
                    recovery_day=recovery_day,
                    weekly_gain=weekly_gain,
                    edu_type=edu_type,
                    edu_content=edu_content,
                    milestone_label=milestone_label,
                    lang=lang,
                    audio_path=audio_path,
                )
                rendered_3d = True
            except Exception as exc:
                print(
                    f'  [engine] 3D render failed ({exc}); falling back cleanly to 2D PIL/MoviePy',
                    file=sys.stderr,
                )
        else:
            print(
                '  [engine] 3D studio unavailable (missing node / studio-3d/node_modules); '
                'falling back to 2D PIL/MoviePy'
            )
    else:
        print('  [engine] REEL_ENGINE=2d requested — using 2D PIL/MoviePy renderer')

    if not rendered_3d:
        _render_2d_fallback(
            post_type=post_type,
            data=data,
            out_path=out_path,
            thumb_path=thumb_path,
            audio_path=audio_path,
            recovery_day=recovery_day,
            weekly_gain=weekly_gain,
            edu_type=edu_type,
            edu_content=edu_content,
            milestone_label=milestone_label,
        )

    print(f'  rendered: {out_path}  ({out_path.stat().st_size // 1024} KB)')
    print(f'  thumbnail: {thumb_path}  ({thumb_path.stat().st_size // 1024} KB)')

    if dry_run:
        print('  [DRY_RUN=1] Skipping edu-counter commit, git push, and Instagram publish.')
        print(f'  caption preview ({len(caption)} chars): {caption.splitlines()[0]}')
        return

    # Persist edu counter only on live runs
    if next_edu_idx is not None:
        from run import write_and_commit_counter
        write_and_commit_counter(next_edu_idx)

    # ── Commit + publish ──────────────────────────────────────────────────────
    from post import publish_reel

    video_url, thumb_url = commit_and_push(out_path, thumb_path)
    print(f'  url: {video_url}')
    print(f'  thumb: {thumb_url}')

    print('  waiting 60s for GitHub CDN...')
    time.sleep(60)

    publish_reel(video_url, caption, cover_url=thumb_url)
    print(f'Done — {post_type} Reel published.')


if __name__ == '__main__':
    main()
