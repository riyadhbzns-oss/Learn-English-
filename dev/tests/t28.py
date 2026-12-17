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
    ctx=b.new_context(viewport={'width':390,'height':844});pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300)
    # simulate old user (has name and history, no ob)
    pg.evaluate("localStorage.setItem('v320',JSON.stringify({name:'قديم',uid:'uold',h:[{pct:50,at:1}],k:{'1':1}}))");pg.reload();pg.wait_for_timeout(500)
    pg.click('[data-v=home]');print('old user journey card:',bool(pg.query_selector('.obc')))
    # old user with ob from previous release
    pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('v320'));s.ob={s:0};localStorage.setItem('v320',JSON.stringify(s))})()");pg.reload();pg.wait_for_timeout(500);pg.click('[data-v=home]');print('old w/ ob s0:',bool(pg.query_selector('.obc')))
    pg.click('[data-a=users]');pg.wait_for_timeout(200);pg.click('[data-a=padd]');pg.wait_for_timeout(700)
    print('new profile reg:',bool(pg.query_selector('#nm')),'switch link',bool(pg.query_selector('[data-a=users2]')))
    pg.click('[data-gen=f]');pg.click('[data-gen=m]') if pg.query_selector('[data-gen=m]') else None;pg.fill('#nm','نورة');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300);pg.click('[data-a=plskip]');pg.click('[data-v=home]')
    print('new user journey:',bool(pg.query_selector('.obc')),pg.inner_text('#who'))
    pg.click('[data-a=users]');pg.wait_for_timeout(200);print(pg.inner_text('.ulist').replace('\n',' | '));pg.screenshot(path=_os.path.join(OUT,f'u1.png'))
    pg.click('[data-pk=v320]');pg.wait_for_timeout(700);print('switched:',pg.inner_text('#who'))
    print('uids',pg.evaluate("[JSON.parse(localStorage.v320).uid,JSON.parse(localStorage.getItem(JSON.parse(localStorage.v320_list)[1])).uid]"))
    print(errs)
