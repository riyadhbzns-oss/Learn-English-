import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
import time
from mock import handler,DB
from playwright.sync_api import sync_playwright
def fin(pg):pg.wait_for_selector('.fzres',timeout=90000);pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_context(viewport={'width':390,'height':844}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=f]');pg.fill('#nm','مريم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click()
    pg.click('[data-v=games]');pg.screenshot(path=_os.path.join(OUT,f'h_hub.png'),full_page=True);print('games in hub:',pg.eval_on_selector_all('[data-fz=pick]','e=>e.length'),'| tour card:',pg.inner_text('.tourc b'))
    # memory
    pg.click('[data-fz=pick][data-g=mem]');pg.click('[data-fz=lv][data-lv=mid]');pg.click('[data-fz=solo]');pg.wait_for_timeout(200)
    cards=pg.evaluate("__T().FZ.mem.cards.map(c=>c.i)");pg.click('[data-fzm="0"]');wrong=[k for k,i in enumerate(cards) if i!=cards[0]][0];pg.click(f'[data-fzm="{wrong}"]');pg.wait_for_timeout(1000)
    pg.screenshot(path=_os.path.join(OUT,f'h_mem.png'))
    for i in sorted(set(cards)):
        a,c=[k for k,v in enumerate(cards) if v==i];pg.click(f'[data-fzm="{a}"]');pg.click(f'[data-fzm="{c}"]');pg.wait_for_timeout(60)
    fin(pg);print('mem:',pg.inner_text('.fzres .score'),'|',pg.inner_text('.fzgp'));pg.click('[data-fz=hub]')
    # balloon
    pg.click('[data-fz=pick][data-g=hang]');pg.click('[data-fz=solo]');pg.wait_for_timeout(200)
    for k in range(5):
        w=pg.evaluate("(f=>f.hg.ws[f.hg.i].w.toUpperCase())(__T().FZ)")
        if k==0:
            miss=[c for c in 'QZXJVKW' if c not in w][:2]
            for c in miss:pg.click(f'[data-fzk="{c}"]')
            pg.screenshot(path=_os.path.join(OUT,f'h_hang.png'))
        if k==1:
            for c in [c for c in 'QZXJVKWYFBP' if c not in w][:6]:pg.click(f'[data-fzk="{c}"]')
            pg.wait_for_timeout(2000);continue
        for c in dict.fromkeys(w):pg.click(f'[data-fzk="{c}"]')
        pg.wait_for_timeout(1300)
    fin(pg);print('balloon:',pg.inner_text('.fzres .score'))
    pg.click('[data-fz=hub]')
    # rush (short: answer for ~6s then wait to 60)
    pg.click('[data-fz=pick][data-g=rush]');pg.click('[data-fz=solo]');pg.wait_for_timeout(200)
    t=time.time();n=0
    while time.time()-t<8:
        j=pg.evaluate("(f=>{const q=f.ru.qs[f.ru.k];return q.o.indexOf(q.x)})(__T().FZ)");pg.click(f'[data-fzo="{j}"]');n+=1
    pg.screenshot(path=_os.path.join(OUT,f'h_rush.png'));print('rush answered',n);fin(pg);print('rush:',pg.inner_text('.fzres .score'),pg.inner_text('.fzres p >> nth=1'))
    pg.click('[data-fz=hub]')
    # word search hard
    pg.click('[data-fz=pick][data-g=ws]');pg.click('[data-fz=lv][data-lv=hard]');pg.click('[data-fz=solo]');pg.wait_for_timeout(200)
    ws=pg.evaluate("__T().FZ.wsd.words.map(w=>w.cells)");print('ws words',len(ws));pg.click('[data-fzw="0,0"]');pg.click('[data-fzw="3,1"]')
    for i,c in enumerate(ws):
        a,z=(c[-1],c[0]) if i%2 else (c[0],c[-1]);pg.click(f'[data-fzw="{a[0]},{a[1]}"]');pg.click(f'[data-fzw="{z[0]},{z[1]}"]')
        if i==2:pg.screenshot(path=_os.path.join(OUT,f'h_ws.png'),full_page=True)
    fin(pg);print('ws:',pg.inner_text('.fzres .score'))
    pg.click('[data-fz=hub]')
    # tournament
    pg.click('[data-fz=tour]');g=pg.evaluate("__T().FZ.g");print('tour game:',g,'seed',pg.evaluate("__T().FZ.seed"));pg.click('[data-fz=quit]')
    pg.evaluate("(()=>{})()")
    DB['rows'].append({'type':'game','uid':'zz','name':'سارة','pts':40,'tour':1,'wk':str(pg.evaluate("1")),'c':1500})
    pg.click('[data-v=home]');pg.click('[data-a=board]');pg.wait_for_timeout(1200);pg.screenshot(path=_os.path.join(OUT,f'h_board.png'),full_page=True)
    print('board:',pg.inner_text('#bl').replace('\n',' | ')[:300])
    print('game rows posted:',len([r for r in DB['rows'] if r.get('type')=='game']))
    print(errs)
