# word search: the prompt says which first letter is selected (aria-live), the start cell is aria-pressed,
# a non-straight second tap shows a hint and clears the selection, and finding a word still works
import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__));TEST='file://'+_os.path.join(_D,'..','test.html')
from mock import handler
from playwright.sync_api import sync_playwright
_os.makedirs(_os.path.join(_D,'..','out'),exist_ok=True)
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for wd in (320,390):
        pg=b.new_page(viewport={'width':wd,'height':740});pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
        pg.goto(TEST);pg.wait_for_timeout(300);pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(300)
        x=pg.query_selector('[data-a=plskip]');x and x.click()
        pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=ws]');pg.click('[data-fz=lv][data-lv=mid]');pg.click('[data-fz=solo]');pg.wait_for_timeout(100)
        if pg.get_attribute('#wsq','aria-live')!='polite':bad.append('prompt is not aria-live')
        if pg.query_selector('.wsc[aria-pressed]'):bad.append('cell pressed before any tap')
        pg.click('[data-fzw="0,0"]')
        letter=pg.evaluate("__T().FZ.wsd.g[0][0]")
        if letter not in pg.inner_text('#wsq') or 'آخر حرف' not in pg.inner_text('#wsq'):bad.append('prompt does not show selected letter: '+pg.inner_text('#wsq'))
        if pg.get_attribute('[data-fzw="0,0"]','aria-pressed')!='true':bad.append('start cell not aria-pressed')
        m0=pg.evaluate("__T().FZ.mist")
        pg.click('[data-fzw="2,1"]');pg.wait_for_timeout(100)
        if 'خط مستقيم' not in (pg.inner_text('#toast') if pg.query_selector('#toast') else ''):bad.append('no hint for a non-straight tap')
        if pg.evaluate("__T().FZ.wsd.sel"):bad.append('selection not cleared')
        if pg.evaluate("__T().FZ.mist")!=m0:bad.append('non-straight tap counted as a mistake')
        if pg.query_selector('.wsc[aria-pressed]'):bad.append('cell still pressed after clearing')
        c=pg.evaluate("__T().FZ.wsd.words[0].cells");a,z=c[0],c[-1]
        pg.click(f'[data-fzw="{a[0]},{a[1]}"]');pg.click(f'[data-fzw="{z[0]},{z[1]}"]');pg.wait_for_timeout(100)
        if not pg.evaluate("__T().FZ.wsd.words[0].found"):bad.append('word not found after valid taps')
        if pg.evaluate("document.documentElement.scrollWidth>innerWidth"):bad.append(f'overflow at {wd}')
        pg.screenshot(path=_os.path.join(_D,'..','out',f'ws{wd}.png'))
        pg.close()
    print(errs+bad)
