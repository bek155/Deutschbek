#!/usr/bin/env python3
"""Build a self-contained Play distribution without modifying GitHub Pages."""
from pathlib import Path
import shutil, re

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "www"

def once(s, old, new):
    if s.count(old) != 1:
        raise ValueError("Expected exactly one source marker: " + old[:100])
    return s.replace(old, new, 1)

def main():
    if WEB.exists():
        shutil.rmtree(WEB)
    WEB.mkdir()
    for name in ("index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "privacy.html", "delete-account.html"):
        shutil.copy2(ROOT / name, WEB / name)
    for folder in ("course", "exam"):
        # MP3s ship with the app. The duplicate pronunciation archives are not needed.
        shutil.copytree(ROOT/folder, WEB/folder, ignore=shutil.ignore_patterns("*.bin"))
    vendor = WEB / "vendor"
    vendor.mkdir()
    shutil.copy2(ROOT/"node_modules/mammoth/mammoth.browser.min.js",vendor/"mammoth.js")
    shutil.copy2(ROOT/"node_modules/dompurify/dist/purify.min.js",vendor/"purify.js")
    # Use the same web UI, but no external scripts or alternate executable updater.
    index = WEB / "index.html"
    s = index.read_text()
    s = once(s, '<meta name="referrer" content="no-referrer">',
      '<meta name="referrer" content="no-referrer">\n'
      '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\' https://fonts.googleapis.com; font-src \'self\' https://fonts.gstatic.com data:; img-src \'self\' https: data: blob:; media-src \'self\' https: blob: data:; connect-src \'self\' https: wss:; object-src \'none\'; frame-src \'none\'; base-uri \'self\'; form-action \'self\'; worker-src \'self\' blob:">\n'
      '<script src="./vendor/purify.js"></script>')
    version_marker = re.search(r'var APP_VERSION = \d+;', s).group(0)
    s = once(s, version_marker, version_marker + '''
window.DEUTSCHBEK_PLAY_BUILD = true;
window.AndroidBridge = {stop:function(){var p=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.DeutschbekSpeech;if(p)p.stop().catch(function(){});},speakDe:function(text,queue){
  var plugin=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.DeutschbekSpeech;
  if(plugin)plugin.speak({text:String(text),queue:!!queue}).catch(function(){if(typeof toast==='function')toast('Nemischa qurilma ovozi mavjud emas.');});
}};
''')
    s = once(s, 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js', './vendor/mammoth.js')
    s = once(s, 'function stopPronunciation(){', 'function stopPronunciation(){if(window.AndroidBridge)window.AndroidBridge.stop();')
    s = once(s, 'window.AndroidBridge.speakDe(text);', 'window.AndroidBridge.speakDe(text,queue);')
    # No remote purchase steering; keep balances, historical orders and earned-token exchanges.
    s = once(s, "GEM_PACKS.map(function(p){ return '<button class=\"btn alt gp\"'", "([]).map(function(p){ return '<button class=\"btn alt gp\"'")
    s = once(s, "'<div class=\"mk\"><h3>🪙 '+TOKENS_PACK+' token</h3>'+\n      '<div class=\"pr\">'+fm(PRICE_TOKENS)+' <small>so‘m</small></div>'+\n      '<button class=\"btn\" id=\"b2\"'+(adm?' disabled style=\"opacity:.5\"':'')+'>Sotib olish</button></div>'+",
      "'<div class=\"mk\"><p class=\"m\">Pullik xaridlar hozircha mavjud emas.</p></div>'+")
    s = once(s, '$("#b2").onclick=function(){ buy(\'tokens\'); };', '')
    s = once(s, 'function buy(kind,pack){', 'function buy(kind,pack){\n  if(window.DEUTSCHBEK_PLAY_BUILD){toast("Pullik xaridlar hozircha mavjud emas.");return;}')
    s = once(s, 'Pro va Plus tariflarini admin paneldan faollashtiradi.', 'Mavjud obunangiz hisobingizda saqlanadi.')
    # In-app privacy and request path, also available on the web after merge.
    links='<p class="m"><a href="privacy.html">Maxfiylik siyosati</a> · <a href="delete-account.html">Hisobni o‘chirish</a></p>'
    s = once(s, '<button class="btn alt" id="goUser" style="margin-top:0">Mehmon sifatida kirish</button>',
      '<button class="btn alt" id="goUser" style="margin-top:0">Mehmon sifatida kirish</button>'+links)
    s = once(s, '<p class="m" id="rm" style="text-align:center;margin:8px 0 0"></p>', '<p class="m" id="rm" style="text-align:center;margin:8px 0 0"></p>'+links)
    s = once(s, '<p class="m" id="rm" style="text-align:center;margin:8px 0 0"></p>'+links,
        '<p class="m" id="rm" style="text-align:center;margin:8px 0 0"></p>'+links+'<button class="btn alt" id="deleteRequest">Admin orqali hisobni o‘chirish so‘rovi</button>')
    s = once(s, '$("#lo").onclick=function(){store.del("user"); store.del("sb"); user=null; show()};',
        '$("#deleteRequest").onclick=function(){if(!isCloud()){toast("Bulut hisobingizga kiring.");return;}if(confirm("Hisobni o‘chirish so‘rovini admin chatida yozishni xohlaysizmi?"))openAdminChat("Deutschbek hisobimni va unga bog‘liq ma’lumotlarni o‘chirishni so‘rayman.");};\n$("#lo").onclick=function(){store.del("user"); store.del("sb"); user=null; show()};')
    # Avoid registering the PWA worker on Android. Bundled audio is available without it.
    s = re.sub(r'<script src="\./course/auto-update\.js\?v=\d+"></script>', '', s, count=1)
    start=s.index('if(window.DeutschbekAutoUpdate){',s.index('function dbUpdateSafe('))
    end=s.index('</script>',start)
    s=s[:start]+'''window.dbAutoUpdate = {check:function(){
      if(!navigator.onLine)return Promise.resolve('offline');
      location.href='https://play.google.com/store/apps/details?id=uz.deutschbek.app';
      return Promise.resolve('waiting');
    }};
    '''+s[end:]
    s = once(s, 'Internetga ulanganda yangi versiya avtomatik tekshiriladi. Yangilanish tayyor bo‘lsa, bosh sahifaga qaytganingizda o‘rnatiladi. Oflayn rejimda ilova va yuklangan darslar ochiladi. C1 maqola audiosini darsdan yuklab oling. Yangi imtihon materiallarini birinchi marta internet orqali oching.',
      'Android yangilanishlari Google Play orqali boshqariladi. Qurilmangizda avtomatik yangilanishni Google Play sozlamalaridan yoqing. Darslar va paketdagi audio oflayn ishlaydi.')
    s = once(s, 'if(window.matchMedia&&matchMedia("(display-mode: standalone)").matches||navigator.standalone){ ih.textContent="Ilova o‘rnatilgan ✔"; }', 'if(true){ ih.textContent="Android · Google Play nashri"; }')
    # Do not read untrusted HTML as executable code; update notice checks local version only.
    s = once(s, "checking=fetch(new URL('index.html?release-check=1',document.baseURI)", "checking=fetch(new URL('index.html',document.baseURI)")
    # Sanitize markup in rendered lesson paragraphs and notes (legacy trusted rich-text format).
    s = once(s, "else if(k=='p')h+='<p class=\"dp\">'+c+'</p>';", "else if(k=='p')h+='<p class=\"dp\">'+DOMPurify.sanitize(c)+'</p>';")
    s = once(s, "else if(k=='n')h+='<div class=\"nt\">'+c+'</div>';", "else if(k=='n')h+='<div class=\"nt\">'+DOMPurify.sanitize(c)+'</div>';")
    index.write_text(s)
    p=WEB/"course/pronunciation-offline.js"
    t=p.read_text()
    t=once(t, 'if (level) {', 'if (false && level) {')
    t=once(t,'if (!window.caches || !navigator.serviceWorker) return;', '''if (window.DEUTSCHBEK_PLAY_BUILD) {
    const files = offlinePronunciationFiles(lessons);
    if(files.size){const note=document.createElement("p");note.className="m";note.textContent="So‘z audiosi qurilmada mavjud ✓";parent.insertBefore(note,before||null);}
    return;
  }
  if (!window.caches || !navigator.serviceWorker) return;''')
    p.write_text(t)
    assert not (WEB/'sw.js').exists()
    assert not any(WEB.rglob('*.bin'))
    version=int(re.search(r'var APP_VERSION = (\d+);',s).group(1))
    total=sum(x.stat().st_size for x in WEB.rglob('*') if x.is_file())
    print(f"Play bundle: web v{version}, {total:,} bytes, {len(list(WEB.rglob('*.mp3')))} MP3")
    if total>195_000_000:
        raise RuntimeError("Offline web assets exceed conservative 195 MB budget; split media before release.")

if __name__=="__main__":
    main()
