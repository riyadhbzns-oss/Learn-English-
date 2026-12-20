import os as _os,time,json
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test_ui2.html')
from mock import handler
from playwright.sync_api import sync_playwright
REQ=[]
def h(route,req):
    REQ.append((req.method,(req.post_data and json.loads(req.post_data).get('type')) or req.url.split('action=')[-1][:12],len(req.post_data or '')));return handler(route,req)
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':390,'height':844});pg=ctx.new_page()
    pg.route('**/script.google.com/**',h);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_selector('#nm');pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(500)
    x=pg.query_selector('[data-a=plskip]');x and x.click();pg.evaluate("__T().S.ob={done:1}")
    cdp=ctx.new_cdp_session(pg);cdp.send('Emulation.setCPUThrottlingRate',{'rate':6})
    pg.add_init_script("")
    pg.evaluate("window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push(Math.round(e.duration)))).observe({type:'longtask',buffered:true})")
    REQ.clear()
    # browse words (learn), flip/next several
    pg.click('#bnav [data-v=learnhub]');pg.wait_for_timeout(300)
    print('learnhub buttons',pg.evaluate("[...document.querySelectorAll('#stage [data-hub],#stage [data-a]')].slice(0,12).map(b=>b.dataset.hub||b.dataset.a)"))
    pg.click('#bnav [data-v=test]');pg.wait_for_timeout(300)
    print('test buttons',pg.evaluate("[...document.querySelectorAll('#stage button')].slice(0,15).map(b=>(b.dataset.a||b.dataset.v||b.id||'')+':'+b.textContent.trim().slice(0,15))"))
    print('long tasks',pg.evaluate('__lt'));print('req',REQ)
