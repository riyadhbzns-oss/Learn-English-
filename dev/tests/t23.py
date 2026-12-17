import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler,DB
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def page():
        pg=b.new_context(viewport={'width':390,'height':844},accept_downloads=True).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());return pg
    u=page();u.goto(TEST);u.wait_for_timeout(300);u.click('[data-gen=m]');u.fill('#nm','طالب');u.click('#rf button[type=submit]');u.click('[data-a=plskip]')
    u.click('[data-v=test]');u.click('[data-pre="5"]');u.click('[data-a=start]');u.click('[data-a=exit]')
    a=page();a.goto(TEST);a.wait_for_timeout(300);a.click('[data-gen=m]');a.fill('#nm','رياض');a.click('#rf button[type=submit]');a.click('[data-a=plskip]')
    a.click('#alink');a.fill('#ak','secret');a.click('#af button');a.wait_for_timeout(500)
    a.click('.aset summary');a.check('#cF');a.fill('#cFN','12');a.select_option('#cFL','hard');a.check('#cK');a.fill('#cKP','80');a.select_option('#cG','30')
    a.click('#cfgf button[type=submit]');a.wait_for_timeout(500);print('cfg',{k:DB['cfg'].get(k) for k in ['fixTest','fixN','fixLevel','lockLv','lockPct','goal','maint']})
    # message
    a.click('[data-u]:has-text("طالب")');a.wait_for_timeout(200);a.fill('.umsg textarea','أحسنت يا بطل!');a.click('.umsg button[type=submit]');a.wait_for_timeout(600);print('msgs',DB['msgs'])
    with a.expect_download() as d:a.click('[data-a=exp1]')
    path=d.value.path();print('csv head',open(path,encoding='utf-8-sig').read()[:120].replace('\n',' / '))
    # user sees
    u.reload();u.wait_for_timeout(700);u.click('[data-v=home]');u.wait_for_timeout(600)
    print('msg card',u.inner_text('.umsgc')[:40] if u.query_selector('.umsgc') else None,'| goal ring',u.inner_text('.ring'),'| change link',bool(u.query_selector('[data-a=goal]')))
    u.click('[data-v=test]');print('fixed note',u.inner_text('.warn') if u.query_selector('.warn') else None)
    u.click('[data-a=start]');print('test q count',u.inner_text('.qh span'),'timer',bool(u.query_selector('#qt')))
    u.click('[data-a=exit]');u.click('[data-v=grammar]');print('lock note',u.inner_text('.lockn') if u.query_selector('.lockn') else None)
    u.click('.gtopics.locked .gtopic');u.wait_for_timeout(200);print('toast',u.inner_text('#toast'))
    u.screenshot(path=_os.path.join(OUT,f'l9.png'),full_page=True)
    # maintenance
    a.click('.aset summary') if not a.query_selector('#cX') else None;a.wait_for_timeout(200)
    if not a.is_visible('#cX'):a.click('.aset summary')
    a.check('#cX');a.click('#cfgf button[type=submit]');a.wait_for_timeout(500)
    u.reload();u.wait_for_timeout(700);print('maint user:',u.inner_text('h2'))
    a.reload();a.wait_for_timeout(700);print('maint admin view:',a.inner_text('h2'))
    print(errs)
