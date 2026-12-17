import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
import datetime
from mock import handler,DB
from playwright.sync_api import sync_playwright
FAKE="""navigator.mediaDevices=navigator.mediaDevices||{};navigator.mediaDevices.getUserMedia=async()=>({getTracks:()=>[{stop(){}}]});
window.MediaRecorder=class{constructor(){this.state='inactive';this.mimeType='audio/webm'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable&&this.ondataavailable({data:new Blob(['x'])});this.onstop&&this.onstop()}};
HTMLMediaElement.prototype.play=function(){return Promise.resolve()}"""
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script(FAKE)
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=f]');pg.fill('#nm','ريم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click();pg.click('[data-v=home]');pg.click('[data-a=obhide]')
    print('daily card:',pg.inner_text('.dlc .dlh').replace('\n',' '),'| level chip:',pg.inner_text('.hlv'))
    # daily: learn 3 words
    pg.click('[data-dl=l]');pg.wait_for_timeout(300)
    for k in range(60):
        if pg.query_selector('.mres'):break
        if pg.query_selector('[data-lt]') and not pg.query_selector('.slots.ok,.slots.bad'):
            w=pg.evaluate("(t=>t.LS.words[t.LS.i].w)(__T())")
            for c in w.lower():pg.evaluate("c=>{const a=[...document.querySelectorAll('[data-lt]:not(.used)')];a.find(x=>x.textContent==c).click()}",c)
            pg.wait_for_timeout(2500);continue
        n=pg.query_selector('[data-a=lnext]') or pg.query_selector('[data-a=lyes]')
        if n:n.click();pg.wait_for_timeout(150);continue
        print('stuck',pg.eval_on_selector_all('[data-a]','e=>e.map(x=>x.dataset.a)'));break
    print('learn done:',pg.inner_text('.mres p'));pg.click('[data-a=home]')
    # daily: review/quick test
    pg.click('[data-dl=r]');pg.wait_for_timeout(300)
    for k in range(12):
        if pg.query_selector('.res'):break
        el=pg.query_selector('.opt:not([disabled])')
        if el:el.click()
        pg.wait_for_timeout(200);nx=pg.query_selector('[data-a=nextq]')
        if nx:nx.click()
        pg.wait_for_timeout(150)
    print('quick test done:',bool(pg.query_selector('.res')))
    # daily: game
    pg.click('[data-v=home]');pg.click('[data-dl=g]');pg.wait_for_timeout(300);g=pg.evaluate("__T().FZ.g");print('daily game:',g)
    pg.evaluate("(()=>{})()")
    pg.click('[data-fz=quit]')
    print('dl state:',pg.evaluate("JSON.stringify(__T().S.dl)"))
    # dictation game
    pg.click('[data-fz=pick][data-g=dict]');pg.click('[data-fz=solo]');pg.wait_for_timeout(300)
    for k in range(5):
        it=pg.evaluate("(f=>f.dc.items[f.dc.i][0])(__T().FZ)")
        pg.fill('#dtx',it if k!=1 else it.split(' ',2)[-1]);pg.click('[data-fz=dchk]');pg.wait_for_timeout(200)
        if k==1:pg.screenshot(path=_os.path.join(OUT,f'x_dict.png'))
        pg.click('[data-fz=dnext]');pg.wait_for_timeout(200)
    pg.wait_for_selector('.fzres');print('dict:',pg.inner_text('.fzres .score'))
    print('xp:',pg.evaluate("__T().S.xp"),'badges:',list(pg.evaluate("__T().S.bdg").keys()))
    # avatar
    pg.click('[data-v=home]');pg.click('.hlv');pg.wait_for_timeout(200);print('studio locked items:',pg.eval_on_selector_all('.avo:disabled','e=>e.length'),'open:',pg.eval_on_selector_all('.avo:not(:disabled)','e=>e.length'))
    pg.evaluate("__T().S.xp=900");pg.click('[data-v=home]');pg.click('.hlv');pg.click('[data-av=hat][data-v=grad]');pg.click('[data-av=gl][data-v=round]');pg.click('[data-av=shirt][data-v="#8E62B5"]')
    pg.screenshot(path=_os.path.join(OUT,f'x_avatar.png'),full_page=True)
    # recording
    pg.click('[data-v=phrases]');pg.click('[data-ph]') if pg.query_selector('[data-ph]') else None;pg.wait_for_timeout(200)
    r=pg.query_selector('[data-rec]');print('rec button on phrases:',bool(r));r.click();pg.wait_for_timeout(200);r.click();pg.wait_for_timeout(200);print('play visible:',pg.is_visible('.recw [data-recplay]'),'recN',pg.evaluate("__T().S.recN"))
    # nickname
    pg.click('[data-v=mine]');pg.wait_for_timeout(300);pg.fill('#nick','النجمة');pg.click('[data-a=nicksave]');pg.wait_for_timeout(300);print('nick posted:',[r.get('nick') for r in DB['rows'] if r.get('type')=='pub'][-1:])
    pg.screenshot(path=_os.path.join(OUT,f'x_mine.png'),full_page=True)
    # streak freeze
    print('streak with 1 gap:',pg.evaluate("""(()=>{const t=__T();const d=new Date(),o={};const f=x=>x.toISOString().slice(0,10);for(let i=0;i<10;i++){if(i==3)continue;const z=new Date(d);z.setDate(z.getDate()-i);o[f(z)]=99}t.S.day=o;return 1})()"""))
    pg.click('[data-v=home]');print('home streak text:',pg.inner_text('.streak')[:40])
    print(errs)
