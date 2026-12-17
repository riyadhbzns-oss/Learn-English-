import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click();pg.click('[data-v=home]')
    for a,expect in [('games','.fzgs'),('panel','[data-a=start]'),('learn','.lcp, [data-a=lgo], [data-lc]'),('grammar','.ghero'),('phrases','.ghero'),('stories','.ghero'),('board','#bl'),('mine','main')]:
        pg.click('[data-v=home]');pg.wait_for_timeout(150);btn=pg.query_selector(f'.acts [data-a={a}]')
        if not btn:print(a,'no button');continue
        before=pg.inner_html('#stage')[:200];btn.click();pg.wait_for_timeout(400);after=pg.inner_html('#stage')[:200]
        print(a,'opens:',before!=after)
    print(errs)
