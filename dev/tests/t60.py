# balloon game (hang): the letter keyboard is laid out as real QWERTY rows (10/9/7, Z starts the last row),
# every key has the same width and fits the screen, the keyboard is a labelled group, and tapping/typing letters still works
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
        pg.click('[data-v=games]');pg.click('[data-fz=pick][data-g=hang]');pg.click('[data-fz=lv][data-lv=mid]');pg.click('[data-fz=solo]');pg.wait_for_timeout(100)
        rows=pg.evaluate("[...document.querySelectorAll('.kbd .kr')].map(r=>[...r.querySelectorAll('[data-fzk]')].map(k=>k.dataset.fzk).join(''))")
        if rows!=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']:bad.append(f'rows {rows}')
        if pg.get_attribute('.kbd','role')!='group' or not pg.get_attribute('.kbd','aria-label'):bad.append('keyboard not a labelled group')
        box=pg.evaluate("[...document.querySelectorAll('[data-fzk]')].map(k=>{const r=k.getBoundingClientRect();return [k.dataset.fzk,r.left,r.right,r.width,r.top]})")
        ws=[w for _,_,_,w,_ in box]
        if max(ws)-min(ws)>1:bad.append(f'key widths differ at {wd}: {min(ws)}-{max(ws)}')
        if min(ws)<20:bad.append(f'keys too small at {wd}: {min(ws)}')
        if any(l<0 or r>wd for _,l,r,_,_ in box):bad.append(f'key off screen at {wd}')
        top={k:t for k,_,_,_,t in box}
        if not(top['Q']<top['A']<top['Z']) or top['Z']!=top['M']:bad.append('rows not stacked')
        w=pg.evaluate("__T().FZ.hg.ws[0].w.toUpperCase()")
        miss=next(c for c in 'QZXJVKWY' if c not in w);hit=w[0]
        pg.click(f'[data-fzk="{miss}"]')
        if 'miss' not in pg.get_attribute(f'[data-fzk="{miss}"]','class') or pg.evaluate("__T().FZ.hg.lives")!=5:bad.append('wrong tap not counted')
        pg.keyboard.press(hit.lower())
        if 'hit' not in (pg.get_attribute(f'[data-fzk="{hit}"]','class') or '') and pg.evaluate("__T().FZ.hg.i")==0:bad.append('typed letter not accepted')
        if pg.evaluate("document.documentElement.scrollWidth>innerWidth"):bad.append(f'overflow at {wd}')
        pg.screenshot(path=_os.path.join(_D,'..','out',f'hang{wd}.png'))
        pg.close()
    print(errs+bad)
