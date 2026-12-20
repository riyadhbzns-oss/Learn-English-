import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
import time,re
from mock import handler,DB
from playwright.sync_api import sync_playwright
def play(pg,shot=None):
    g=pg.evaluate("__T().FZ.g");n=0
    for k in range(400):
        F=pg.evaluate("(f=>f?{g:f.g,i:f.i,n:f.items?f.items.length:0,cur:f.cur?{done:f.cur.done,tk:f.cur.tk,L:f.cur.L,used:f.cur.used.length,tl:f.cur.tl}:null}:null)(__T().FZ)")
        if not F or pg.query_selector('.fzres, [data-fz=ppgo]'):break
        if g=='cw':break
        c=F['cur']
        if not c or c.get('done'):pg.wait_for_timeout(300);continue
        if g=='ord':
            want=c['tk'][c['used']];j=[i for i,t in enumerate(c['tl']) if t['w']==want and not pg.query_selector(f'[data-fzt="{i}"][disabled]')][0]
            if k==1:
                wrong=[i for i,t in enumerate(c['tl']) if t['w']!=want][0];pg.click(f'[data-fzt="{wrong}"]')
            pg.click(f'[data-fzt="{j}"]')
        else:
            want=c['L'][c['used']];j=[i for i,t in enumerate(c['tl']) if t['c']==want and not pg.query_selector(f'[data-fzl="{i}"][disabled]')][0]
            pg.click(f'[data-fzl="{j}"]')
        if shot and k==2:pg.screenshot(path=_os.path.join(OUT,shot))
    if g=='cw':
        words=pg.evaluate("__T().FZ.cw.words.map(w=>({w:w.w,x:w.x,y:w.y,d:w.d}))")
        if shot:pg.screenshot(path=_os.path.join(OUT,shot),full_page=True)
        for wi,w in enumerate(words):
            for kk,ch in enumerate(w['w']):
                x=w['x']+(0 if w['d'] else kk);y=w['y']+(kk if w['d'] else 0);el=pg.query_selector(f'[data-fzc="{x},{y}"]')
                if el and not el.get_attribute('readonly'):
                    pg.evaluate("s=>document.querySelector(s).focus()",f'[data-fzc="{x},{y}"]');pg.keyboard.press('Backspace') if el.input_value() else None;pg.keyboard.type(ch.lower())
            if wi==2 and shot:pg.screenshot(path=_os.path.join(OUT,shot).replace('.png','2.png'),full_page=True)
    pg.wait_for_selector('.fzres, [data-fz=ppgo]',timeout=8000);pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def page():
        pg=b.new_context(viewport={'width':390,'height':844}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());return pg
    pg=page();pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=f]');pg.fill('#nm','مريم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click()
    pg.click('[data-v=home]');print('home games btn:',bool(pg.query_selector('[data-a=games]')))
    pg.click('[data-v=games]');pg.screenshot(path=_os.path.join(OUT,f'g_hub.png'),full_page=True)
    for g,lv in [('ord','hard'),('spell','mid'),('cw','easy'),('cw','hard')]:
        pg.click(f'[data-fz=pick][data-g={g}]');pg.click(f'[data-fz=lv][data-lv={lv}]');pg.click('[data-fz=solo]');pg.wait_for_timeout(300)
        t=time.time();play(pg,f'g_{g}_{lv}.png');print(g,lv,'->',pg.inner_text('.fzres .score') if pg.query_selector('.fzres .score') else '',pg.inner_text('.fzres p >> nth=1')[:80],'%.1fs'%(time.time()-t))
        pg.screenshot(path=_os.path.join(OUT,f'g_res_{g}.png'));pg.click('[data-fz=hub]')
    # challenge link
    pg.click('[data-fz=pick][data-g=spell]');pg.click('[data-fz=lv][data-lv=easy]');pg.click('[data-fz=inv]');play(pg)
    pg.evaluate("delete navigator.share");pg.click('[data-fz=dare]');pg.wait_for_timeout(300);pg.click('[data-sh=link]');pg.wait_for_timeout(300);link=pg.input_value('#shs input');print('dare link:',link[:60])
    seed=pg.evaluate("1");frag=link.split('#',1)[1]
    q=page();q.goto(TEST+'#'+frag);q.wait_for_timeout(500);print('friend unregistered sees reg:',bool(q.query_selector('#nm')))
    q.click('[data-gen=m]');q.fill('#nm','خالد');q.click('#rf button[type=submit]');q.wait_for_timeout(600);print('incoming:',q.inner_text('h2'))
    q.click('[data-fz=accept]');q.wait_for_timeout(200);w1=q.evaluate("__T().FZ.items.map(x=>x.w).join(',')");play(q)
    print('vs result:',q.inner_text('.fzvs').replace('\n',' '));q.screenshot(path=_os.path.join(OUT,f'g_vs.png'))
    q.evaluate("delete navigator.share");q.click('[data-fz=reply]');q.wait_for_timeout(300);print('reply prefilled:',q.input_value('#invto'));q.click('[data-sh=link]');q.wait_for_timeout(300);rlink=q.input_value('#shs input')
    pg.click('[data-sh=close]');pg.goto(TEST+'#'+rlink.split('#',1)[1]);pg.wait_for_timeout(700);print('reply view:',pg.inner_text('.fzres .lead'))
    # same questions check: decode
    import base64,json
    o=json.loads(base64.urlsafe_b64decode(frag[3:]+'==').decode());print('link payload:',o)
    # pass and play
    pg.click('[data-fz=hub]');pg.click('[data-fz=pick][data-g=ord]');pg.click('[data-fz=lv][data-lv=easy]');pg.click('[data-fz=pp]');pg.fill('#pp2','سارة');pg.click('#ppf button');play(pg)
    print('handoff:',pg.inner_text('h2'));pg.click('[data-fz=ppgo]');play(pg);print('pp end:',pg.inner_text('.fzres .mres p'))
    print(errs)
