import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler,DB
from playwright.sync_api import sync_playwright
VIEWS=['home','test','learn','grammar','phrases','stories','games','mine']
SKIP={'quit','avatar','bkup','rename','users','share','sndtog','gentog','obhide','instgo','padd','start','obgo','tour','solo','pp','inv','dare','reply','lstart','tourgo','plstart'}
with sync_playwright() as p:
    b=p.chromium.launch();errs=[];dead=[]
    pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:d.dismiss())
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click()
    tested=0
    for v in VIEWS:
        pg.click(f'[data-v={v}]');pg.wait_for_timeout(250)
        sels=pg.eval_on_selector_all('#stage button:not([disabled])','e=>e.map((x,i)=>{const k=Object.keys(x.dataset)[0];return k?`[data-${k.replace(/[A-Z]/g,m=>"-"+m.toLowerCase())}="${x.dataset[k]}"]`:null}).filter(Boolean)')
        for s in dict.fromkeys(sels):
            val=s.split('"')[1]
            if val in SKIP:continue
            pg.click(f'[data-v={v}]');pg.wait_for_timeout(150)
            el=pg.query_selector('#stage '+s)
            if not el or not el.is_visible():continue
            before=pg.inner_html('body');url=pg.url
            try:el.click(timeout=2000)
            except Exception as e:continue
            pg.wait_for_timeout(250);tested+=1
            if pg.inner_html('body')==before:dead.append((v,s))
    print('buttons tested',tested);print('no reaction:',dead);print(errs[:5])
