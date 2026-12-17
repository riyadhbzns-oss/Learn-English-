import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler,DB
from playwright.sync_api import sync_playwright
import time
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    ctx=b.new_context(viewport={'width':390,'height':844});a=ctx.new_page();a.on('pageerror',lambda e:errs.append(str(e)))
    a.route('**/script.google.com/**',handler);a.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    a.goto(TEST);a.wait_for_timeout(300);a.click('[data-gen=m]');a.fill('#nm','رياض');a.click('#rf button[type=submit]');a.wait_for_timeout(300)
    x=a.query_selector('[data-a=plskip]');x and x.click()
    now=int(time.time()*1000)
    for i,(u,nm,w) in enumerate([('s1','سارة',['apple','book']),('s2','خالد',['apple']),('s1','سارة',['apple','car'])]):
        DB['rows'].append({'type':'attempt','uid':u,'name':nm,'pct':60,'correct':6,'total':10,'wrong':w,'at':now-i*86400000,'level':'mid'})
    DB['rows'].append({'type':'game','uid':'s2','name':'خالد','correct':9,'at':now})
    a.click('#alink');a.fill('#ak','secret');a.click('#af button');a.wait_for_timeout(800)
    a.click('summary:has-text("التحليلات")');print('analytics:',a.inner_text('.anw').replace('\n',' ')[:80])
    a.click('[data-a=bkup]');a.wait_for_timeout(600);print('backup:',a.inner_text('#bkm'))
    a.click('#ctd summary')
    f='form[data-ct=word]';a.fill(f+' [name=w]','Gadget');a.fill(f+' [name=m]','حاسوب محمول');a.fill(f+' [name=e]','This gadget is very useful.');a.fill(f+' [name=p]','💻');a.click(f+' button');a.wait_for_timeout(700)
    print('msg:',a.inner_text('#ctm'))
    f='form[data-ct=sent]';a.fill(f+' [name=en]','My teacher gave us a very interesting project today.');a.fill(f+' [name=ar]','أعطانا معلمنا مشروعاً ممتعاً اليوم.');a.select_option(f+' [name=lv]','easy');a.click(f+' button');a.wait_for_timeout(700)
    f='form[data-ct=story]';a.fill(f+' [name=ar]','رحلة المدرسة');a.fill(f+' [name=en]','The School Trip');a.fill(f+' [name=s]','We went to the zoo. | ذهبنا إلى الحديقة.\nWe saw a lion. | رأينا أسداً.\nIt was fun. | كان ممتعاً.');a.fill(f+' [name=q]','أين ذهبوا؟ | إلى الحديقة | إلى البحر | إلى السوق | إلى البيت');a.click(f+' button');a.wait_for_timeout(700)
    print('content items:',[(i['id'],i['t']) for i in DB['ct']])
    a.screenshot(path=_os.path.join(OUT,f'y_admin.png'),full_page=True)
    # report
    a.click('[data-u="s1"]');a.wait_for_timeout(500);a.click('[data-urep="s1"]');a.wait_for_timeout(300);print('report:',a.inner_text('#rep h1'),'|',a.inner_text('#rep .en')[:40]);a.screenshot(path=_os.path.join(OUT,f'y_rep.png'));a.click('[data-rep=close]')
    # user sees content after reload
    u=ctx.new_page();u.on('pageerror',lambda e:errs.append(str(e)));u.route('**/script.google.com/**',handler);u.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    u.goto(TEST);u.wait_for_timeout(800);u.reload();u.wait_for_timeout(600)
    print('W has Laptop:',u.evaluate("__T().W.some(x=>x.w=='Gadget'&&x.c=='custom')"),'n:',u.evaluate("__T().W.find(x=>x.w=='Gadget').n"),'| W len',u.evaluate("__T().W.length"))
    u.click('[data-v=stories]');print('custom story:',bool(u.query_selector('[data-sto="c3"]')))
    u.click('[data-v=learn]');print('custom category shown:',bool(u.query_selector('[data-cat=custom]')))
    # hide word
    a.click('[data-v=home]');a.click('#alink');a.wait_for_timeout(600);a.click('#ctd summary') if not a.eval_on_selector('#ctd','e=>e.open') else None
    a.click('[data-cth="1"]');a.wait_for_timeout(600);print('hidden flag:',DB['ct'][0]['h'])
    u.reload();u.wait_for_timeout(800);print('after hide: W len same',u.evaluate("__T().W.length"),'hid',u.evaluate("__T().W.find(x=>x.w=='Gadget').hid"),'cat shown:',(u.click('[data-v=learn]') or bool(u.query_selector('[data-cat=custom]'))))
    print(errs)
