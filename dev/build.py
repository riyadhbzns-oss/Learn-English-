"""Build index.html (production) and dev/test.html (mock endpoint) from dev/tpl.html.
Run from the repository root:  python3 dev/build.py"""
import os,re
D=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(D)
rd=lambda p:open(os.path.join(D,p),encoding='utf-8').read()
words='\n'.join(x for x in [rd('words_base.txt').strip(),rd('words_extra.txt').strip()] if x)
emo='\n'.join(x for x in [rd('emoji_base.txt').strip(),rd('emoji_extra.txt').strip()] if x)
EP=open(os.path.join(D,'endpoint.txt')).read().strip()
VER=re.search(r"CACHE='([^']+)'",open(os.path.join(ROOT,'sw.js')).read()).group(1)
s=rd('tpl.html').replace('__RAW__',words).replace('__EM__',emo).replace('__VER__',VER)
assert '`' not in words and '`' not in emo, 'backtick in data'
open(os.path.join(D,'test.html'),'w',encoding='utf-8').write(s.replace('__ENDPOINT__','https://script.google.com/macros/s/TEST/exec'))
open(os.path.join(ROOT,'index.html'),'w',encoding='utf-8').write(s.replace('__ENDPOINT__',EP))
pv=s.replace('__ENDPOINT__',EP).replace('<head>','<head><script>window.__UI2=1</script><meta name="robots" content="noindex">',1)
assert 'window.__UI2=1' in pv
open(os.path.join(ROOT,'preview.html'),'w',encoding='utf-8').write(pv)
open(os.path.join(D,'test_ui2.html'),'w',encoding='utf-8').write(s.replace('__ENDPOINT__','https://script.google.com/macros/s/TEST/exec').replace('<head>','<head><script>window.__UI2=1</script>',1))
print('built',VER,'words:',words.count('\n')+1)
