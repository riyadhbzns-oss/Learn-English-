import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler,DB
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_context(viewport={'width':390,'height':844}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300)
    pg.click('[data-gen=m]') if pg.query_selector('[data-gen=m]') else None;pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300);pg.click('[data-a=plskip]');pg.click('[data-v=home]')
    pg.evaluate("delete navigator.share")
    pg.click('[data-a=share]');pg.wait_for_timeout(400);print('sheet',bool(pg.query_selector('#shs')),pg.input_value('#shs input'))
    print(pg.get_attribute('#shs a','href')[:120]);pg.screenshot(path=_os.path.join(OUT,f'sh1.png'))
    pg.click('[data-sh=close]');print('closed',not pg.query_selector('#shs'))
    pg.click('[data-v=test]');pg.click('[data-pre="5"]');pg.click('[data-a=start]')
    for k in range(5):
        pg.evaluate("(t=>{const q=t.R.qs[t.R.i]})(__T())")
        el=pg.query_selector('.opt:not([disabled]),[data-tf]')
        if el:el.click()
        pg.wait_for_timeout(200);nx=pg.query_selector('[data-a=nextq]')
        if nx:nx.click()
        pg.wait_for_timeout(200)
    pg.wait_for_timeout(300)
    if not pg.query_selector('.res'):pg.click('[data-a=quit]');pg.wait_for_timeout(800)
    print('has res',bool(pg.query_selector('.res')));print('res share',bool(pg.query_selector('[data-a=shareres]')))
    print(errs)
