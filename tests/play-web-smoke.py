"""Browser smoke test of the generated Android web assets (not an Android emulator)."""
from pathlib import Path
import os
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent.parent
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT/"www")))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":393,"height":852},is_mobile=True,has_touch=True)
    errors=[]
    page.on("pageerror",lambda err: errors.append(str(err)))
    page.route("**/*",lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
    page.goto(base+"/index.html",wait_until="load")
    assert page.locator("#goUser").is_visible()
    page.locator("#forgotPassword").click()
    assert page.locator("#recoveryPanel").is_visible()
    page.locator("#recoveryBack").click()
    page.locator("#un").fill("PlaySmoke")
    page.locator("#goUser").click()
    page.wait_for_timeout(600)
    assert page.locator("#view").is_visible()
    print("Guest login, recovery UI OK")
    for name in ["A1","A2","B1","B2","C1"]:
        page.evaluate("(x)=>level(x)",name)
        assert page.locator("#view").inner_text()
    print("A1–C1 navigation OK")
    page.evaluate("setTab(5);arenaHome()"); assert page.locator(".arena").is_visible()
    page.evaluate("dictionaryHome()"); assert page.locator("#view").inner_text()
    page.evaluate("asakaHome()"); assert page.locator("#view").inner_text()
    page.evaluate("examHome()"); assert page.locator("#view").inner_text()
    print("Arena/Dictionary/Asaka/Exam screens OK")
    for fn in ["marra","profil","market","settings","updates"]:
        page.evaluate(f"{fn}()")
        assert page.locator("#view").inner_text()
        if fn=="market":
            assert page.locator("#gx").is_visible()
            assert page.locator("#marketBuyIce").is_visible()
            assert page.locator("#b2").count()==0
        if fn=="settings":
            assert page.locator("#view a[href='delete-account.html']").is_visible()
    print("Marra/Profile/Market/Settings/Updates OK")
    assert page.evaluate("typeof window.dbAutoUpdate.check")== "function"
    assert page.evaluate("window.DEUTSCHBEK_PLAY_BUILD")==True
    assert not errors,errors
    page.goto(base+"/privacy.html"); assert page.get_by_role("heading",name="Maxfiylik siyosati").is_visible()
    page.goto(base+"/delete-account.html"); assert page.get_by_role("heading",name="Hisobni o‘chirish").is_visible()
    print("Privacy and external deletion pages OK")
    browser.close()
server.shutdown()
