import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
    x=pg.query_selector('[data-a=plskip]');x and x.click();pg.click('[data-v=home]');pg.evaluate("(t=>{t.S.xp=3000;t.S.av={shirt:'#E5615B',hat:'cap'}})(__T())")
    pg.click('.hlv');print('migrated b1 outfit:',pg.evaluate("JSON.stringify(__T().S.av.per)"))
    for ch in ['b1','b3','g1','g2']:
        pg.click(f'[data-avch={ch}]');pg.wait_for_timeout(150)
        secs=pg.eval_on_selector_all('#stage h3.fzh','e=>e.map(x=>x.textContent)');its=pg.eval_on_selector_all('[data-av]','e=>[...new Set(e.map(x=>x.dataset.av+":"+(x.dataset.v||"-")))].join(" ")')
        print(ch,secs[1:],'|',its)
    pg.click('[data-avch=b3]');pg.click('[data-av=km][data-v=massar]');pg.click('[data-av=shirt][data-v="#1F3A5F"]')
    pg.click('[data-avch=g2]');pg.click('[data-av=hj][data-v=pat]');pg.click('[data-av=hat][data-v=pin]')
    pg.click('[data-avch=g1]');pg.click('[data-av=hat][data-v=flower]')
    print('per outfits:',pg.evaluate("JSON.stringify(__T().S.av.per)"))
    html=pg.evaluate("""(()=>{const t=__T(),r=[];for(const c of ['b1','b3','g1','g2']){t.S.av.ch=c;t.S.gender=c[0]=='b'?'m':'f';r.push(mascot('happy','',120))}t.S.av.ch='b3';t.S.gender='m';t.S.av.per.b3.km='massar2';r.push(mascot('cheer','trophy',120));t.S.av.per.b3.km='color';r.push(mascot('happy','',120));return r.join('')})()""")
    pg.set_content('<body style="margin:0;background:#eef4f3">'+html+'</body>');pg.screenshot(path=_os.path.join(OUT,f'per.png'))
    print(errs)
