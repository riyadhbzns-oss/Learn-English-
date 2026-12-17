import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler
from playwright.sync_api import sync_playwright
FAKE={'hang':"class F{start(){}stop(){}abort(){}}",
 'interim':"class F{start(){setTimeout(()=>{const alt={transcript:window.__W};const R=[alt];R.isFinal=false;this.onresult({results:[R]});setTimeout(()=>this.onend&&this.onend(),300)},400)}stop(){}abort(){}}",
 'deny':"class F{start(){setTimeout(()=>this.onerror({error:'not-allowed'}),200)}stop(){}abort(){}}"}
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for k,f in FAKE.items():
        pg=b.new_context(viewport={'width':390,'height':844}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.add_init_script("window.webkitSpeechRecognition="+f+";window.SpeechRecognition=undefined;")
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
        pg.goto(TEST);pg.wait_for_timeout(300);pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300);(pg.query_selector('[data-a=plskip]') or pg.query_selector('body')).click()
        pg.click('[data-v=learn]');pg.wait_for_timeout(300)
        # pick speak method only
        pg.evaluate("(t=>{t.S.lc.opts=['speak'];})(__T())");pg.click('[data-v=home]');pg.click('[data-v=learn]');pg.wait_for_timeout(200)
        st=pg.query_selector('[data-a=lstart]') or pg.query_selector('[data-a=lgo]')
        if st:st.click()
        pg.wait_for_timeout(300)
        m=pg.query_selector('[data-mic]')
        if not m:print(k,'no mic',pg.eval_on_selector_all('[data-a]','e=>e.map(x=>x.dataset.a)'));continue
        pg.evaluate("w=>window.__W=w",pg.get_attribute('[data-mic]','data-mic'))
        m.click();pg.wait_for_timeout(9500 if k=='hang' else 1500)
        print(k,'|',pg.inner_text('.micres'),'|',pg.inner_text('[data-mic] span'))
    print(errs)
