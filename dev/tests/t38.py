import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler
from playwright.sync_api import sync_playwright
LIVE=open(LIVE_PATH,encoding='utf-8').read()
import re as _re
VER={'v':_re.search(r"APPVER='([^']+)'",LIVE).group(1)}
def app(r):
    u=r.request.url
    if '/sw.js' in u:return r.fulfill(status=200,content_type='text/javascript',body="const CACHE='%s';"%VER['v'])
    if u.split('?')[0].endswith('/'):return r.fulfill(status=200,content_type='text/html; charset=utf-8',body=LIVE)
    return r.fulfill(status=404,body='')
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    ctx=b.new_context(viewport={'width':390,'height':844},service_workers='block');pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());pg.route('https://app.test/**',app)
    pg.goto('https://app.test/');pg.wait_for_timeout(300);x=pg.query_selector('[data-ig=skip]');x and x.click();pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click()
    pg.wait_for_timeout(3500);print('same ver ->',pg.inner_text('#upd'),'| dot hidden:',pg.eval_on_selector('.udot','e=>e.hidden'))
    pg.screenshot(path=_os.path.join(OUT,f'upd1.png'),clip={'x':0,'y':0,'width':390,'height':260})
    VER['v']='learn-english-v99';pg.evaluate("1");pg.reload();pg.wait_for_timeout(3600);print('new ver ->',pg.inner_text('#upd'))
    pg.screenshot(path=_os.path.join(OUT,f'upd2.png'),clip={'x':0,'y':0,'width':390,'height':260})
    pg.evaluate("localStorage.setItem('probe','1')");pg.click('#upd');pg.wait_for_timeout(2500)
    print('after update: url',pg.url,'| still logged in:',pg.evaluate("JSON.parse(localStorage.v320).name"),'| probe kept:',pg.evaluate("localStorage.probe"))
    print(errs)
