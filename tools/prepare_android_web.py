#!/usr/bin/env python3
"""Prepare the Android offline web bundle from the same source as Pages."""
from pathlib import Path
import argparse, hashlib, json, re, shutil, zipfile

ROOT = Path(__file__).resolve().parent.parent

def replace_once(source, old, new):
    if source.count(old) != 1:
        raise RuntimeError("Unexpected web source: " + old)
    return source.replace(old, new, 1)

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
    for p in (ROOT / 'exam/sets').rglob('*'):
        if p.is_file() and p.suffix.lower() in ('.json', '.js', '.css'):
            copy(p.relative_to(ROOT))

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
        'if(true){ ih.textContent="Android APK · yangilash orqali yangi darslarni yuklab oling ✔"; }')
    s = replace_once(s, 'function checkUpdate(){\n  var m=$("#um");',
        'function checkUpdate(){\n  location.assign("/Deutschbek/__android_update"); return;\n  var m=$("#um");')
    s = replace_once(s, 'reload.onclick=function(){location.reload()};',
        'reload.onclick=function(){location.assign("/Deutschbek/__android_update")};')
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
