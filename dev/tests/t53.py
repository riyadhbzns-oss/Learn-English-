# minute rush shows the correct answer after a mistake; spelling audio must not play after leaving the game
import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test.html')
from mock import handler
from playwright.sync_api import sync_playwright
_os.makedirs(_os.path.join(_D,'..','out'),exist_ok=True)
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for wd in (320,390):
        pg=b.new_page(viewport={'width':wd,'height':740});pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.add_init_script("window.__sp=[];if(window.speechSynthesis)speechSynthesis.speak=u=>__sp.push(u.text)")
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
        pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
        x=pg.query_selector('[data-a=plskip]');x and x.click()
        def start(g):
            pg.click('[data-v=games]');pg.click(f'[data-fz=pick][data-g={g}]');pg.click('[data-fz=lv][data-lv=hard]');pg.click('[data-fz=solo]');pg.wait_for_timeout(60)
        def ans(right):
            j=pg.evaluate("r=>{const U=__T().FZ.ru,q=U.qs[U.k];return q.o.findIndex(y=>(y===q.x)==r)}",right);pg.click(f'[data-fzo="{j}"]');pg.wait_for_timeout(400)
        start('rush')
        if pg.inner_text('.rufix').strip():bad.append('hint shown before any answer')
        w=pg.evaluate("(U=>U.qs[U.k].x)(__T().FZ.ru)");ans(False)
        t=pg.inner_text('.rufix')
        if w['w'] not in t or w['m'] not in t:bad.append('correct answer not shown after a mistake: '+t)
        if pg.evaluate("document.documentElement.scrollWidth>innerWidth"):bad.append(f'overflow at {wd}')
        pg.screenshot(path=_os.path.join(_D,'..','out',f'rush{wd}.png'))
        ans(True)
        if pg.inner_text('.rufix').strip():bad.append('old correction still shown after a right answer')
        pg.click('[data-fz=quit]')
        start('spell');pg.evaluate("document.querySelector('[data-fz=quit]').click();__sp.length=0");pg.wait_for_timeout(600)
        if pg.evaluate("__sp.length"):bad.append('spelling word spoken after leaving the game')
        start('spell');pg.wait_for_timeout(600)
        if not pg.evaluate("__sp.length"):bad.append('spelling word no longer spoken')
        pg.close()
    print(errs+bad)
