import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler,DB
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for mode in ['ok','old','net']:
        pg=b.new_context(viewport={'width':390,'height':844}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        def h(route,req,mode=mode):
            if 'action=board' in route.request.url:
                if mode=='old':return route.fulfill(status=200,content_type='application/json',body=json.dumps({'ok':False,'error':'key'}))
                if mode=='net':return route.abort()
            return handler(route,req)
        pg.route('**/script.google.com/**',h);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
        pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300);pg.click('[data-a=plskip]')
        pg.click('[data-v=home]');pg.click('[data-a=board]');pg.wait_for_timeout(1500);print(mode,pg.inner_text('#bl').replace('\n',' '))
    print(errs)
