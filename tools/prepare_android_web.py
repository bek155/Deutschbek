#!/usr/bin/env python3
"""Prepare the Android offline web bundle from the same source as Pages."""
from pathlib import Path
import argparse, hashlib, json, re, shutil, zipfile

ROOT = Path(__file__).resolve().parent.parent

def replace_once(source, old, new):
    if source.count(old) != 1:
        raise RuntimeError("Unexpected web source: " + old)
    return source.replace(old, new, 1)

def verify_history(web):
    """Reject incomplete C1 history installations before publishing."""
    directory = web / 'course/c1-history'
    catalog = json.loads((directory / 'index.json').read_text(encoding='utf-8'))
    assert sorted(x['id'] for x in catalog) == list(range(1, 71)), 'C1 history catalog is incomplete'
    for i in range(1, 8):
        expected = sorted(x['id'] for x in catalog if x['pack'] == i)
        pack = json.loads((directory / f'group-{i}.json').read_text(encoding='utf-8'))
        assert sorted(x['id'] for x in pack) == expected, f'C1 history pack {i} is incomplete'
        assert all(x['paras'] and len(x['words']) == 30 and len(x['questions']) == 10
                   and len(x['grammar']) == 2 and x['schreiben'] and x['sprechen'] for x in pack)
    for level in ('A1', 'A2', 'B1', 'B2', 'C1', 'Asaka'):
        assert (web / 'course/cards-v292' / f'{level}.json').is_file(), f'Missing {level} card pack'

def prepare(web):
    if web.exists():
        shutil.rmtree(web)
    web.mkdir(parents=True)
    def copy(relative):
        target = web / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / relative, target)
    for name in ('index.html', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'):
        copy(name)
    for folder in ('course', 'exam'):
        for p in (ROOT / folder).glob('*'):
            if p.is_file() and p.suffix.lower() != '.mp3':
                copy(p.relative_to(ROOT))
    # Nested lesson packs are part of the atomic offline bundle, not audio downloads.
    for folder in ('exam/sets', 'course/c1-history', 'course/cards-v292'):
        for p in (ROOT / folder).rglob('*'):
            if p.is_file() and p.suffix.lower() in ('.json', '.js', '.css', '.txt', '.md'):
                copy(p.relative_to(ROOT))

    verify_history(web)
    for file in ("a1-v297-data.js", "a1-v297.js"):
        assert (web / "course" / file).is_file(), f"Missing offline A1 file: {file}"

    # Native storage is the atomic source of truth for the entire offline shell.
    # Only the audio worker keeps using Cache Storage; no old cached JS or HTML.
    sw = web / 'sw.js'
    s = sw.read_text(encoding='utf-8')
    start = s.index('self.addEventListener("install"')
    end = s.index('self.addEventListener("activate"', start)
    s = s[:start] + 'self.addEventListener("install", e => e.waitUntil(self.skipWaiting()));\n\n' + s[end:]
    start = s.index('  // Sahifa:')
    end = s.index('  // API va content.json', start)
    s = s[:start] + s[end:]
    start = s.index('  // Qolgan (shriftlar')
    s = s[:start] + '  // The native host serves the active bundle, never a stale shell cache.\n});\n'
    s = replace_once(s, 'url.pathname.startsWith(new URL("course/audio/", self.location).pathname) && url.pathname.endsWith(".mp3")',
        '(url.pathname.startsWith(new URL("course/audio/", self.location).pathname) || url.pathname.startsWith(new URL("exam/audio/", self.location).pathname)) && url.pathname.endsWith(".mp3")')
    s = replace_once(s, 'if (!audio && url.pathname.startsWith(new URL("course/audio/pronunciation/", self.location).pathname)) {', 'if (!audio) {')
    sw.write_text(s, encoding='utf-8')
    index = web / 'index.html'
    s = index.read_text(encoding='utf-8')
    s = replace_once(s, 'if(window.matchMedia&&matchMedia("(display-mode: standalone)").matches||navigator.standalone){ ih.textContent="Ilova o‘rnatilgan ✔"; }',
        'if(true){ ih.textContent="Android APK · avtomatik yangilanish yoqilgan ✔"; }')
    s = replace_once(s, '// Capture recovery-only credentials',
        'window.DEUTSCHBEK_NATIVE_WEB_BUNDLE = true;\n// Capture recovery-only credentials')
    index.write_text(s, encoding='utf-8')
    version = int(re.search(r'var APP_VERSION = (\d+);', s).group(1))
    if f'const VERSION = "{version}";' not in sw.read_text(encoding='utf-8'):
        raise RuntimeError('App and cache versions differ')
    if list(web.rglob('*.mp3')):
        raise RuntimeError('Audio must be downloaded on demand')
    print('Bundled web version:', version, 'bytes:', sum(p.stat().st_size for p in web.rglob('*') if p.is_file()))
    return version

def publish(web, output):
    output.mkdir(parents=True, exist_ok=True)
    version = prepare(web)
    filename = f'Deutschbek-web-{version}.zip'
    target = output / filename
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(web.rglob('*')):
            if p.is_file():
                z.write(p, p.relative_to(web).as_posix())
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    (output / 'web-version.json').write_text(json.dumps({
        'format': 1, 'version': version, 'sha256': digest,
        'size': target.stat().st_size
    }) + '\n', encoding='utf-8')
    print(filename, digest)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--web', type=Path, required=True)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    if args.output:
        publish(args.web, args.output)
    else:
        prepare(args.web)
