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
    a=page();a.goto(TEST);a.wait_for_timeout(300);a.click('[data-gen=m]');a.fill('#nm','رياض');a.click('#rf button[type=submit]');a.click('[data-a=plskip]')
    a.click('#alink');a.fill('#ak','secret');a.click('#af button');a.wait_for_timeout(500)
    a.click('.aset summary');a.fill('#cHe','0');a.fill('#cHm','20');a.fill('#cH','12');a.screenshot(path=_os.path.join(OUT,f'tm1.png'),full_page=True)
    a.click('#cfgf button[type=submit]');a.wait_for_timeout(500);print('cfg',{k:DB['cfg'].get(k) for k in ['easySec','midSec','hardSec','matchSec','userTimer']})
    u=page();u.goto(TEST);u.wait_for_timeout(500);u.click('[data-gen=m]');u.fill('#nm','طالب');u.click('#rf button[type=submit]');u.click('[data-a=plskip]')
    u.click('[data-v=test]');u.click('[data-lv=mid]');print('mid slider',bool(u.query_selector('#ctm')),u.inner_text('label[for=ctm]'))
    u.click('[data-a=tinc]');u.click('[data-a=tinc]');print('after inc',u.inner_text('#cto'))
    u.click('[data-lv=easy]');print('easy slider',bool(u.query_selector('#ctm')))
    u.click('[data-lv=hard]');print('hard',u.inner_text('#cto'),u.inner_text('.lvls'))
    u.screenshot(path=_os.path.join(OUT,f'tm2.png'),full_page=True)
    u.click('[data-a=start]');u.wait_for_timeout(1200);print('qt',u.inner_text('#qt'))
    u.click('[data-a=quit]') if False else None
    print(errs)
