import json,time
DB={'rows':[],'prog':{},'as':[],'cfg':{},'msgs':{},'inv':[]}
def handler(route,req):
    h={'Access-Control-Allow-Origin':'*','Content-Type':'application/json'}
    if req.method=='POST':
        d=json.loads(req.post_data);t=d.get('type')
        if t=='chat':
            last=d['history'][-1]['text']
            body={'ok':True,'reply':'Hello! What is your name?' if last=='(start)' else 'Nice! What do you like to eat?','reply_ar':'مرحباً! ما اسمك؟','correction':'' if last=='(start)' else 'My name is Ali.','note_ar':'نستخدم is مع name'}
            return route.fulfill(status=200,body=json.dumps(body),headers=h)
        if t=='sync':DB['prog'][d['uid']]={'name':d['name'],'data':d['data']}
        elif t=='assign':
            if d.get('key')=='secret':DB['as'].append({'id':d['id'],'title':d['title'],'src':d['src'],'n':d['n'],'lv':d['lv'],'due':d['due'],'active':True})
        elif t in('msg','unmsg'):
            if d.get('key')=='secret':
                DB['msgs'].pop(d['uid'],None)
                if t=='msg':DB['msgs'][d['uid']]={'text':d['text'],'at':d['at']}
        elif t=='inv':DB['inv'].append({'id':'i%d'%len(DB['inv']),'from':d['from'],'to':' '.join(d['to'].split()),'o':d['o'],'at':d['at']})
        elif t=='config':
            if d.get('key')=='secret':DB['cfg']=d['cfg']
        elif t=='deluser':
            if d.get('key')=='secret':DB['rows']=[r for r in DB['rows'] if not (r.get('uid')==d['uid'] and (d['mode']=='delete' or r.get('type')=='attempt'))]
        elif t=='content':
            if d.get('key')=='secret':
                DB.setdefault('ct',[])
                if d['op']=='add':DB['ct'].append({'id':len(DB['ct'])+1,'t':d['t'],'d':d['d'],'h':0})
                else:
                    for i in DB['ct']:
                        if i['id']==d['id']:i['h']=d.get('h',0)
        elif t=='backup':
            return route.fulfill(status=200,body=json.dumps({'ok':True,'url':'https://drive/backup'}),headers=h)
        elif t=='unassign':
            for a in DB['as']:
                if a['id']==d['id']:a['active']=False
        else:
            r=dict(d);r.setdefault('at',int(time.time()*1000));DB['rows'].append(r)
        return route.fulfill(status=200,body='{"ok":true}',headers=h)
    from urllib.parse import urlparse,parse_qs
    q={k:v[0] for k,v in parse_qs(urlparse(req.url).query).items()}
    a=q.get('action','list')
    if a=='content':body={'ok':True,'items':DB.get('ct',[])}
    elif a=='msg':body={'ok':True,'msg':DB['msgs'].get(q.get('uid'))}
    elif a=='inv':body={'ok':True,'inv':[x for x in DB['inv'] if x['to']==' '.join(q.get('name','').split())][::-1]}
    elif a=='config':body={'ok':True,'cfg':DB['cfg']}
    elif a=='board':
        tp={};gp={};nm={};tour={}
        for r in DB['rows']:
            u=r.get('uid')
            if r.get('type')=='attempt':tp[u]=tp.get(u,0)+r.get('correct',0);nm[u]=r['name']
            if r.get('type')=='game':
                gp[u]=gp.get(u,0)+r.get('pts',0);nm[u]=r['name']
                if r.get('tour') and str(r.get('wk'))==q.get('wk'):tour[u]=max(tour.get(u,0),r.get('c',0))
        al=sorted(nm,key=lambda u:-(tp.get(u,0)+gp.get(u,0)))
        top=[{'name':nm[u],'pts':tp.get(u,0)+gp.get(u,0),'t':tp.get(u,0),'g':gp.get(u,0),'me':u==q.get('uid')} for u in al]
        T=sorted(tour,key=lambda u:-tour[u])
        body={'ok':True,'top':top,'me':None,'tour':[{'name':nm[u],'c':tour[u],'me':u==q.get('uid')} for u in T]}
    elif a=='assign':body={'ok':True,'items':[x for x in DB['as'] if x['active']]}
    elif a=='find':
        import json as J
        its=[]
        for u,p in DB['prog'].items():
            if p['name'].strip()==q.get('name','').strip():
                d=J.loads(p['data']);n=len(d.get('k',{}));t=len(d.get('h',[]))
                if n or t:its.append({'code':u,'name':p['name'],'n':n,'t':t,'g':d.get('gender',''),'at':0})
        body={'ok':True,'items':its}
    elif a=='restore':
        p=DB['prog'].get(q.get('uid'));body={'ok':bool(p),'name':p and p['name'],'data':p and p['data']}
    else:body={'ok':q.get('key')=='secret','rows':DB['rows'],'assigns':DB['as'],'msgs':DB['msgs'],'url':'https://docs.google.com/x'}
    route.fulfill(status=200,body=json.dumps(body),headers=h)
