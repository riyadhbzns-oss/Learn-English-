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
    u=page();u.goto(TEST);u.wait_for_timeout(400);u.click('[data-gen=m]');u.fill('#nm','طالب');u.click('#rf button[type=submit]');u.wait_for_timeout(300)
    x=u.query_selector('[data-a=plskip]');x and x.click()
    u.click('[data-v=home]');print('default',u.eval_on_selector_all('.hb','e=>e.map(x=>x.className.split("hb-")[1])'))
    a=page();a.goto(TEST);a.wait_for_timeout(300);a.click('[data-gen=m]');a.fill('#nm','رياض');a.click('#rf button[type=submit]');a.wait_for_timeout(300)
    x=a.query_selector('[data-a=plskip]');x and x.click()
    a.click('#alink');a.fill('#ak','secret');a.click('#af button');a.wait_for_timeout(600)
    a.click('.aset summary');a.fill('#cT','تطبيقي')
    for i in range(4):a.click('[data-hmv="h:%d:-1"]'%(4-i))   # move acts (idx4) to top
    a.uncheck('[data-hshow=kpis]')
    for i in range(5):a.click('[data-hmv="a:%d:-1"]'%(5-i))   # board to first
    a.screenshot(path=_os.path.join(OUT,f'ho.png'),full_page=True)
    a.click('#cfgf button[type=submit]');a.wait_for_timeout(600);print(DB['cfg']['hOrder'],DB['cfg']['hHide'],DB['cfg']['aOrder'][:3])
    a.uncheck('#qboard');a.wait_for_timeout(500);print('title kept after quick toggle:',DB['cfg']['title'],DB['cfg']['hOrder'][0])
    a.check('#qboard');a.wait_for_timeout(500)
    u.reload();u.wait_for_timeout(700);u.click('[data-v=home]')
    print('user',u.eval_on_selector_all('.hb','e=>e.map(x=>x.className.split("hb-")[1])'),u.eval_on_selector_all('.acts .act','e=>e.slice(0,3).map(x=>x.dataset.a)'))
    u.screenshot(path=_os.path.join(OUT,f'hu.png'))
    print(errs)
