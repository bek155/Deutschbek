from pathlib import Path
import shutil
import sys

root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / 'tools'))
from prepare_android_web import prepare

app = root / 'android/app/src/main'
prepare(app / 'assets/web')
drawable = app / 'res/drawable-nodpi'
drawable.mkdir(parents=True, exist_ok=True)
shutil.copy2(root / 'icon-512.png', drawable / 'deutschbek_icon.png')
