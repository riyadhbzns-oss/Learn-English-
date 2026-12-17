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
    pg=b.new_context(viewport={'width':390,'height':844}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300)
    pg.click('[data-gen=m]') if pg.query_selector('[data-gen=m]') else None;pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300);pg.click('[data-a=plskip]');pg.click('[data-v=home]')
    pg.click('[data-a=obgo]');pg.wait_for_timeout(300);shots=0
    for k in range(80):
        if pg.query_selector('.mres'):break
        st=pg.evaluate("(t=>t.S&&document.querySelector('.steps .on')?.textContent)(__T())")
        if pg.query_selector('[data-lt]') and not pg.query_selector('.slots.ok,.slots.bad'):
            w=pg.evaluate("document.querySelector('.lcard .big, .big')?.textContent")  # may be hidden
            L=pg.evaluate("(()=>{const t=__T();return null})()")
            # read target via spoken word list: use LS through tiles: correct letters from W
            word=pg.evaluate("(()=>{const m=document.querySelector('.mean')?.textContent;const t=__T();return t.W.find(x=>x.m==m)?.w})()")
            if shots==0:pg.screenshot(path=_os.path.join(OUT,f'o1.png'));shots=1
            wrong = k<15
            for c in word.lower():
                pg.evaluate("([c,wr])=>{const a=[...document.querySelectorAll('[data-lt]:not(.used)')];(wr?a[a.length-1]:a.find(x=>x.textContent==c)).click()}",[c,wrong])
            pg.wait_for_timeout(2500);continue
        if pg.query_selector('[data-lord]:not([disabled])'):
            sent=pg.evaluate("(()=>{const m=document.querySelector('.tr')?.textContent;const t=__T();return t.W.find(x=>x.m==m)?.e})()")
            if shots==1:pg.screenshot(path=_os.path.join(OUT,f'o2.png'));shots=2
            for w in sent.split():
                pg.evaluate("w=>[...document.querySelectorAll('[data-lord]:not(.used)')].find(x=>x.textContent==w).click()",w)
            pg.wait_for_timeout(200);continue
        if shots==2 and pg.query_selector('[data-a=lsrep]'):pg.screenshot(path=_os.path.join(OUT,f'o0.png'));shots=3
        n=pg.query_selector('[data-a=lnext]')
        if n:n.click();pg.wait_for_timeout(150);continue
        print('stuck',pg.inner_text('main')[:200]);break
    print('done',pg.inner_text('.res')[:150].replace('\n',' | '));pg.screenshot(path=_os.path.join(OUT,f'o3.png'))
    pg.click('[data-a=obgo]');pg.wait_for_timeout(300)
    seen=set()
    for k in range(10):
        r=pg.evaluate("(t=>t.R?t.R.qs[t.R.i].t:null)(__T())");seen.add(r)
        if r is None:break
        if r=='pic' and 'p' not in [s[0] for s in seen if s]:pg.screenshot(path=_os.path.join(OUT,f'o4.png'))
        pg.click('[data-a=exit]') if False else None
        # answer something
        el=pg.query_selector('.opt:not([disabled]), [data-tf], [data-ml]')
        if el:el.click()
        else:
            pg.wait_for_timeout(16000)
        pg.wait_for_timeout(300)
        nx=pg.query_selector('[data-a=nextq]')
        if nx:nx.click()
        pg.wait_for_timeout(200)
    print('modes seen',seen, 'timer', bool(pg.query_selector('#qt')))
    print(errs)
