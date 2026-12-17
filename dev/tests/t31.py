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
    def page(ctx):
        pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());pg.route('http://app.test/**',lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=open(_os.path.join(_D,'..','test.html'),encoding='utf-8').read()) if 'test.html' in r.request.url else r.fulfill(status=404,body=''));return pg
    ctx=b.new_context(viewport={'width':390,'height':844});pg=page(ctx)
    pg.goto('http://app.test/test.html');pg.wait_for_timeout(300)
    pg.click('[data-gen=f]');pg.click('[data-gen=m]') if pg.query_selector('[data-gen=m]') else None;pg.fill('#nm','ريم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(500);pg.click('[data-a=plskip]');pg.click('[data-v=home]')
    pg.click('[data-a=obhide]')
    pg.click('[data-v=test]');pg.click('[data-pre="5"]');pg.click('[data-a=start]');pg.wait_for_timeout(200)
    for k in range(6):
        el=pg.query_selector('.opt:not([disabled]),[data-tf]')
        if el:el.click()
        pg.wait_for_timeout(150);nx=pg.query_selector('[data-a=nextq]')
        if nx:nx.click()
    pg.wait_for_timeout(300)
    if not pg.query_selector('.res'):pg.click('[data-a=quit]')
    pg.wait_for_timeout(500)
    uid0=pg.evaluate('__T().S.uid');pg.wait_for_timeout(3000)
    print('synced',uid0 in DB['prog'],list(DB['prog'].keys()),uid0,pg.evaluate('__T().S.h.length'),[r.get('type') for r in DB['rows']][-5:])
    import json as J
    DB['prog'][uid0]={'name':'ريم','data':J.dumps({'gender':'f','k':{'3':1},'h':[{'pct':70,'at':1}]})}
    # case 1: localStorage cleared, cookie survives -> auto restore
    print('cookie',pg.evaluate('document.cookie'));pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(1500);print('cookie2',pg.evaluate('document.cookie'),pg.inner_text('h2'))
    print('auto restore:',pg.evaluate('__T().S.name'),pg.evaluate('__T().S.uid')==uid0,pg.evaluate('__T().S.h.length'),pg.evaluate('__T().S.gender'))
    import json as J
    for u in DB['prog']:
        d=J.loads(DB['prog'][u]['data']);d['k']={'5':1,'9':1};d['h']=[{'pct':80,'at':1}];DB['prog'][u]['data']=J.dumps(d)
    # case 2: new browser (no cookie) -> name match
    ctx2=b.new_context(viewport={'width':390,'height':844});p2=page(ctx2)
    p2.goto('http://app.test/test.html');p2.wait_for_timeout(300);p2.click('[data-gen=m]');p2.fill('#nm','ريم');p2.click('#rf button[type=submit]');p2.wait_for_timeout(800)
    print('found view:',p2.inner_text('h2'));p2.screenshot(path=_os.path.join(OUT,f'f1.png'))
    p2.click('[data-fr]');p2.wait_for_timeout(800);print('restored:',p2.evaluate('__T().S.uid')==uid0,p2.evaluate('__T().S.h.length'),'ob card',bool(p2.query_selector('.obc')))
    # case 3: different name -> no found screen
    ctx3=b.new_context();p3=page(ctx3);p3.goto('http://app.test/test.html');p3.wait_for_timeout(300);p3.click('[data-gen=m]');p3.fill('#nm','زيد');p3.click('#rf button[type=submit]');p3.wait_for_timeout(800);print('new user ->',p3.inner_text('h2'))
    print(errs)
