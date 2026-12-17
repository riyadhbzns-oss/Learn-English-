import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler
from playwright.sync_api import sync_playwright
LIVE=open(LIVE_PATH,encoding='utf-8').read()
def app(r):
    u=r.request.url
    if u.split('?')[0].endswith('/'):return r.fulfill(status=200,content_type='text/html; charset=utf-8',body=LIVE)
    return r.fulfill(status=404,body='')
UA={'iphone_safari':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
'iphone_whatsapp':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.1',
'android_chrome':'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'}
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for k,ua in UA.items():
        ctx=b.new_context(viewport={'width':390,'height':844},user_agent=ua,service_workers='block');pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());pg.route('https://app.test/**',app)
        pg.goto('https://app.test/');pg.wait_for_timeout(400)
        if k=='android_chrome':
            pg.evaluate("(()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{window.__prompted=1};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e)})()");pg.wait_for_timeout(300)
        pg.screenshot(path=_os.path.join(OUT,f'ig_{k}.png'));print(k,'| shown:',bool(pg.query_selector('#ig')),'|',pg.inner_text('#ig .igc')[:110].replace('\n',' '))
        if k=='android_chrome':pg.click('[data-ig=go]');pg.wait_for_timeout(300);print('  prompted:',pg.evaluate('window.__prompted'),'closed:',not pg.query_selector('#ig'))
        else:
            pg.click('[data-ig=skip]');pg.reload();pg.wait_for_timeout(400);print('  after skip+reload shown again:',bool(pg.query_selector('#ig')),'| reg form under:',bool(pg.query_selector('#nm')))
    ctx=b.new_context(viewport={'width':390,'height':844},user_agent=UA['iphone_safari']);pg=ctx.new_page();pg.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")
    pg.route('https://app.test/**',app);pg.route('**/script.google.com/**',handler);pg.goto('https://app.test/');pg.wait_for_timeout(400);print('installed app -> shown:',bool(pg.query_selector('#ig')))
    print(errs)
