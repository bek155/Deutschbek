from pathlib import Path
import shutil

root = Path(__file__).resolve().parent.parent
app = root / 'android/app/src/main'
web = app / 'assets/web'
if web.exists():
    shutil.rmtree(web)
web.mkdir(parents=True)

def copy(relative):
    target = web / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(root / relative, target)

for name in ('index.html', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'):
    copy(name)
for folder in ('course', 'exam'):
    for p in (root / folder).glob('*'):
        if p.is_file():
            copy(p.relative_to(root))
for p in (root / 'exam/sets').rglob('*'):
    if p.is_file() and p.suffix.lower() in ('.json', '.js', '.css'):
        copy(p.relative_to(root))

# Keep the web version intact. Only APK-packaged copies get these changes.
sw = web / 'sw.js'
s = sw.read_text(encoding='utf-8')
def replace_once(source, old, new):
    if source.count(old) != 1:
        raise RuntimeError('Unexpected web source: ' + old)
    return source.replace(old, new, 1)

# No automatic audio preload: download only on explicit request or playback.
s = replace_once(s, 'SHELL.filter(u => !REQUIRED_SHELL.includes(u))',
    'SHELL.filter(u => !REQUIRED_SHELL.includes(u) && !u.endsWith(".mp3"))')
s = replace_once(s, 'url.pathname.startsWith(new URL("course/audio/", self.location).pathname) && url.pathname.endsWith(".mp3")',
    '(url.pathname.startsWith(new URL("course/audio/", self.location).pathname) || url.pathname.startsWith(new URL("exam/audio/", self.location).pathname)) && url.pathname.endsWith(".mp3")')
s = replace_once(s, 'if (!audio && url.pathname.startsWith(new URL("course/audio/pronunciation/", self.location).pathname)) {', 'if (!audio) {')
sw.write_text(s, encoding='utf-8')

# The bundled version is upgraded using a newer APK, not the browser installer.
index = web / 'index.html'
s = index.read_text(encoding='utf-8')
s = replace_once(s, 'if(window.matchMedia&&matchMedia("(display-mode: standalone)").matches||navigator.standalone){ ih.textContent="Ilova o‘rnatilgan ✔"; }',
    'if(true){ ih.textContent="Android APK o‘rnatilgan ✔"; }')
s = replace_once(s, 'function checkUpdate(){\n  var m=$("#um");',
    'function checkUpdate(){\n  $("#um").textContent="Android ilovasini yangilash uchun yangi APK o‘rnating."; return;\n  var m=$("#um");')
index.write_text(s, encoding='utf-8')

drawable = app / 'res/drawable-nodpi'
drawable.mkdir(parents=True, exist_ok=True)
shutil.copy2(root / 'icon-512.png', drawable / 'deutschbek_icon.png')
print('Bundled web assets:', sum(p.stat().st_size for p in web.rglob('*') if p.is_file()), 'bytes')
assert not list(web.rglob('*.mp3')), 'Audio must be downloaded on demand'
