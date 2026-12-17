import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test.html')
from mock import handler,DB
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.add_init_script("localStorage.setItem('v320ct',JSON.stringify([{id:1,t:'word',d:{w:'Gizmo',m:'أداة',e:'This gizmo is cool.',p:'🧰'},h:0}]))")
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click()
    print('daily words n:',pg.evaluate("__T().W.filter(x=>x.c=='newd').map(x=>x.n+':'+x.w).join(',')"))
    print('custom n:',pg.evaluate("__T().W.find(x=>x.w=='Gizmo').n"),'cat',pg.evaluate("__T().W.find(x=>x.w=='Gizmo').c"))
    pg.click('[data-v=learn]');print('cats shown daily/custom:',bool(pg.query_selector('[data-cat=newd]')),bool(pg.query_selector('[data-cat=custom]')))
    pg.click('[data-v=test]');print('groups labels:',pg.eval_on_selector_all('[data-g]','e=>e.slice(-3).map(x=>x.textContent.trim())'))
    print(errs)
