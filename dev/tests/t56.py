# in-app challenge invites: sender -> recipient sees card on home, accepts, same sentences; link in fresh browser offers restore and keeps the challenge
import os as _os,json
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test_ui2.html')
from mock import handler,DB
from playwright.sync_api import sync_playwright
def reg(pg,n,g='m'):
    pg.goto(TEST);pg.wait_for_timeout(400);pg.click(f'[data-gen={g}]');pg.fill('#nm',n);pg.click('#rf button[type=submit]');pg.wait_for_timeout(500)
    x=pg.query_selector('[data-a=plskip]');x and x.click();pg.wait_for_timeout(200)
def play_ord(pg):
    for k in range(300):
        if pg.query_selector('.fzres'):return
        F=pg.evaluate("(f=>f&&f.cur?{done:f.cur.done,tk:f.cur.tk,used:f.cur.used.length}:null)(__T().FZ)")
        if not F or F.get('done'):pg.wait_for_timeout(250);continue
        w=F['tk'][F['used']];pg.evaluate("([w])=>{const b=[...document.querySelectorAll('[data-fzt]:not([disabled])')].find(x=>x.textContent==w);b&&b.click()}",[w])
    pg.wait_for_selector('.fzres',timeout=10000)
res=[]
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def ctx():
        c=b.new_context(viewport={'width':390,'height':844});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());return pg
    A=ctx();reg(A,'أحمد')
    B=ctx();reg(B,'مريم سالم','f')
    A.evaluate("__T().go('games')");A.wait_for_timeout(200);A.click('[data-fz=pick][data-g=ord]');A.click('[data-fz=inv]');A.wait_for_timeout(200)
    mine=A.evaluate("__T().FZ.items.map(x=>x[0])");play_ord(A)
    A.click('[data-fz=dare]');A.wait_for_timeout(200);A.fill('#invto','مريم  سالم');A.click('#invf button[type=submit]');A.wait_for_timeout(600)
    res.append(('sent',len(DB['inv'])==1 and not A.query_selector('#shs')))
    B.evaluate("__T().loadInv(1)");B.wait_for_timeout(600);c=B.query_selector('.h2row.inv');res.append(('card on home',bool(c) and 'أحمد' in c.inner_text()))
    B.reload();B.wait_for_timeout(1500);res.append(('card after reopen',bool(B.query_selector('.h2row.inv'))))
    B.click('.h2row.inv');B.wait_for_timeout(400);res.append(('invite screen','يتحدّاك' in B.inner_text('#stage')))
    B.click('[data-fz=accept]');B.wait_for_timeout(200);res.append(('same sentences',B.evaluate("__T().FZ.items.map(x=>x[0])")==mine))
    play_ord(B);B.click('[data-fz=reply]');B.wait_for_timeout(200);res.append(('reply prefilled',B.input_value('#invto')=='أحمد'))
    B.click('#invf button[type=submit]');B.wait_for_timeout(600)
    B.evaluate("__T().go('home')");B.wait_for_timeout(300);res.append(('seen card gone',not B.query_selector('.h2row.inv')))
    A.evaluate("__T().go('home')");A.evaluate("__T().loadInv(1)");A.wait_for_timeout(600);A.click('.h2row.inv');A.wait_for_timeout(400);res.append(('result screen',bool(A.query_selector('.fzres .fzvs'))))
    # link opened in a fresh browser: banner + name restore keeps the challenge
    o=DB['inv'][0]['o'];import base64
    frag='fz='+base64.urlsafe_b64encode(json.dumps(o,ensure_ascii=False).encode()).decode().rstrip('=')
    link=A.evaluate("([o])=>__T().APPURL()+'#fz='+__T().b64e(o)",[o]);frag=link.split('#',1)[1]
    C=ctx();C.goto(TEST+'#'+frag);C.wait_for_timeout(600);res.append(('fresh banner','يتحدّاك' in C.inner_text('#stage')))
    # paste field in hub
    B.evaluate("__T().go('games')");B.wait_for_timeout(200);B.click('.fzpaste summary');B.fill('#fzpf input',link);B.click('#fzpf button');B.wait_for_timeout(400)
    res.append(('paste opens challenge',bool(B.query_selector('[data-fz=accept]'))))
    for n,v in res:print(('ok  ' if v else 'FAIL'),n)
    print(errs)
    if errs or not all(v for _,v in res):raise SystemExit(1)
