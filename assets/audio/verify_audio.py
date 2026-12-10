#!/usr/bin/env python3
"""Fetch a bounded audition sample into ignored local/, and verify audio decoding.
Requires ffprobe and ffmpeg on PATH. Does not mark clips listened or approved.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess
from urllib.request import Request, urlopen
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent


def sample(clips):
    chosen, seen = [], set()
    for clip in clips:
        if clip['category'] == 'selection' and clip.get('hero_id') not in seen:
            chosen.append(clip)
            seen.add(clip.get('hero_id'))
    for category in sorted({c['category'] for c in clips}):
        matches = [c for c in clips if c['category'] == category]
        for clip in matches[:8 if category == 'interface' else 1]:
            if clip['url'] not in {c['url'] for c in chosen}:
                chosen.append(clip)
    return chosen


def verify(clip):
    url = clip['url']
    result = dict(url=url, path=clip['path'], hero=clip.get('hero', ''),
                  category=clip['category'], listened=False, redistribution='unreviewed')
    target = ROOT / 'local' / (hashlib.sha256(url.encode()).hexdigest()[:20] + '.mp3')
    result['local_path'] = target.relative_to(ROOT).as_posix()
    try:
        if urlsplit(url).hostname != 'assets-bucket.deadlock-api.com':
            raise ValueError('Only the observed API media host is supported')
        with urlopen(Request(url, headers={'User-Agent': 'DeadlockCompanionAudition/1.0'}), timeout=30) as response:
            data = response.read(10_000_001)
            if len(data) > 10_000_000:
                raise ValueError('Clip exceeds 10 MB sample limit')
            result['http_status'] = response.status
            result['content_type'] = response.headers.get('Content-Type')
        target.write_bytes(data)
        probe = subprocess.run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(target)],
                               capture_output=True, text=True, check=True, timeout=30)
        info = json.loads(probe.stdout)
        audio = next(s for s in info['streams'] if s['codec_type'] == 'audio')
        subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', str(target), '-f', 'null', '-'],
                       capture_output=True, check=True, timeout=30)
        result.update(status='decoded', bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
                      duration_seconds=float(info['format']['duration']), codec=audio['codec_name'])
    except Exception as error:
        result.update(status='failed', error=str(error))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--limit', type=int, default=60, help='maximum sampled clips (1–60)')
    args = parser.parse_args()
    if not 1 <= args.limit <= 60:
        parser.error('--limit must be between 1 and 60')
    clips = json.loads((ROOT / 'playable-catalog.json').read_text(encoding='utf-8'))['clips']
    (ROOT / 'local').mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as executor:
        results = list(executor.map(verify, sample(clips)[:args.limit]))
    report = dict(checked_at=datetime.now(timezone.utc).isoformat(),
                  method='HTTP GET, ffprobe metadata, complete ffmpeg decode; no subjective listening',
                  checked=len(results), decoded=sum(c['status'] == 'decoded' for c in results), clips=results)
    (ROOT / 'audio-verification.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(f"{report['decoded']}/{report['checked']} sampled clips decoded; local bytes remain ignored")
    if report['decoded'] != report['checked']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
