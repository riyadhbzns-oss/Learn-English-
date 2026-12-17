import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
import json
from playwright.sync_api import sync_playwright
rows=[]
def handle(route,req):
    if req.method=='POST':rows.append(json.loads(req.post_data));route.fulfill(status=200,body='{"ok":true}',headers={'Access-Control-Allow-Origin':'*'})
    else:route.fulfill(status=200,body=json.dumps({'ok':'key=secret' in req.url,'rows':rows}),headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':844});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handle);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300)
    pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(200)
    pg.screenshot(path=_os.path.join(OUT,f'c_home.png'),full_page=True)
    pg.click('[data-v=grammar]');pg.screenshot(path=_os.path.join(OUT,f'c_ghome.png'),full_page=True)
    pg.click('[data-gt=present_perfect]');pg.screenshot(path=_os.path.join(OUT,f'c_lesson.png'),full_page=True)
    pg.click('[data-a=gpractice]')
    seen=set()
    for i in range(40):
        if pg.query_selector('.score'):break
        seen.add(pg.inner_text('.qh span').split(' · ')[0])
        if pg.query_selector('[data-go]:not([disabled])'):pg.click('[data-go]')
        elif pg.query_selector('[data-gtf]:not([disabled])'):pg.click('[data-gtf="1"]')
        elif pg.query_selector('[data-gw]:not(.used):not([disabled])'):
            pg.screenshot(path=_os.path.join(OUT,f'c_ord.png'))
            while pg.query_selector('[data-gw]:not(.used):not([disabled])'):pg.click('[data-gw]:not(.used)')
        elif pg.query_selector('[data-ge]:not([disabled])'):pg.screenshot(path=_os.path.join(OUT,f'c_err.png'));pg.click('[data-ge]')
        if i==0:pg.screenshot(path=_os.path.join(OUT,f'c_fb.png'))
        pg.click('[data-a=gnext]')
    pg.wait_for_timeout(400);print(seen,pg.inner_text('.score'),pg.inner_text('#sv'))
    pg.screenshot(path=_os.path.join(OUT,f'c_gres.png'),full_page=True)
    pg.click('[data-a=gpanel]');pg.click('[data-glv="2"]');pg.click('[data-gpre="30"]');pg.screenshot(path=_os.path.join(OUT,f'c_gpanel.png'),full_page=True)
    pg.click('[data-a=gstart]');print(pg.inner_text('.qh span'))
    print(len(rows),rows[-1]['group'] if rows else None);print(errs)
