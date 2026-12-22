#!/usr/bin/env python3
"""Generate German MP3 clips from the app's own original texts, no user data."""
import hashlib, json, os, pathlib, subprocess, sys, tempfile, wave
from piper import PiperVoice

root = pathlib.Path(__file__).resolve().parent.parent
chapter = int(sys.argv[1]) if len(sys.argv)>1 else 1
if chapter not in range(1,11): raise ValueError('Invalid C1 chapter')
items = json.loads(subprocess.check_output(['node', str(root/'tools/c1_audio_manifest.cjs'), str(chapter)], text=True))
out = root/f'course/audio/c1-kapitel{chapter}'
out.mkdir(parents=True, exist_ok=True)
manifest_path = out/'manifest.json'
previous = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
old_hashes = previous.get('sha256', {})
hashes = {k: hashlib.sha256(v.encode('utf-8')).hexdigest() for k,v in items.items()}
voice = PiperVoice.load(os.environ['PIPER_MODEL'])
with tempfile.TemporaryDirectory() as d:
    wav = pathlib.Path(d)/'clip.wav'
    for n,(key,text) in enumerate(items.items(),1):
        mp3 = out/(key+'.mp3')
        if old_hashes.get(key)==hashes[key] and mp3.exists() and mp3.stat().st_size>500:
            continue
        with wave.open(str(wav), 'wb') as fd:
            if hasattr(voice, 'synthesize_wav'):
                voice.synthesize_wav(text, fd)
            else:
                voice.synthesize(text, fd)
        subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-i',str(wav),'-ac','1','-ar','22050','-codec:a','libmp3lame','-b:a','40k',str(mp3)],check=True)
        if mp3.stat().st_size<=500:
            raise RuntimeError('Invalid clip: '+key)
        if n%25==0 or n==len(items):
            print(f'Generated {n}/{len(items)}',flush=True)
for old in out.glob('*.mp3'):
    if old.stem not in items:
        old.unlink()
manifest_path.write_text(json.dumps({'voice':'de_DE-thorsten-medium (Piper)', 'count':len(items), 'sha256':hashes},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
