import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
TEST='file://'+_os.path.join(_D,'..','test.html')
LIVE_PATH=_os.path.join(_D,'..','..','index.html')
OUT=_os.path.join(_D,'..','out')
_os.makedirs(OUT,exist_ok=True)
from mock import handler,DB
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def page(scheme='light'):
        pg=b.new_context(viewport={'width':390,'height':844},color_scheme=scheme).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort());return pg
    u=page();u.goto(TEST);u.wait_for_timeout(400)
    u.fill('#nm','طالب');u.click('#rf button[type=submit]');u.wait_for_timeout(300);print('gender required:',u.is_visible('#gerr'),bool(u.query_selector('#nm')))
    u.click('[data-gen=m]');print('err hidden after pick:',not u.is_visible('#gerr'));u.click('#rf button[type=submit]');u.wait_for_timeout(300)
    x=u.query_selector('[data-a=plskip]');x and x.click();u.click('[data-v=home]')
    print('chips one row:',u.evaluate("(()=>{const c=[...document.querySelectorAll('.hchip')].map(x=>x.getBoundingClientRect().top);return new Set(c).size==1})()"))
    a=page();a.goto(TEST);a.wait_for_timeout(300);a.click('[data-gen=m]');a.fill('#nm','رياض');a.click('#rf button[type=submit]');a.wait_for_timeout(300)
    x=a.query_selector('[data-a=plskip]');x and x.click()
    a.click('#alink');a.fill('#ak','secret');a.click('#af button');a.wait_for_timeout(600);a.click('.aset summary')
    a.click('[data-thp="2"]');print('preview blue var:',a.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--blue')")[:40])
    a.select_option('#thM','dark');a.select_option('#thC','3');a.select_option('#thF','Cairo');a.select_option('#thR','round');a.select_option('#thHS','card');a.uncheck('#thMa')
    a.click('.lbd >> nth=0');a.fill('#lb_t_test','التحدّي');a.fill('#lb_hello','هلا');a.fill('#lb_start','انطلق 🚀')
    a.click('.lbd >> nth=1');a.fill('#lb_a_learn_i','🧠');a.fill('#lb_a_learn_t','احفظ كلماتك')
    a.screenshot(path=_os.path.join(OUT,f'th_admin.png'),full_page=True)
    a.click('#cfgf button[type=submit]');a.wait_for_timeout(700);print('saved th:',DB['cfg']['th'],'lb:',DB['cfg']['lb'])
    u.reload();u.wait_for_timeout(800);u.click('[data-v=home]')
    print('user theme attr:',u.evaluate("document.documentElement.dataset.theme"),'| tab:',u.inner_text('[data-v=test]'),'| hello:',u.inner_text('.hero h2'),'| learn btn:',u.inner_text('[data-a=learn]').replace('\n',' '),'| mascot shown:',u.is_visible('.havi'))
    print('cols:',u.evaluate("getComputedStyle(document.querySelector('.acts')).gridTemplateColumns.split(' ').length"))
    u.screenshot(path=_os.path.join(OUT,f'th_user.png'),full_page=True)
    u.click('[data-v=test]');print('start btn:',u.inner_text('[data-a=start]'))
    u.click('[data-v=stories]');print('ball story:',bool(u.query_selector('[data-sto=ball]')),'bolt gone:',not u.query_selector('[data-sto=bolt]'))
    a.click('[data-a=threset]') if a.query_selector('[data-a=threset]') else None
    print(errs)
