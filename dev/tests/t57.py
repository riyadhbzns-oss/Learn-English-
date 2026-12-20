# dictation: a missing or curly apostrophe is not counted as a wrong word; a real misspelling still is
import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test.html')
from mock import handler
from playwright.sync_api import sync_playwright
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':360,'height':740});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("if(window.speechSynthesis)speechSynthesis.speak=u=>0")
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click()
    pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=dict]');pg.click('[data-fz=solo]');pg.wait_for_timeout(300)
    # replace the current sentence with a known one, then type variants
    for want,typed,exp in [("I don't like cold tea.","I dont like cold tea",0),("It's my friend's book.","It’s my friends book.",0),("I don't like cold tea.","I dont lik cold tea",1)]:
        pg.evaluate("w=>{const F=__T().FZ;F.dc.items[F.dc.i]=[w,'ترجمة'];F.dc.res=null}",want)
        if not pg.query_selector('#dtx'):bad.append('no textarea');break
        pg.fill('#dtx',typed);pg.click('[data-fz=dchk]');pg.wait_for_timeout(200)
        nb=len(pg.query_selector_all('.dres .bad'))
        if (nb>0)!=bool(exp):bad.append(f'{typed!r} vs {want!r}: {nb} wrong words')
        pg.click('[data-fz=dnext]');pg.wait_for_timeout(400)
    pg.close()
    print(errs+bad)
