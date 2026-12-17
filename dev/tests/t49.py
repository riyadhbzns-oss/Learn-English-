import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test_ui2.html');OUT=_os.path.join(_D,'..','out');_os.makedirs(OUT,exist_ok=True)
from mock import handler,DB
from playwright.sync_api import sync_playwright
def answer_all(pg,correct=True):
    for k in range(60):
        if pg.query_selector('.res'):return
        pg.evaluate("""c=>{const t=__T(),q=t.R.qs[t.R.i];if(!q||q.a)return;
          if(q.t=='tf'){const truth=q.shown.m==q.x.m;const want=(truth===c)?'1':'0';document.querySelector('[data-tf="'+want+'"]').click();return}
          if(q.t=='spell'){const L=c?q.L:q.L.slice().reverse();for(const ch of L){const b=[...document.querySelectorAll('[data-t]')].find(x=>!x.classList.contains('used')&&x.textContent==ch);if(b)b.click()}return}
          const o=[...document.querySelectorAll('.opt:not([disabled])')];const hit=o.find(x=>{const tx=x.textContent.trim();return tx==q.x.m||tx==q.x.w||tx==(q.x.p||'#')});
          ((c?hit:o.find(x=>x!==hit))||o[0])?.click()}""",correct)
        pg.wait_for_timeout(150);nx=pg.query_selector('[data-a=nextq]')
        if nx:nx.click()
        pg.wait_for_timeout(120)
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click();pg.evaluate("__T().S.ob={done:1}")
    pg.click('#bnav [data-v=learnhub]');print('jm card:',pg.inner_text('.jmcard small'))
    pg.click('.jmcard');pg.wait_for_timeout(400);print('overflow:',pg.evaluate('document.documentElement.scrollWidth-innerWidth'));n=pg.eval_on_selector_all('.jmn','e=>e.length');print('stations:',n,'open:',pg.eval_on_selector_all('.jmn.open','e=>e.length'),'tab:',pg.eval_on_selector('#bnav [aria-current=page]','e=>e.dataset.v'))
    pg.screenshot(path=_os.path.join(OUT,'jm_map.png'))
    pg.click('[data-jm="3"]',force=True);pg.wait_for_timeout(200);print('locked toast/no sheet:',not pg.query_selector('#jms'))
    pg.click('[data-jm="0"]',force=True);pg.wait_for_timeout(200);pg.screenshot(path=_os.path.join(OUT,'jm_sheet.png'));print('sheet words:',pg.eval_on_selector_all('.jmw span','e=>e.length'))
    pg.click('[data-jma=test]');pg.wait_for_timeout(300);print('test n:',pg.evaluate("__T().R.qs.length"),'tag:',pg.evaluate("JSON.stringify(__T().R.tag||null)"))
    # force pass via TAG: answer, then check
    answer_all(pg,True);pg.wait_for_timeout(1200)
    print('result banner:',pg.inner_text('.jmres').replace('\n',' ') if pg.query_selector('.jmres') else None,'| S.jm:',pg.evaluate("JSON.stringify(__T().S.jm)"))
    pg.screenshot(path=_os.path.join(OUT,'jm_res.png'))
    # simulate passing 4 stations, gift station 5
    pg.evaluate("(t=>{const S=t.S;S.jm=S.jm||{};})(__T())")
    keys=pg.evaluate("(()=>{return null})()")
    pg.click('[data-a=journey]') if pg.query_selector('[data-a=journey]') else None;pg.wait_for_timeout(300)
    print('open after pass:',pg.eval_on_selector_all('.jmn.open,.jmn.done','e=>e.length'))
    # learn flow from sheet
    pg.click('.jmn.cur',force=True);pg.click('[data-jma=learn]');pg.wait_for_timeout(300);print('learn words:',pg.evaluate("__T().LS.words.length"))
    pg.click('#bnav [data-v=home]');print('home jm card:',bool(pg.query_selector('.jmcard')))
    pg.click('#bnav [data-v=learnhub]');pg.click('.jmcard');pg.wait_for_timeout(300)
    pg.click('.jmn.cur',force=True);pg.click('[data-jma=test]');pg.wait_for_timeout(300);answer_all(pg,False);pg.wait_for_timeout(800)
    print('fail banner:',pg.inner_text('.jmres b'),'| stars st2:',pg.evaluate("JSON.stringify(__T().S.jm)"))
    pg.evaluate("(t=>{const S=t.S;for(const k of ['fun-1','fun-2','fun-3','fun-4','fun-5','fun-6','fun-7','fun-8'])S.jm[k]=1})(__T())")
    pg.click('#bnav [data-v=learnhub]');pg.click('.jmcard');pg.wait_for_timeout(400);print('current is boss:',pg.eval_on_selector('.jmn.cur','e=>e.className'))
    pg.screenshot(path=_os.path.join(OUT,'jm_map2.png'))
    pg.click('.jmn.cur',force=True);pg.click('[data-jma=test]');pg.wait_for_timeout(300);print('boss questions:',pg.evaluate("__T().R.qs.length"));xp0=pg.evaluate("__T().S.xp||0")
    answer_all(pg,True);pg.wait_for_timeout(1200);print('boss banner:',pg.inner_text('.jmres b'),'xp gained:',pg.evaluate("__T().S.xp||0")-xp0,'boss count',pg.evaluate("__T().S.jmBoss"))
    print(errs)
