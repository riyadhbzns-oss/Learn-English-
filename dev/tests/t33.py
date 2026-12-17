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
    def page():
        pg=b.new_context(viewport={'width':390,'height':844}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());return pg
    a=page();a.goto(TEST);a.wait_for_timeout(300);a.click('[data-gen=m]');a.fill('#nm','رياض');a.click('#rf button[type=submit]');a.wait_for_timeout(300)
    x=a.query_selector('[data-a=plskip]');x and x.click()
    a.click('#alink');a.fill('#ak','secret');a.click('#af button');a.wait_for_timeout(600)
    print('quick toggle',a.is_checked('#qboard'));a.uncheck('#qboard');a.wait_for_timeout(600);print(a.inner_text('#qbm'),DB['cfg']['sec']['board'])
    a.screenshot(path=_os.path.join(OUT,f'qb.png'))
    u=page();u.goto(TEST);u.wait_for_timeout(500);u.click('[data-gen=m]');u.fill('#nm','طالب');u.click('#rf button[type=submit]');u.wait_for_timeout(300)
    x=u.query_selector('[data-a=plskip]');x and x.click()
    u.click('[data-v=home]');print('user sees board btn:',bool(u.query_selector('[data-a=board]')))
    a.check('#qboard');a.wait_for_timeout(600);print(a.inner_text('#qbm'))
    u.reload();u.wait_for_timeout(600);u.click('[data-v=home]');print('after show:',bool(u.query_selector('[data-a=board]')))
    print(errs)
