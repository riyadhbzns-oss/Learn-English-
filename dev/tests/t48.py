import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test_ui2.html');OUT=_os.path.join(_D,'..','out');_os.makedirs(OUT,exist_ok=True)
from mock import handler,DB
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);print('bnav hidden before reg:',pg.eval_on_selector('#bnav','e=>e.hidden'))
    pg.click('[data-gen=f]');pg.fill('#nm','مريم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click();pg.click('#bnav [data-v=home]');pg.wait_for_timeout(200)
    pg.screenshot(path=_os.path.join(OUT,'v2_home_new.png'));print('cta:',pg.inner_text('.h2cta'))
    pg.evaluate("(t=>{t.S.ob={done:1}})(__T())");pg.click('#bnav [data-v=home]');pg.wait_for_timeout(200);print('cta after ob:',pg.inner_text('.h2cta'))
    pg.screenshot(path=_os.path.join(OUT,'v2_home.png'))
    for v in ['learnhub','games','test','me']:
        pg.click(f'#bnav [data-v={v}]');pg.wait_for_timeout(250);pg.screenshot(path=_os.path.join(OUT,f'v2_{v}.png'))
        print(v,'active:',pg.get_attribute(f'#bnav [data-v={v}]','aria-current'))
    pg.click('#bnav [data-v=learnhub]')
    for h in ['learn','grammar','verbs','phrases','stories']:
        pg.click('#bnav [data-v=learnhub]');pg.wait_for_timeout(150);pg.click(f'[data-hub={h}]');pg.wait_for_timeout(250);print('hub',h,'-> view',pg.evaluate('__T().S.view'),'tab',pg.eval_on_selector('#bnav [aria-current=page]','e=>e.dataset.v'))
    pg.click('#bnav [data-v=home]');print('continue row:',pg.inner_text('[data-a=golast]').replace('\n',' ') if pg.query_selector('[data-a=golast]') else None)
    pg.click('[data-a=dlnext]');pg.wait_for_timeout(300);print('dlnext view:',pg.evaluate('__T().S.view'))
    pg.click('#bnav [data-v=home]');pg.click('[data-a=qgame][data-g=mem]');pg.wait_for_timeout(200);print('quick game:',pg.evaluate('__T().FZ&&__T().FZ.g'))
    pg.click('#bnav [data-v=me]');pg.click('[data-mea=avatar]');pg.wait_for_timeout(200);print('avatar studio:',bool(pg.query_selector('.avprev')))
    pg.click('#bnav [data-v=me]');pg.click('[data-mea=board]');pg.wait_for_timeout(300);print('board tab:',pg.eval_on_selector('#bnav [aria-current=page]','e=>e.dataset.v'))
    print(errs)
