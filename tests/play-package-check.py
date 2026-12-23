from pathlib import Path
import json,re,subprocess,tempfile
from html.parser import HTMLParser
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent.parent
WEB=ROOT/'www'
s=(WEB/'index.html').read_text()
class HTML(HTMLParser):
    def __init__(self):
        super().__init__();self.scripts=[];self.current=None;self.script_type=None;self.resources=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='script':
            if 'src' in a:self.resources.append(a['src'])
            else:self.current=[];self.script_type=a.get('type','')
        if tag=='link' and a.get('rel') in ('stylesheet','manifest','icon','apple-touch-icon'):self.resources.append(a.get('href',''))
    def handle_data(self,data):
        if self.current is not None:self.current.append(data)
    def handle_endtag(self,tag):
        if tag=='script' and self.current is not None:
            if self.script_type!='application/json':self.scripts.append(''.join(self.current))
            self.current=None
h=HTML();h.feed(s)
with tempfile.TemporaryDirectory() as d:
    for i,script in enumerate(h.scripts):
        p=Path(d)/f'{i}.js';p.write_text(script)
        subprocess.run(['node','--check',str(p)],check=True)
for url in h.resources:
    if not urlsplit(url).scheme:assert (WEB/urlsplit(url).path).is_file(),url
for p in WEB.rglob('*.js'):
    subprocess.run(['node','--check',str(p)],check=True)
for folder in ('course','exam'):
    originals=list((ROOT/folder).rglob('*.mp3'))
    assert all((WEB/p.relative_to(ROOT)).stat().st_size==p.stat().st_size for p in originals)
    print(folder,len(originals),'MP3 present')
assert not (WEB/'sw.js').exists()
assert 'window.DEUTSCHBEK_PLAY_BUILD = true' in s
assert 'Android · Google Play nashri' in s
assert 'https://play.google.com/store/apps/details?id=uz.deutschbek.app' in s
assert 'location.assign("/Deutschbek/__android_update")' not in s
assert 'id="b2"' not in s
assert 'id="marketBuyIce"' in s and 'id="gx"' in s
assert 'href="delete-account.html"' in s
assert 'cdn.jsdelivr.net' not in s
assert json.loads((ROOT/'capacitor.config.json').read_text())['webDir']=='www'
assert 'targetSdkVersion = 36' in (ROOT/'android/variables.gradle').read_text()
assert 'android:allowBackup="false"' in (ROOT/'android/app/src/main/AndroidManifest.xml').read_text()
print('Play package resource, JavaScript syntax, media, update, payment and security guards OK')
