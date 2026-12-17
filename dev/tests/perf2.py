import os as _os,time,sys
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test_ui2.html')
from mock import handler
from playwright.sync_api import sync_playwright
DELAY=float(sys.argv[1]) if len(sys.argv)>1 else 3
def slow(route,req):
    time.sleep(0);return handler(route,req)
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':390,'height':844});pg=ctx.new_page();e=[];pg.on('pageerror',lambda x:e.append(str(x)))
    cdp=ctx.new_cdp_session(pg);cdp.send('Emulation.setCPUThrottlingRate',{'rate':6})
    import threading
    def delayed(route,req):
        threading.Timer(DELAY,lambda:None).start()
        return handler(route,req)
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_selector('#nm');pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click();pg.evaluate("(t=>{t.S.ob={done:1};for(let i=0;i<150;i++)t.S.h.push({pct:80,correct:8,total:10,at:Date.now()-i*36e5,modes:['mean'],wrong:['apple']});const d=new Date();for(let i=0;i<80;i++){const z=new Date(d);z.setDate(z.getDate()-i);t.S.day[z.toISOString().slice(0,10)]=30}})(__T())")
    # now simulate slow server on reload
    pg.unroute('**/script.google.com/**')
    def slowh(route,req):
        time.sleep(DELAY);return handler(route,req)
    pg.route('**/script.google.com/**',slowh)
    pg.add_init_script("new MutationObserver((m,o)=>{if(document.querySelector('.h2c')&&!window.__shown){window.__shown=performance.now();o.disconnect()}}).observe(document,{subtree:true,childList:true})")
    pg.reload();pg.wait_for_selector('.h2c',timeout=60000);pg.wait_for_timeout(int(DELAY*1000)+500);print('reload -> home visible after %.2fs (server delay %.1fs, CPU 6x slower)'%(pg.evaluate('window.__shown')/1000,DELAY))
    pg.unroute('**/script.google.com/**');pg.route('**/script.google.com/**',handler)
    R={}
    for v in ['home','learnhub','games','test','me','home','learnhub']:
        t=time.time();pg.click(f'#bnav [data-v={v}]');pg.evaluate('new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))');R.setdefault(v,[]).append(round((time.time()-t)*1000))
    pg.click('#bnav [data-v=learnhub]');t=time.time();pg.click('.jmcard');pg.evaluate('new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))');R['journey']=[round((time.time()-t)*1000)]
    pg.click('#bnav [data-v=me]');t=time.time();pg.click('[data-mea=mine]');pg.evaluate('new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))');R['mine']=[round((time.time()-t)*1000)]
    print('view ms:',R)
    prof=pg.evaluate("""(()=>{const f={streak:()=>streakNow(),lv:()=>lvInfo(),jm:()=>jmCard(),dl:()=>dlCard(),badges:()=>checkBadges(),home:()=>home(),mascot:()=>mascot('happy','',90)};const o={};for(const k in f){const t=performance.now();for(let i=0;i<5;i++)f[k]();o[k]=Math.round((performance.now()-t)/5*10)/10}return o})()""")
    print('fn ms (6x CPU):',prof);print(e)
