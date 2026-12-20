# leaderboard: general (all-time) ranking text with the new sheet code, 7-day text while the old code is still deployed
import os as _os,json as J
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test.html')
from mock import handler
from playwright.sync_api import sync_playwright
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch();errs=[];new={'v':0}
    def hd(route,req):
        if 'action=board' in req.url:
            o={'ok':True,'top':[{'name':'ENG','pts':37,'t':28,'g':9,'me':False}],'me':None,'tour':[],'tme':None}
            if new['v']:o['total']=1
            return route.fulfill(status=200,body=J.dumps(o),headers={'Access-Control-Allow-Origin':'*'})
        return handler(route,req)
    pg=b.new_page(viewport={'width':360,'height':780});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',hd);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(TEST);pg.evaluate("localStorage.setItem('v320',JSON.stringify({name:'s',uid:'utest1',ob:{done:1},view:'board',pub:2}))")
    for v,t in((0,'7 أيام'),(1,'الترتيب العام')):
        new['v']=v;pg.reload();pg.wait_for_timeout(900)
        if t not in pg.inner_text('#blsub'):bad.append(f'wrong text {v}: '+pg.inner_text('#blsub'))
        if 'ENG' not in pg.inner_text('.board'):bad.append('board not drawn')
    _os.makedirs(_os.path.join(_D,'..','out'),exist_ok=True);pg.screenshot(path=_os.path.join(_D,'..','out','board.png'))
    print(errs+bad)
