# learning session whose first step is spelling: rating the last word must show the results screen (it froze before)
import os as _os
_D=_os.path.dirname(_os.path.abspath(__file__))
from mock import handler
from playwright.sync_api import sync_playwright
ok=True
with sync_playwright() as p:
    b=p.chromium.launch()
    for f in ['test_ui2.html','test.html']:
        pg=b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/script.google.com/**',handler);pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
        pg.goto('file://'+_os.path.join(_D,'..',f));pg.wait_for_selector('#nm');pg.click('[data-gen=m]');pg.fill('#nm','سالم');pg.click('#rf button[type=submit]');pg.wait_for_timeout(500)
        x=pg.query_selector('[data-a=plskip]');x and x.click()
        pg.evaluate("__T().S.ob={done:1,s:9}");pg.evaluate("__T().go('learn')");pg.wait_for_timeout(300);pg.click('[data-a=lstart]');pg.wait_for_timeout(300)
        # jump to the last word with steps spelling -> rating, at the rating step
        pg.evaluate("(()=>{const L=__T().LS;L.steps=['spell','rate'];L.i=L.words.length-1;L.s=1;L.sp={r:5,res:[1,1,1,1,1]};drawLearn()})()") if False else None
        pg.evaluate("(()=>{const L=__T().LS;L.steps=['spell','rate'];L.i=L.words.length-1})()")
        pg.evaluate("__T().LS.s=1");pg.evaluate("document.querySelector('[data-a=lexit]')&&0")
        pg.evaluate("window.__dl&&__dl()")
        # render rating step via internal draw
        pg.evaluate("(()=>{const L=__T().LS;L.sp={r:5,res:[1,1,1,1,1]}})()");pg.evaluate("__T().drawLearn()")
        pg.wait_for_selector('[data-a=lyes]',timeout=3000);pg.click('[data-a=lyes]');pg.wait_for_timeout(400)
        good=bool(pg.query_selector('[data-a=lagain]')) and not errs
        print(('ok  ' if good else 'FAIL'),f,'results screen after last word',errs);ok=ok and good
print([] if ok else ['t58: results screen missing after last word'])  # run_tests.sh expects [] on the last line
if not ok:raise SystemExit(1)
