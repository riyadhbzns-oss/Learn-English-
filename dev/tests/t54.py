# points (XP, game points, records, badges) must survive restore, failed sends and an old backup
import os as _os,json as J
_D=_os.path.dirname(_os.path.abspath(__file__))
from mock import handler,DB
from playwright.sync_api import sync_playwright
bad=[]
html=lambda:open(_os.path.join(_D,'..','test.html'),encoding='utf-8').read()
with sync_playwright() as p:
    b=p.chromium.launch();errs=[];mode={'v':''}
    def hd(route,req):
        if req.method=='POST' and mode['v']=='html':return route.fulfill(status=200,content_type='text/html',body='<html>Service invoked too many times</html>',headers={'Access-Control-Allow-Origin':'*'})
        if req.method=='POST' and mode['v']=='busy':return route.fulfill(status=200,body='{"ok":false,"error":"busy"}',headers={'Access-Control-Allow-Origin':'*'})
        return handler(route,req)
    def page():
        pg=b.new_context(viewport={'width':390,'height':844}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',hd);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
        pg.route('http://app.test/**',lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html()) if 'test.html' in r.request.url else r.fulfill(status=404,body=''))
        pg.goto('http://app.test/test.html');pg.wait_for_timeout(300);return pg
    def seed(pg,o):pg.evaluate("o=>localStorage.setItem('v320',JSON.stringify(o))",o);pg.reload();pg.wait_for_timeout(500)
    S=lambda pg,k:pg.evaluate("k=>__T().S[k]",k)
    base={'name':'ENG','uid':'uengtest','ob':{'done':1},'k':{'1':1},'h':[{'pct':80,'at':1}],'view':'home','day':{'2026-12-01':30,'2026-12-02':25}}
    full={**base,'xpf':1,'xp':640,'gpts':90,'gmn':12,'wins':3,'gm':{'mem':700},'tour':{'202651':900},'bdg':{'g1':5},'dl':{'2026-12-02':{'r':1,'l':1,'g':1,'done':1}}}
    # 1) points reach the sheet without any new activity, then come back on a new device
    a=page();seed(a,full);a.wait_for_timeout(4200)
    if J.loads(DB['prog'].get('uengtest',{'data':'{}'})['data']).get('pt',{}).get('xp')!=640:bad.append('points not uploaded')
    DB['prog'].setdefault('uengtest',{'name':'ENG','data':J.dumps({k:base[k] for k in('k','h','day')})})
    c=page();c.click('[data-gen=m]');c.fill('#nm','ENG');c.click('#rf button[type=submit]');c.wait_for_timeout(800);c.click('[data-fr]');c.wait_for_timeout(800)
    for k in('gpts','gmn','wins','gm','tour'):
        if S(c,k)!=full[k]:bad.append(f'{k} lost on restore: {S(c,k)}')
    if (S(c,'xp') or 0)<640:bad.append(f"xp lost on restore: {S(c,'xp')}")
    if 'g1' not in (S(c,'bdg') or {}):bad.append('badge lost on restore')
    # 2) same account, device that lost its points: healed from the sheet, sheet never lowered
    d=page();seed(d,{**base,'xpf':1,'xp':5});d.wait_for_timeout(4200)
    if S(d,'xp')!=640 or S(d,'gpts')!=90:bad.append('device with lost points not healed')
    if J.loads(DB['prog']['uengtest']['data']).get('pt',{}).get('xp',0)<640:bad.append('sheet points lowered')
    # 3) old backup without points + device already hurt: XP rebuilt from the activity log, once
    DB['prog']['uold1']={'name':'old','data':J.dumps({'k':{'1':1},'h':[],'day':base['day']})}
    e=page();e.click('[data-gen=m]');e.fill('#nm','old');e.click('#rf button[type=submit]');e.wait_for_timeout(800);e.click('[data-fr]');e.wait_for_timeout(500)
    if S(e,'xp')!=55:bad.append(f"xp not rebuilt from old backup: {S(e,'xp')}")
    f=page();seed(f,{**base,'uid':'uhurt','ob':{'done':1,'old':1},'xp':2})
    if S(f,'xp')!=55:bad.append(f"hurt device not repaired: {S(f,'xp')}")
    # 4) error page / busy answer with HTTP 200 must be kept and sent later
    for m in('html','busy'):
        g=page();seed(g,{**base,'uid':'usend'+m,'xpf':1});mode['v']=m
        g.evaluate("document.querySelector('[data-v=games]').click();document.querySelector('[data-fz=pick][data-g=mem]').click();document.querySelector('[data-fz=solo]').click()")
        for i in range(g.evaluate("__T().FZ.mem.n")):
            for j in g.evaluate("i=>__T().FZ.mem.cards.map((c,j)=>c.i==i?j:-1).filter(j=>j>=0)",i):g.evaluate("j=>document.querySelector(`[data-fzm=\"${j}\"]`).click()",j)
        g.wait_for_timeout(1500)
        q=g.evaluate("JSON.parse(localStorage.getItem('v320o')||'[]').filter(x=>x.type=='game').length")
        if q!=1:bad.append(f'{m}: game points not kept for retry ({q})')
        mode['v']='';g.evaluate("dispatchEvent(new Event('online'))");g.wait_for_timeout(5000)
        n=len([r for r in DB['rows'] if r.get('uid')=='usend'+m and r.get('type')=='game'])
        if n!=1:bad.append(f'{m}: game points sent {n} times')
    # 5) a huge progress file must stay readable after the server's 49000 cut
    h=page();big={**full,'uid':'ubig','k':{str(i):1700000000000 for i in range(1,1141)},'seen':{str(i):1 for i in range(1,1141)},'x':{str(i):1 for i in range(1,1141)},'srs':{str(i):[5,20500] for i in range(1,1141)}}
    seed(h,big);h.wait_for_timeout(4200);z=DB['prog'].get('ubig',{'data':''})['data']
    if not z or len(z)>49000:bad.append(f'progress too big: {len(z)}')
    print(errs+bad)
