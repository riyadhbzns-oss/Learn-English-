import os as _os,json,base64
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test.html')
from mock import handler,DB
from playwright.sync_api import sync_playwright
def play_ord(pg):
    for k in range(300):
        if pg.query_selector('.fzres, [data-fz=ppgo]'):return
        F=pg.evaluate("(f=>f&&f.cur?{done:f.cur.done,tk:f.cur.tk,used:f.cur.used.length,tl:f.cur.tl}:null)(__T().FZ)")
        if not F or F.get('done'):pg.wait_for_timeout(250);continue
        want=F['tk'][F['used']];pg.evaluate("([w])=>{const b=[...document.querySelectorAll('[data-fzt]:not([disabled])')].find(x=>x.textContent==w);b&&b.click()}",[want])
    pg.wait_for_selector('.fzres, [data-fz=ppgo]',timeout=10000)
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def page():
        pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());return pg
    pg=page();pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click()
    total=pg.evaluate("__T().FZ===null?0:0")
    seen=[];rounds=14
    for k in range(rounds):
        pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=ord]');pg.click('[data-fz=lv][data-lv=easy]')
        pg.evaluate("(()=>{document.querySelector('[data-fz=solo]').click()})()");pg.wait_for_timeout(100)
        items=pg.evaluate("__T().FZ.items.map(x=>x[0])");seen+=items;pg.click('[data-fz=quit]')
    print('rounds',rounds,'sentences shown',len(seen),'unique',len(set(seen)))
    pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=ord]');pg.click('[data-fz=solo]');nxt=pg.evaluate("__T().FZ.items.map(x=>x[0])");print('after full cycle, repeats from last 2 rounds:',len(set(nxt)&set(seen[-10:])))
    pg.click('[data-fz=quit]')
    # dictation also unique
    d=[]
    for k in range(3):
        pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=dict]');pg.click('[data-fz=lv][data-lv=hard]');pg.click('[data-fz=solo]');pg.wait_for_timeout(100);d+=pg.evaluate("__T().FZ.dc.items.map(x=>x[0])");pg.click('[data-fz=quit]')
    print('dict 3 rounds unique:',len(set(d)),'of',len(d))
    # dare link carries same sentences
    pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=ord]');pg.click('[data-fz=lv][data-lv=mid]');pg.click('[data-fz=inv]');pg.wait_for_timeout(100)
    mine=pg.evaluate("__T().FZ.items.map(x=>x[0])");play_ord(pg)
    pg.evaluate("delete navigator.share");pg.click('[data-fz=dare]');pg.wait_for_timeout(300);pg.click('[data-sh=link]');pg.wait_for_timeout(300);link=pg.input_value('#shs input');frag=link.split('#',1)[1]
    o=json.loads(base64.urlsafe_b64decode(frag[3:]+'=='));print('link has p:',o.get('p'))
    q=page();q.goto(TEST+'#'+frag);q.wait_for_timeout(400);q.click('[data-gen=f]');q.fill('#nm','خالد');q.click('#rf button[type=submit]');q.wait_for_timeout(600)
    q.click('[data-fz=accept]');q.wait_for_timeout(200);theirs=q.evaluate("__T().FZ.items.map(x=>x[0])");print('friend same sentences:',theirs==mine)
    # pass and play same sentences
    pg.click('[data-sh=close]');pg.click('[data-fz=hub]');pg.click('[data-fz=pick][data-g=ord]');pg.click('[data-fz=lv][data-lv=easy]');pg.click('[data-fz=pp]');pg.fill('#pp2','سارة');pg.click('#ppf button')
    a1=pg.evaluate("__T().FZ.items.map(x=>x[0])");play_ord(pg);pg.click('[data-fz=ppgo]');a2=pg.evaluate("__T().FZ.items.map(x=>x[0])");print('pp same sentences:',a1==a2)
    print(errs)
