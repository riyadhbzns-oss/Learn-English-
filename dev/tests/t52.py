# delayed game steps must not leak into a new game started right after leaving the old one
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
    def start(g):
        pg.click('[data-v=games]');pg.click(f'[data-fz=pick][data-g={g}]');pg.click('[data-fz=lv][data-lv=easy]');pg.click('[data-fz=solo]');pg.wait_for_timeout(60)
    # leave the old game and start another within the same tick, like a very quick player
    def jump(g):
        pg.evaluate("""g=>{const c=s=>document.querySelector(s).click();c('[data-fz=quit]');c(`[data-fz=pick][data-g=${g}]`);c('[data-fz=solo]')}""",g)
    def solve_hang():
        for c in sorted(set(pg.evaluate("(H=>H.ws[H.i].w.toUpperCase())(__T().FZ.hg)"))):pg.keyboard.press(c.lower())
    def solve_mem():
        for i in range(pg.evaluate("__T().FZ.mem.n")):
            for j in pg.evaluate("i=>__T().FZ.mem.cards.map((c,j)=>c.i==i?j:-1).filter(j=>j>=0)",i):pg.click(f'[data-fzm="{j}"]')
    def solve_item():
        pg.evaluate("""()=>{const n=__T().FZ.cur;for(let k=0;k<60&&!n.done;k++){const c=__T().FZ.cur,j=c.tk?c.tl.findIndex((t,j)=>!c.used.includes(j)&&t.w===c.tk[c.used.length]):c.tl.findIndex((t,j)=>!c.used.includes(j)&&t.c===c.L[c.used.length]);document.querySelector(`[data-${c.tk?'fzt':'fzl'}="${j}"]`).click()}}""")
    start('hang');solve_hang()
    if not pg.query_selector('.slots.ok'):bad.append('hangman word not solved')
    jump('hang');pg.wait_for_timeout(1400)
    if pg.evaluate("__T().FZ.hg.i")!=0:bad.append('old hangman timer skipped a word in the new game')
    pg.click('[data-fz=quit]')
    start('spell');solve_item();jump('ord');pg.wait_for_timeout(1400)
    if pg.evaluate("__T().FZ.i")!=0:bad.append('old spelling timer skipped a sentence in the new game')
    solve_item();pg.wait_for_timeout(1900)
    if pg.evaluate("__T().FZ.i")!=1:bad.append('sentence game no longer advances')
    pg.click('[data-fz=quit]')
    start('mem');solve_mem();jump('rush');pg.wait_for_timeout(900)
    if not pg.evaluate("!!(__T().FZ&&__T().FZ.g=='rush')"):bad.append('old memory timer ended the new game')
    else:pg.click('[data-fz=quit]')
    start('mem');solve_mem();pg.wait_for_timeout(900)
    if not pg.query_selector('.fzres'):bad.append('memory game did not finish normally')
    print(errs+bad)
