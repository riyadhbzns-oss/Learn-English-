import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
import time
from mock import handler
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();t=time.time()
    pg=b.new_page();e=[];pg.on('pageerror',lambda x:e.append(str(x)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);print('goto',time.time()-t)
    pg.wait_for_timeout(500);print(bool(pg.query_selector('#nm')),e,pg.inner_text('body')[:200])
