# physical keyboard support: letters in hangman, 1-4 in minute rush
import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test.html')
from mock import handler
from playwright.sync_api import sync_playwright
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':360,'height':780});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click()
    # hangman
    pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=hang]');pg.click('[data-fz=lv][data-lv=easy]');pg.click('[data-fz=solo]');pg.wait_for_timeout(150)
    w=pg.evaluate("(H=>H.ws[H.i].w.toUpperCase())(__T().FZ.hg)")
    wrong=next(c for c in 'QZXJVKWYBP' if c not in w)
    pg.keyboard.press(wrong.lower());pg.wait_for_timeout(50)
    if pg.evaluate("__T().FZ.hg.lives")!=5:bad.append('wrong key did not pop a balloon')
    pg.keyboard.press(wrong.lower());pg.wait_for_timeout(50)
    if pg.evaluate("__T().FZ.hg.lives")!=5:bad.append('repeated key counted twice')
    pg.keyboard.press('Control+a');pg.wait_for_timeout(50)
    if pg.evaluate("__T().FZ.hg.g.includes('A')") and 'A' not in w:bad.append('ctrl combo was treated as a guess')
    for c in sorted(set(w)):pg.keyboard.press(c.lower());pg.wait_for_timeout(30)
    if not pg.query_selector('.slots.ok'):bad.append('typing all letters did not solve the word')
    pg.wait_for_timeout(1300)
    if pg.evaluate("__T().FZ.hg.i")!=1:bad.append('did not move to next word')
    pg.click('[data-fz=quit]')
    # rush
    pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=rush]');pg.click('[data-fz=solo]');pg.wait_for_timeout(150)
    if pg.get_attribute('[data-fzo="0"]','aria-keyshortcuts')!='1':bad.append('rush options missing aria-keyshortcuts')
    for k in range(3):
        j=pg.evaluate("(U=>U.qs[U.k].o.indexOf(U.qs[U.k].x))(__T().FZ.ru)");pg.keyboard.press(str(j+1));pg.wait_for_timeout(400)
    U=pg.evaluate("(U=>[U.k,U.ok])(__T().FZ.ru)")
    if U!=[3,3]:bad.append('rush keys: %s'%U)
    pg.keyboard.press('7');pg.wait_for_timeout(400)
    if pg.evaluate("__T().FZ.ru.k")!=3:bad.append('key 7 should be ignored')
    pg.click('[data-fz=quit]')
    print(errs+bad)
