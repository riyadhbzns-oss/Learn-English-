/* ورشة الكهربائي — محرك المحاكاة (طور مركب، تحليل عُقدي) */
const DEG=Math.PI/180;
const cpol=(m,d)=>({r:m*Math.cos(d*DEG),i:m*Math.sin(d*DEG)});
const csub=(a,b)=>({r:a.r-b.r,i:a.i-b.i}),cadd=(a,b)=>({r:a.r+b.r,i:a.i+b.i});
const cmul=(a,b)=>({r:a.r*b.r-a.i*b.i,i:a.r*b.i+a.i*b.r});
const cdiv=(a,b)=>{const d=b.r*b.r+b.i*b.i;return{r:(a.r*b.r+a.i*b.i)/d,i:(a.i*b.r-a.r*b.i)/d}};
const cabs=a=>Math.hypot(a.r,a.i),csc=(a,k)=>({r:a.r*k,i:a.i*k}),conj=a=>({r:a.r,i:-a.i});
const A120=cpol(1,120),A240=cpol(1,240),ZERO={r:0,i:0};
const PH=[0,-120,120];
const RW=1e-4;
let notify=()=>{};
let comps=[],wires=[];
const DEF={};
function def(k,o){o.k=k;DEF[k]=o}
function makeComp(type,p){const D=DEF[type];const pp={};for(const k in (D.props||{}))pp[k]=D.props[k].v;Object.assign(pp,p||{});return{id:'',lb:'',type,x:0,y:0,p:pp,st:D.st?D.st():{}}}
function thermal(st,I,In,T,dt,key='h'){const x=I/In;if(x>1.13)st[key]=(st[key]||0)+dt*(x*x-1)/T;else st[key]=Math.max(0,(st[key]||0)-dt/30);return st[key]>=1}
const fmtV=v=>v<1?(v*1000).toFixed(0)+' mV':v<100?v.toFixed(2)+' V':v.toFixed(1)+' V';
const fmtA=v=>v<1?(v*1000).toFixed(v<0.01?1:0)+' mA':v<100?v.toFixed(2)+' A':v.toFixed(0)+' A';
const fmtR=v=>v>=1e6?(v/1e6).toFixed(2)+' MΩ':v>=1000?(v/1000).toFixed(2)+' kΩ':v.toFixed(v<10?2:1)+' Ω';
const PREFIX={grid3:'G',grid1:'G',bat:'G',gen:'G',mcb1:'Q',mcb3:'Q',rcd:'F',fuse:'F',isol:'Q',ols:'F',pbno:'S',pbnc:'S',estop:'S',sw1:'S',sw2:'S',sel:'S',cont:'K',timer:'KT',vmr:'K',pilot:'H',cos:'Q',tr:'T',soft:'U',vfd:'U',cap:'C',lamp:'E',heater:'E',res:'R',mot3:'M',mot1:'M',mm:'P',amm:'P',volt:'P',clamp:'P',seq:'P',pa:'P',meg:'P',etest:'P',bar:'X',touch:'Z',rod:'X',tank:'B'};
function autoLabel(type){const p=PREFIX[type]||'X';let n=1;while(comps.some(c=>c.lb===p+n))n++;return p+n}

function gauss(N,Ar,Ai,br,bi){
 for(let k=0;k<N;k++){
  let p=k,m=0;
  for(let r=k;r<N;r++){const v=Ar[r*N+k]**2+Ai[r*N+k]**2;if(v>m){m=v;p=r}}
  if(m<1e-300)continue;
  if(p!==k){for(let c=0;c<N;c++){let t=Ar[k*N+c];Ar[k*N+c]=Ar[p*N+c];Ar[p*N+c]=t;t=Ai[k*N+c];Ai[k*N+c]=Ai[p*N+c];Ai[p*N+c]=t}let t=br[k];br[k]=br[p];br[p]=t;t=bi[k];bi[k]=bi[p];bi[p]=t}
  const dr=Ar[k*N+k],di=Ai[k*N+k],dd=dr*dr+di*di;
  for(let r=k+1;r<N;r++){
   const xr=Ar[r*N+k],xi=Ai[r*N+k];if(xr===0&&xi===0)continue;
   const fr=(xr*dr+xi*di)/dd,fi=(xi*dr-xr*di)/dd;
   for(let c=k;c<N;c++){const ar=Ar[k*N+c],ai=Ai[k*N+c];if(ar===0&&ai===0)continue;Ar[r*N+c]-=fr*ar-fi*ai;Ai[r*N+c]-=fr*ai+fi*ar}
   br[r]-=fr*br[k]-fi*bi[k];bi[r]-=fr*bi[k]+fi*br[k];
  }
 }
 const xr=new Float64Array(N),xi=new Float64Array(N);
 for(let k=N-1;k>=0;k--){
  let sr=br[k],si=bi[k];
  for(let c=k+1;c<N;c++){const ar=Ar[k*N+c],ai=Ai[k*N+c];if(ar===0&&ai===0)continue;sr-=ar*xr[c]-ai*xi[c];si-=ar*xi[c]+ai*xr[c]}
  const dr=Ar[k*N+k],di=Ai[k*N+k],dd=dr*dr+di*di;
  if(dd<1e-300){xr[k]=0;xi[k]=0;continue}
  xr[k]=(sr*dr+si*di)/dd;xi[k]=(si*dr-sr*di)/dd;
 }
 return[xr,xi];
}
function UF(){const par=new Map();const f=k=>{if(!par.has(k)){par.set(k,k);return k}let r=k;while(par.get(r)!==r)r=par.get(r);let x=k;while(par.get(x)!==r){const n=par.get(x);par.set(x,r);x=n}return r};return{f,u(a,b){const ra=f(a),rb=f(b);if(ra!==rb)par.set(ra,rb)},has:k=>par.has(k)}}
const isOpen=(c,a,b)=>c.fault&&(c.fault.includes(a+'-'+b)||c.fault.includes(b+'-'+a));

function solve(){
 const nodeU=UF(),netU=UF();
 for(const c of comps){const D=DEF[c.type];for(const t of D.terms){const k=c.id+':'+t[0];nodeU.f(k);netU.f(k)}if(D.shorts)for(const g of D.shorts)for(let j=1;j<g.length;j++){nodeU.u(c.id+':'+g[0],c.id+':'+g[j]);netU.u(c.id+':'+g[0],c.id+':'+g[j])}}
 const live=wires.filter(w=>nodeU.has(w.a)&&nodeU.has(w.b));
 for(const w of live)netU.u(w.a,w.b);
 const idx=new Map();let N=0;
 const nodeOf=key=>{const r=nodeU.f(key);if(!idx.has(r))idx.set(r,N++);return idx.get(r)};
 const deg=new Map();
 for(const c of comps)for(const t of DEF[c.type].terms){const r=netU.f(c.id+':'+t[0]);if(!deg.has(r))deg.set(r,new Set());deg.get(r).add(c.id)}
 const ys=[],is=[],tags=new Map();
 const S={c:null,
  n(t){return nodeOf(this.c.id+':'+t)},
  y(a,b,yr,yi=0){ys.push([a,b,yr,yi])},
  r(ta,tb,R){if(isOpen(this.c,ta,tb))return;this.y(this.n(ta),this.n(tb),1/R)},
  rg(ta,R){this.y(this.n(ta),-1,1/R)},
  z(ta,tb,Z){if(isOpen(this.c,ta,tb))return;const y=cdiv({r:1,i:0},Z);this.y(this.n(ta),this.n(tb),y.r,y.i)},
  vs(tp,tn,V,Rs){const p=this.n(tp),n=this.n(tn);this.y(p,n,1/Rs);is.push([p,V.r/Rs,V.i/Rs]);is.push([n,-V.r/Rs,-V.i/Rs])},
  vsg(tp,V,Rs){const p=this.n(tp);this.y(p,-1,1/Rs);is.push([p,V.r/Rs,V.i/Rs])},
  inj(t,r,i){is.push([this.n(t),r,i])},
  tag(t,v){tags.set(netU.f(this.c.id+':'+t),v)}
 };
 for(const c of comps){const D=DEF[c.type];S.c=c;if(D.stamp)D.stamp(c,S);if(c.fault)for(const f of c.fault)if(f.startsWith('leak:')){const[,t,R]=f.split(':');S.rg(t,+R||1500)}}
 const wn=[];
 for(const w of live){if(w.broken){wn.push(null);continue}const a=nodeOf(w.a),b=nodeOf(w.b);wn.push([a,b]);ys.push([a,b,1/RW,0])}
 const Ar=new Float64Array(N*N),Ai=new Float64Array(N*N),br=new Float64Array(N),bi=new Float64Array(N);
 for(let k=0;k<N;k++)Ar[k*N+k]+=1e-12;
 for(const[a,b,yr,yi]of ys){
  if(a>=0){Ar[a*N+a]+=yr;Ai[a*N+a]+=yi}
  if(b>=0){Ar[b*N+b]+=yr;Ai[b*N+b]+=yi}
  if(a>=0&&b>=0&&a!==b){Ar[a*N+b]-=yr;Ai[a*N+b]-=yi;Ar[b*N+a]-=yr;Ai[b*N+a]-=yi}
 }
 for(const[n,r,i]of is){if(n>=0){br[n]+=r;bi[n]+=i}}
 const[xr,xi]=N?gauss(N,Ar,Ai,br,bi):[[],[]];
 const look=key=>{if(!nodeU.has(key))return -1;const r=nodeU.f(key);return idx.has(r)?idx.get(r):-1};
 const V=n=>n<0?ZERO:{r:xr[n],i:xi[n]};
 const wcur=new Map();live.forEach((w,j)=>{const p=wn[j];wcur.set(w.id,p?cabs(csub(V(p[0]),V(p[1])))/RW:0)});
 return{
  v(c,t){return V(look(c.id+':'+t))},
  vk(key){return V(look(key))},
  vd(c,a,b){return csub(this.v(c,a),this.v(c,b))},
  vm(c,a,b){return cabs(this.vd(c,a,b))},
  im(c,a,b,R){return isOpen(c,a,b)?0:cabs(this.vd(c,a,b))/R},
  deg(c,t){const k=c.id+':'+t;if(!netU.has(k))return 0;const s=deg.get(netU.f(k));if(!s)return 0;return s.size-(s.has(c.id)?1:0)},
  net(key){return netU.has(key)?netU.f(key):key},
  tag(c,t){const k=c.id+':'+t;if(!netU.has(k))return 1;const v=tags.get(netU.f(k));return v===undefined?1:v},
  wi(id){return wcur.get(id)||0},
  short:false
 };
}
let LASTX=null;
function step(dt){
 let X;
 for(let it=0;it<12;it++){
  X=solve();let ch=false;
  for(const c of comps){const D=DEF[c.type];if(D.logic&&D.logic(c,X))ch=true}
  if(!ch)break;
 }
 for(const c of comps){const D=DEF[c.type];if(D.tick)D.tick(c,X,dt)}
 LASTX=X;return X;
}

/* ---------- drawing helpers ---------- */
const box=(w,h,fill,rx=6,extra='')=>`<rect class="bx" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="#7d8494" stroke-width="1.4" ${extra}/>`;
const tx=(x,y,s,cl='sm',extra='')=>`<text x="${x}" y="${y}" class="${cl}" ${/[؀-ۿ]/.test(s)?'direction="rtl" unicode-bidi="embed"':''} ${extra}>${s}</text>`;
const lever=(x,y,on,act='toggle')=>`<g data-act="${act}" style="cursor:pointer"><rect x="${x}" y="${y}" width="20" height="40" rx="4" fill="#cfd2d8" stroke="#8a8f99"/><rect x="${x+2}" y="${on?y+2:y+20}" width="16" height="18" rx="3" fill="#2a2f3a"/><text x="${x+10}" y="${on?y+15:y+33}" style="font-size:9px;fill:#fff;text-anchor:middle;font-weight:700">${on?'I':'O'}</text></g>`;
const ledc=(x,y,on,col)=>`<circle cx="${x}" cy="${y}" r="5" fill="${on?col:'#5b6170'}" stroke="#222"/>${on?`<circle cx="${x}" cy="${y}" r="9" fill="${col}" opacity=".3"/>`:''}`;
const btnc=(x,y,r,col,lab,act,mom)=>`<g data-act="${act}" ${mom?'data-mom="1"':''} style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="#0005" stroke-width="2"/>${tx(x,y+3.5,lab,'hd','style="font-size:9px"')}</g>`;

/* ================= COMPONENTS ================= */
const RS_GRID=0.05;
const gridI=(c,X,k,E)=>cabs(csub(E,X.vd(c,'L'+(k+1),'N')))/RS_GRID;
def('grid3',{n:'مصدر الشبكة 3 فاز',cat:'src',w:220,h:110,
 terms:[['L1',30,110],['L2',70,110],['L3',110,110],['N',150,110],['PE',190,110]],
 desc:'تغذية من المحول/العداد: 400V بين الفازات و230V بين الفاز والنيوترال، 50Hz. النيوترال والأرضي مربوطان عند المحول (نظام TN). محمي بفيوز رئيسي 100A. زر «انقطاع» يحاكي انقطاع الكهرباء.',
 st:()=>({blown:false,out:false,h:0,sc:0,I:0}),
 stamp(c,S){S.rg('N',0.01);S.rg('PE',0.01);if(!c.st.blown&&!c.st.out)PH.forEach((a,k)=>S.vs('L'+(k+1),'N',cpol(230,a),RS_GRID))},
 tick(c,X,dt){const s=c.st;if(s.blown||s.out){s.I=0;return}let m=0;PH.forEach((a,k)=>{m=Math.max(m,gridI(c,X,k,cpol(230,a)))});s.I=m;
  if(m>600){s.sc+=dt;X.short=true}else s.sc=0;
  if(s.sc>0.25||thermal(s,m,100,60,dt)){s.blown=true;notify('انصهر الفيوز الرئيسي للمصدر بسبب '+(s.sc>0.25?'قصر كهربائي لم يفصله أي قاطع':'حمل زائد')+'. اضغط على المصدر ثم «استبدال الفيوز».',1)}},
 acts:[['out','انقطاع / عودة الكهرباء'],['reset','استبدال الفيوز الرئيسي']],act(c,a){if(a==='out'){c.st.out=!c.st.out;notify(c.st.out?'انقطعت كهرباء الشبكة':'عادت كهرباء الشبكة')}if(a==='reset'){c.st.blown=false;c.st.h=0;c.st.sc=0}},
 info:c=>c.st.out?'الحالة: انقطاع في الشبكة':c.st.blown?'الحالة: الفيوز الرئيسي منصهر':'الحالة: متصل\nأعلى تيار فاز: '+fmtA(c.st.I),
 draw(c){const b=c.st.blown||c.st.out;return box(220,110,'#eceef3',8)+`<rect x="8" y="8" width="204" height="26" rx="6" fill="#3b4a8a"/>`+tx(60,26,'الشبكة','hd')+tx(150,26,'400/230V 50Hz','hd')+
  ['#ff5a36','#ffd23f','#4ba3ff'].map((col,k)=>ledc(30+40*k,52,!b,col)).join('')+tx(150,56,'N')+tx(190,56,'PE')+
  `<rect x="20" y="64" width="120" height="8" rx="2" fill="#c89b4a"/>`+`<g data-act="out" style="cursor:pointer"><rect x="148" y="62" width="62" height="22" rx="6" fill="${c.st.out?'#e0596a':'#fff'}" stroke="#aab"/>${tx(179,77,c.st.out?'عودة':'انقطاع','sm','style="font-size:10px;'+(c.st.out?'fill:#fff':'')+'"')}</g>`+tx(80,88,c.st.blown?'فيوز منصهر':'فيوز 100A','sm','style="font-weight:500"')}
});
def('grid1',{n:'مصدر أحادي الطور',cat:'src',w:150,h:100,
 terms:[['L',30,100],['N',75,100],['PE',120,100]],
 desc:'تغذية منزلية 230V فاز ونيوترال وأرضي (TN). محمية بفيوز رئيسي 63A.',
 st:()=>({blown:false,out:false,h:0,sc:0,I:0}),
 stamp(c,S){S.rg('N',0.01);S.rg('PE',0.01);if(!c.st.blown&&!c.st.out)S.vs('L','N',cpol(230,0),RS_GRID)},
 tick(c,X,dt){const s=c.st;if(s.blown||s.out){s.I=0;return}const m=cabs(csub(cpol(230,0),X.vd(c,'L','N')))/RS_GRID;s.I=m;
  if(m>600){s.sc+=dt;X.short=true}else s.sc=0;
  if(s.sc>0.25||thermal(s,m,63,60,dt)){s.blown=true;notify('انصهر فيوز المصدر بسبب '+(s.sc>0.25?'قصر لم يُفصل':'حمل زائد')+'. اضغط على المصدر لاستبداله.',1)}},
 acts:[['out','انقطاع / عودة'],['reset','استبدال الفيوز']],act(c,a){if(a==='out')c.st.out=!c.st.out;if(a==='reset'){c.st.blown=false;c.st.h=0;c.st.sc=0}},
 info:c=>c.st.out?'انقطاع':c.st.blown?'الفيوز منصهر':'230V متصل\nالتيار: '+fmtA(c.st.I),
 draw(c){return box(150,100,'#eceef3',8)+`<rect x="8" y="8" width="134" height="26" rx="6" fill="#3b4a8a"/>`+tx(75,26,'230V 50Hz','hd')+ledc(30,54,!c.st.blown&&!c.st.out,'#ff5a36')+tx(75,58,'N')+tx(120,58,'PE')+tx(75,82,c.st.blown?'فيوز منصهر':c.st.out?'انقطاع':'فيوز 63A','sm','style="font-weight:500"')}
});
def('bat',{n:'بطارية DC',cat:'src',w:110,h:80,
 terms:[['+',25,0],['-',85,0]],
 props:{V:{l:'الجهد',o:['1.5','9','12','24'],v:'12'}},
 desc:'مصدر تيار مستمر. المقاومة الداخلية صغيرة جداً، لذلك قصر أطرافها يولد تياراً هائلاً.',
 st:()=>({I:0,t:0,dead:false}),
 stamp(c,S){if(!c.st.dead)S.vs('+','-',{r:+c.p.V,i:0},0.02)},
 tick(c,X,dt){if(c.st.dead)return;const I=cabs(csub({r:+c.p.V,i:0},X.vd(c,'+','-')))/0.02;c.st.I=I;if(I>150){c.st.t+=dt;X.short=true;if(c.st.t>1){c.st.dead=true;notify('البطارية في قصر! فصلت حماية البطارية. في الواقع: سخونة شديدة وخطر انفجار.',1)}}else c.st.t=0},
 acts:[['reset','إعادة تشغيل الحماية']],act(c){c.st.dead=false;c.st.t=0},
 info:c=>c.st.dead?'مفصولة بسبب قصر':'التيار: '+fmtA(c.st.I),
 draw(c){return box(110,80,'#2f3542',8)+`<rect x="14" y="-6" width="22" height="8" fill="#e0596a"/><rect x="74" y="-6" width="22" height="8" fill="#666"/>`+tx(55,42,c.p.V+'V DC','hd','style="font-size:15px"')+tx(25,20,'+','hd','style="font-size:16px"')+tx(85,20,'−','hd','style="font-size:16px"')}
});
def('gen',{n:'مولد ديزل 3 فاز',cat:'src',w:220,h:130,
 terms:[['S1',160,0,'RS'],['S2',195,0,'RS'],['L1',30,130],['L2',70,130],['L3',110,130],['N',150,130],['PE',190,130]],
 props:{kva:{l:'القدرة kVA',o:['10','20','50'],v:'20'},seq:{l:'تسلسل الأطوار',o:['صحيح','معكوس'],v:'صحيح'},mode:{l:'وضع التشغيل',o:['يدوي','تلقائي'],v:'يدوي'}},
 desc:'مولد ديزل 400/230V يحتاج 3 ثوانٍ ليصل للجهد المقنن. غير متزامن مع الشبكة. في الوضع التلقائي يعمل عندما يُغلق تلامس خارجي بين طرفي التشغيل عن بعد RS (من مفتاح ATS أو ريليه مراقبة الجهد).',
 st:()=>({on:false,run:0,th:37,trip:false,h:0,I:0,rs:0}),
 stamp(c,S){S.r('N','PE',0.01);S.rg('PE',1);if(c.p.mode==='تلقائي')S.vs('S1','S2',{r:12,i:0},50);const s=c.st;if(s.run>0.01&&!s.trip){const sq=c.p.seq==='معكوس'?[0,120,-120]:PH;sq.forEach((a,k)=>S.vs('L'+(k+1),'N',cpol(230*s.run,a+s.th),0.15))}},
 logic(c,X){const s=c.st;if(s.run<0.01||s.trip)return false;const Ir=+c.p.kva*1000/690;let m=0;const sq=c.p.seq==='معكوس'?[0,120,-120]:PH;sq.forEach((a,k)=>{m=Math.max(m,cabs(csub(cpol(230*s.run,a+s.th),X.vd(c,'L'+(k+1),'N')))/0.15)});s.I=m;if(m>Ir*6){s.trip=true;notify('فصل قاطع المولد: تيار قصر أو ربط غير متزامن مع مصدر آخر ('+fmtA(m)+').',1);return true}return false},
 tick(c,X,dt){const s=c.st;if(c.p.mode==='تلقائي'){const I=cabs(csub({r:12,i:0},X.vd(c,'S1','S2')))/50;s.rs=I;s.on=I>0.1}
  s.run=s.on?Math.min(1,s.run+dt/3):Math.max(0,s.run-dt/1.5);s.th=(s.th+360*0.12*dt)%360;
  const Ir=+c.p.kva*1000/690;if(!s.trip&&s.run>0.01){if(s.I>Ir*6)X.short=true;if(thermal(s,s.I,Ir,40,dt)){s.trip=true;notify('فصل قاطع المولد بسبب الحمل الزائد.',1)}}else s.I=0},
 acts:[['start','تشغيل'],['stop','إيقاف'],['reset','إعادة قاطع المولد']],
 act(c,a){const s=c.st;if(c.p.mode==='تلقائي'&&(a==='start'||a==='stop')){notify('المولد في الوضع التلقائي: يتحكم به تلامس RS');return}if(a==='start')s.on=true;if(a==='stop')s.on=false;if(a==='reset'){s.trip=false;s.h=0}},
 info:c=>{const s=c.st;return`الحالة: ${s.trip?'قاطع الخرج مفصول':s.on?(s.run<1?'يبدأ الدوران...':'يعمل'):'متوقف'}${c.p.mode==='تلقائي'?' (تلقائي)':''}\nالجهد: ${(400*s.run).toFixed(0)}V  التردد: ${(50*s.run).toFixed(1)}Hz\nالتيار: ${fmtA(s.I)} من ${fmtA(+c.p.kva*1000/690)} مقنن`},
 draw(c){const s=c.st;return box(220,130,'#f6c344',10)+`<rect x="10" y="14" width="118" height="44" rx="6" fill="#1f2a1f"/>`+tx(69,33,(400*s.run).toFixed(0)+'V '+(50*s.run).toFixed(1)+'Hz','lcd','style="fill:#9cff8a;font-size:13px"')+tx(69,50,(s.trip?'TRIP':s.on?'RUN':'STOP')+(c.p.mode==='تلقائي'?' · AUTO':''),'lcd','style="fill:#9cff8a;font-size:10px"')+
  btnc(150,40,14,'#2f9e6a','تشغيل','start')+btnc(192,40,14,'#e0596a','إيقاف','stop')+
  `<g opacity=".5">${[0,1,2,3,4,5].map(i=>`<rect x="${14+i*20}" y="66" width="12" height="28" rx="2" fill="#1d1d1d"/>`).join('')}</g>`+tx(178,82,c.p.kva+' kVA','sm','style="font-size:13px"')+tx(110,114,'مولد ديزل','sm','style="font-size:11px"')+(s.on&&s.run>0?`<circle cx="200" cy="104" r="4" fill="#2f9e6a"/>`:'')}
});
// ---- Protection
const CURVE={B:5,C:10,D:20};
const mcbDraw=(c,w)=>{const s=c.st;let h=box(w,110,'#f7f8fa',3)+`<rect x="4" y="16" width="${w-8}" height="78" rx="2" fill="#eceef3"/>`+tx(w/2,30,c.p.curve+c.p.In,'sm','style="font-size:12px"');
 h+=lever(w/2-10,40,s.on);h+=`<rect x="${w/2-12}" y="85" width="24" height="6" rx="1" fill="${s.trip?'#e0596a':s.on?'#2f9e6a':'#aaa'}"/>`;
 if(s.trip)h+=tx(w/2,103,'TRIP','sm','style="fill:#e0596a;font-size:9px"');return h};
function mcbTrip(c,why){c.st.on=false;c.st.trip=true;c.st.why=why;notify(`فصل القاطع ${c.lb||''} ${c.p.curve}${c.p.In}: ${why}`,1)}
const mcbAct=c=>{const s=c.st;if(s.on)s.on=false;else{s.on=true;s.trip=false;s.h=Math.min(s.h,0.6)}};
def('mcb1',{n:'قاطع MCB أحادي',cat:'prot',w:40,h:110,terms:[['1',20,0],['2',20,110]],
 props:{In:{l:'التيار المقنن A',o:['2','4','6','10','16','20','25','32','40','63'],v:'16'},curve:{l:'منحنى الفصل',o:['B','C','D'],v:'C'}},
 desc:'قاطع صغير (MCB) يحمي الكابل من الحمل الزائد (فصل حراري) ومن القصر (فصل مغناطيسي لحظي). B يفصل لحظياً عند 3–5×In، وC عند 5–10×In، وD عند 10–20×In. زمن الفصل الحراري مسرّع في المحاكاة.',
 st:()=>({on:true,trip:false,h:0,I:0}),
 stamp(c,S){if(c.st.on)S.r('1','2',0.002)},
 logic(c,X){if(!c.st.on)return false;const I=X.im(c,'1','2',0.002);c.st.I=I;if(I>CURVE[c.p.curve]*+c.p.In){X.short=true;mcbTrip(c,'قصر كهربائي ('+fmtA(I)+') فصل مغناطيسي لحظي');return true}return false},
 tick(c,X,dt){if(!c.st.on){c.st.I=0;return}if(thermal(c.st,c.st.I,+c.p.In,60,dt))mcbTrip(c,'حمل زائد ('+fmtA(c.st.I)+') فصل حراري')},
 acts:[['toggle','تشغيل / فصل']],act:mcbAct,
 info:c=>`الحالة: ${c.st.on?'مغلق ON':c.st.trip?'مفصول بسبب: '+c.st.why:'مفتوح OFF'}\nالتيار المار: ${fmtA(c.st.I)}\nالحرارة الداخلية: ${Math.round(Math.min(1,c.st.h)*100)}%`,
 draw:c=>mcbDraw(c,40)});
def('mcb3',{n:'قاطع MCB ثلاثي',cat:'prot',w:110,h:110,terms:[['1',20,0],['3',55,0],['5',90,0],['2',20,110],['4',55,110],['6',90,110]],
 props:{In:{l:'التيار المقنن A',o:['6','10','16','20','25','32','40','63','100'],v:'20'},curve:{l:'منحنى الفصل',o:['B','C','D'],v:'C'}},
 desc:'قاطع ثلاثي الأقطاب: إذا حدث عطل على أي فاز تفصل الأقطاب الثلاثة معاً. للمحركات يُفضّل المنحنى C أو D لتحمّل تيار البدء.',
 st:()=>({on:true,trip:false,h:0,I:0}),
 stamp(c,S){if(c.st.on){S.r('1','2',0.002);S.r('3','4',0.002);S.r('5','6',0.002)}},
 logic(c,X){if(!c.st.on)return false;const I=Math.max(X.im(c,'1','2',.002),X.im(c,'3','4',.002),X.im(c,'5','6',.002));c.st.I=I;if(I>CURVE[c.p.curve]*+c.p.In){X.short=true;mcbTrip(c,'قصر ('+fmtA(I)+') فصل مغناطيسي');return true}return false},
 tick(c,X,dt){if(!c.st.on){c.st.I=0;return}if(thermal(c.st,c.st.I,+c.p.In,60,dt))mcbTrip(c,'حمل زائد ('+fmtA(c.st.I)+')')},
 acts:[['toggle','تشغيل / فصل']],act:mcbAct,
 info:c=>`الحالة: ${c.st.on?'مغلق ON':c.st.trip?'مفصول: '+c.st.why:'مفتوح OFF'}\nأعلى تيار فاز: ${fmtA(c.st.I)}\nالحرارة: ${Math.round(Math.min(1,c.st.h)*100)}%`,
 draw(c){return mcbDraw(c,110)+`<rect x="22" y="58" width="66" height="4" fill="#2a2f3a"/>`}});
def('rcd',{n:'قاطع تسريب أرضي RCD',cat:'prot',w:80,h:110,terms:[['Li',20,0,'L'],['Ni',60,0,'N'],['Lo',20,110,'L'],['No',60,110,'N']],
 props:{dn:{l:'الحساسية IΔn',o:['30','100','300'],v:'30'}},
 desc:'يقارن تيار الفاز الداخل مع العائد في النيوترال. إذا اختلفا بأكثر من الحساسية (تسريب عبر جسم إنسان أو عزل تالف) يفصل خلال أجزاء من الثانية. 30mA لحماية الأشخاص. لا يحمي من الحمل الزائد. زر T للاختبار الدوري.',
 st:()=>({on:true,trip:false,test:false,d:0}),
 stamp(c,S){if(c.st.on){S.r('Li','Lo',0.002);S.r('Ni','No',0.002);if(c.st.test)S.r('Lo','Ni',230/(1.6*c.p.dn/1000))}},
 logic(c,X){const s=c.st;if(!s.on)return false;if(c.fault&&c.fault.includes('trip')){s.on=false;s.trip=true;notify('فصل RCD',1);return true}const IL=isOpen(c,'Li','Lo')?ZERO:cdiv(X.vd(c,'Li','Lo'),{r:.002,i:0}),IN=isOpen(c,'Ni','No')?ZERO:cdiv(X.vd(c,'Ni','No'),{r:.002,i:0});const d=cabs(cadd(IL,IN));s.d=d;if(d>0.75*c.p.dn/1000){s.on=false;s.trip=true;notify(`فصل RCD ${c.lb||''}: تيار تسريب ${fmtA(d)} أكبر من ${c.p.dn}mA`,1);return true}return false},
 acts:[['toggle','تشغيل / فصل'],['test','زر الاختبار T',1]],
 act(c,a,down){const s=c.st;if(a==='test'){s.test=!!down;return}if(s.on)s.on=false;else{s.on=true;s.trip=false}},
 info:c=>`الحالة: ${c.st.on?'مغلق':c.st.trip?'مفصول بسبب تسريب':'مفتوح'}\nتيار التسريب الحالي: ${fmtA(c.st.d)}`,
 draw(c){const s=c.st;return box(80,110,'#f7f8fa',3)+`<rect x="4" y="14" width="72" height="82" rx="2" fill="#eceef3"/>`+tx(40,27,'RCD '+c.p.dn+'mA','sm','style="font-size:9.5px"')+lever(12,36,s.on)+`<g data-act="test" data-mom="1" style="cursor:pointer"><rect x="46" y="46" width="22" height="20" rx="3" fill="${s.test?'#f2a900':'#ffd88a'}" stroke="#a37b00"/>${tx(57,60,'T')}</g>`+`<rect x="8" y="84" width="64" height="5" fill="${s.trip?'#e0596a':s.on?'#2f9e6a':'#aaa'}"/>`}
});
def('fuse',{n:'فيوز (مصهر)',cat:'prot',w:40,h:90,terms:[['1',20,0],['2',20,90]],
 props:{In:{l:'التيار A',o:['2','4','6','10','16','25','32','63'],v:'10'}},
 desc:'مصهر gG: سلك ينصهر عند التيار الزائد. لا يعاد تشغيله بل يُستبدل بنفس القيمة. استبداله بقيمة أكبر خطأ شائع وخطير.',
 st:()=>({ok:true,h:0,I:0}),
 stamp(c,S){if(c.st.ok)S.r('1','2',0.004)},
 logic(c,X){if(!c.st.ok)return false;const I=X.im(c,'1','2',.004);c.st.I=I;if(I>8*c.p.In){X.short=true;c.st.ok=false;notify('انصهر الفيوز '+c.p.In+'A بسبب قصر.',1);return true}return false},
 tick(c,X,dt){if(c.st.ok&&thermal(c.st,c.st.I,+c.p.In,25,dt)){c.st.ok=false;notify('انصهر الفيوز '+c.p.In+'A بسبب حمل زائد.',1)}if(!c.st.ok)c.st.I=0},
 acts:[['reset','استبدال الفيوز']],act(c){c.st.ok=true;c.st.h=0},
 info:c=>c.st.ok?'سليم\nالتيار: '+fmtA(c.st.I):'منصهر — استبدله بنفس القيمة',
 draw(c){return box(40,90,'#454c5c',4)+`<rect x="8" y="22" width="24" height="46" rx="10" fill="#f6f3e8" stroke="#999"/>`+`<path d="M20 26v38" stroke="${c.st.ok?'#b87333':'none'}" stroke-width="2"/>`+(c.st.ok?'':`<path d="M20 26v14M20 52v12" stroke="#5a3a1a" stroke-width="2"/><circle cx="20" cy="46" r="5" fill="#222"/>`)+tx(20,82,c.p.In+'A','hd','style="font-size:10px"')}
});
def('isol',{n:'مفتاح عزل رئيسي 4P',cat:'prot',w:140,h:110,terms:[['1',20,0],['3',50,0],['5',80,0],['N1',115,0,'N'],['2',20,110],['4',50,110],['6',80,110],['N2',115,110,'N']],
 desc:'مفتاح فصل يدوي بدون حماية، لعزل اللوحة بالكامل قبل الصيانة ويقفل بقفل (LOTO). يفصل الفازات والنيوترال معاً.',
 st:()=>({on:true}),
 stamp(c,S){if(c.st.on){S.r('1','2',.002);S.r('3','4',.002);S.r('5','6',.002);S.r('N1','N2',.002)}},
 acts:[['toggle','تشغيل / فصل']],act(c){c.st.on=!c.st.on},
 info:c=>c.st.on?'موصول (ON)':'معزول (OFF) — آمن للقفل',
 draw(c){const on=c.st.on;return box(140,110,'#eef0f4',4)+`<g data-act="toggle" style="cursor:pointer"><circle cx="70" cy="55" r="28" fill="#ffd23f" stroke="#a37b00" stroke-width="2"/><rect x="${on?40:64}" y="${on?49:25}" width="${on?60:12}" height="${on?12:60}" rx="5" fill="#d0021b"/></g>`+tx(22,58,on?'ON':'OFF','sm','style="font-size:11px"')}
});
def('ols',{n:'أوفرلود حراري',cat:'prot',w:170,h:100,
 terms:[['1',20,0],['3',50,0],['5',80,0],['95',120,0],['97',150,0],['2',20,100],['4',50,100],['6',80,100],['96',120,100],['98',150,100]],
 props:{Ir:{l:'ضبط التيار Ir',o:['0.5','1','2.5','4','6.3','8','11','14','18','25','32'],v:'11'}},
 desc:'يتحسس حرارة تيار المحرك. عند الحمل الزائد أو فقد فاز يفتح تلامسه 95-96 (NC) في دائرة التحكم فيسقط الكونتاكتور، ويغلق 97-98 (NO) لإضاءة لمبة العطل. يُضبط على تيار لوحة المحرك. لا يحمي من القصر.',
 st:()=>({trip:false,h:0,I:0}),
 stamp(c,S){S.r('1','2',.002);S.r('3','4',.002);S.r('5','6',.002);if(c.st.trip)S.r('97','98',.01);else S.r('95','96',.01)},
 tick(c,X,dt){const s=c.st;const I=Math.max(X.im(c,'1','2',.002),X.im(c,'3','4',.002),X.im(c,'5','6',.002));s.I=I;if(!s.trip){const x=I/ +c.p.Ir;if(x>1.05)s.h+=dt*(x*x-1)/120;else s.h=Math.max(0,s.h-dt/40);if(s.h>=1){s.trip=true;notify(`فصل الأوفرلود ${c.lb||''}: تيار ${fmtA(I)} أكبر من الضبط ${c.p.Ir}A لمدة طويلة.`,1)}}else s.h=Math.max(0,s.h-dt/20)},
 acts:[['reset','Reset إعادة ضبط']],act(c){if(c.st.h<0.7){c.st.trip=false;c.st.h=0.3}else notify('انتظر حتى يبرد الأوفرلود ثم أعد الضبط.')},
 info:c=>`الحالة: ${c.st.trip?'مفصول (TRIP)':'طبيعي'}\nأعلى تيار: ${fmtA(c.st.I)}  الضبط: ${c.p.Ir}A\nالحرارة: ${Math.round(Math.min(1,c.st.h)*100)}%`,
 draw(c){const s=c.st;return box(170,100,'#dde1e8',4)+`<rect x="98" y="30" width="62" height="40" rx="4" fill="#c8ccd5"/>`+`<g data-act="reset" style="cursor:pointer"><rect x="104" y="36" width="24" height="26" rx="3" fill="#5b74f0"/>${tx(116,53,'R','hd')}</g>`+`<rect x="134" y="40" width="20" height="18" rx="2" fill="${s.trip?'#e0596a':'#2f9e6a'}"/>`+
  `<circle cx="50" cy="50" r="17" fill="#f6f6f2" stroke="#777"/><path d="M50 50 L${50+13*Math.cos((-140+(+c.p.Ir/32)*100)*DEG)} ${50+13*Math.sin((-140+(+c.p.Ir/32)*100)*DEG)}" stroke="#e0596a" stroke-width="3"/>`+tx(50,82,'Ir='+c.p.Ir+'A','sm')+`<rect x="98" y="74" width="${62*Math.min(1,s.h)}" height="5" fill="#f2a900"/>`}
});
// ---- Control
def('pbno',{n:'زر تشغيل NO',cat:'ctl',w:60,h:80,terms:[['3',30,0],['4',30,80]],
 desc:'ضاغط مفتوح طبيعياً (أخضر، 3-4 أو 13-14). يوصل فقط أثناء الضغط، لذلك يحتاج الكونتاكتور تلامساً ذاتياً (Hold). اضغط مطولاً.',
 st:()=>({p:false}),stamp(c,S){if(c.st.p)S.r('3','4',.01)},
 acts:[['press','اضغط (مطولاً)',1]],act(c,a,d){c.st.p=!!d},info:c=>c.st.p?'مضغوط':'غير مضغوط',
 draw(c){const p=c.st.p;return box(60,80,'#353b48',8)+`<g data-act="press" data-mom="1" style="cursor:pointer"><circle cx="30" cy="40" r="22" fill="#a3a9b5"/><circle cx="30" cy="40" r="${p?15:18}" fill="${p?'#237a52':'#2f9e6a'}" stroke="#1a5c3d" stroke-width="2"/>${tx(30,44,'I','hd','style="font-size:13px"')}</g>`}});
def('pbnc',{n:'زر إيقاف NC',cat:'ctl',w:60,h:80,terms:[['1',30,0],['2',30,80]],
 desc:'ضاغط مغلق طبيعياً (أحمر، 1-2 أو 11-12). يفتح الدائرة عند الضغط فيسقط الكونتاكتور. يوضع على التوالي في بداية دائرة التحكم.',
 st:()=>({p:false}),stamp(c,S){if(!c.st.p)S.r('1','2',.01)},
 acts:[['press','اضغط (مطولاً)',1]],act(c,a,d){c.st.p=!!d},info:c=>c.st.p?'مضغوط':'غير مضغوط',
 draw(c){const p=c.st.p;return box(60,80,'#353b48',8)+`<g data-act="press" data-mom="1" style="cursor:pointer"><circle cx="30" cy="40" r="22" fill="#a3a9b5"/><circle cx="30" cy="40" r="${p?15:18}" fill="${p?'#b23a49':'#e0596a'}" stroke="#7d2230" stroke-width="2"/>${tx(30,44,'O','hd','style="font-size:13px"')}</g>`}});
def('estop',{n:'زر طوارئ',cat:'ctl',w:70,h:90,terms:[['1',35,0],['2',35,90]],
 desc:'رأس فطر أحمر على خلفية صفراء، تلامس NC بمسك ميكانيكي: يبقى مضغوطاً حتى يُحرر يدوياً.',
 st:()=>({p:false}),stamp(c,S){if(!c.st.p)S.r('1','2',.01)},
 acts:[['toggle','ضغط / تحرير']],act(c){c.st.p=!c.st.p},info:c=>c.st.p?'مضغوط ومقفل':'محرر',
 draw(c){const p=c.st.p;return box(70,90,'#ffd23f',8)+`<g data-act="toggle" style="cursor:pointer"><circle cx="35" cy="45" r="${p?22:27}" fill="#d43d3d" stroke="#7d2230" stroke-width="3"/><circle cx="29" cy="38" r="7" fill="#fff" opacity=".25"/></g>`+tx(35,84,'STOP','sm','style="font-size:9px"')}});
def('sw1',{n:'مفتاح إنارة مفرد',cat:'ctl',w:70,h:80,terms:[['L',35,0],['L1',35,80]],
 desc:'مفتاح فردي يقطع الفاز فقط. قطع النيوترال بدل الفاز يترك اللمبة مكهربة وهي مطفأة.',
 st:()=>({on:false}),stamp(c,S){if(c.st.on)S.r('L','L1',.005)},
 acts:[['toggle','تبديل']],act(c){c.st.on=!c.st.on},info:c=>c.st.on?'مغلق':'مفتوح',
 draw(c){const on=c.st.on;return box(70,80,'#fdfdfb',10)+`<g data-act="toggle" style="cursor:pointer"><rect x="17" y="18" width="36" height="44" rx="6" fill="#eef0f2" stroke="#b5b9c2"/><rect x="21" y="${on?22:40}" width="28" height="18" rx="4" fill="${on?'#dfe2e7':'#cdd1d8'}" stroke="#a0a5ae"/></g>`}});
def('sw2',{n:'مفتاح درج (Two-way)',cat:'ctl',w:80,h:90,terms:[['C',40,0,'COM'],['L1',15,90],['L2',65,90]],
 desc:'مفتاح تحويلة له طرف مشترك COM وطرفان. مفتاحان منه مع سلكي ربط (Strappers) يتحكمان بلمبة من مكانين.',
 st:()=>({pos:1}),stamp(c,S){S.r('C','L'+c.st.pos,.005)},
 acts:[['toggle','تبديل']],act(c){c.st.pos=c.st.pos===1?2:1},info:c=>'COM موصول مع L'+c.st.pos,
 draw(c){const p=c.st.pos;return box(80,90,'#fdfdfb',10)+`<g data-act="toggle" style="cursor:pointer"><rect x="20" y="18" width="40" height="48" rx="6" fill="#eef0f2" stroke="#b5b9c2"/><rect x="24" y="${p===1?22:44}" width="32" height="18" rx="4" fill="#d6d9df" stroke="#a0a5ae"/></g><path d="M40 6 L${p===1?18:62} 80" stroke="#b87333" stroke-width="2" opacity=".5"/>`}});
def('sel',{n:'مفتاح اختيار يدوي-0-تلقائي',cat:'ctl',w:80,h:90,terms:[['C',40,0],['1',15,90,'H'],['2',65,90,'A']],
 desc:'مفتاح اختيار بثلاث وضعيات: H يدوي (تشغيل مباشر)، 0 إيقاف، A تلقائي (من حساس أو عوامة). شائع في لوحات المضخات.',
 st:()=>({pos:2}),stamp(c,S){if(c.st.pos)S.r('C',String(c.st.pos),.01)},
 acts:[['next','تدوير'],['p1','يدوي H'],['p0','إيقاف 0'],['p2','تلقائي A']],act(c,a){if(a==='next')c.st.pos=(c.st.pos+1)%3;else c.st.pos=+a[1]},
 info:c=>'الوضع: '+['0 إيقاف','H يدوي','A تلقائي'][c.st.pos],
 draw(c){const ang=[0,-45,45][c.st.pos];return box(80,90,'#353b48',8)+`<g data-act="next" style="cursor:pointer"><circle cx="40" cy="45" r="24" fill="#c8ccd5"/><g transform="rotate(${ang} 40 45)"><rect x="34" y="23" width="12" height="44" rx="6" fill="#1f232b"/><path d="M40 26v10" stroke="#fff" stroke-width="3"/></g></g>`+tx(14,20,'H','hd')+tx(40,14,'0','hd')+tx(66,20,'A','hd')}});
const coilOk=(c,v)=>v>0.8*(+c.p.Uc||230),coilOff=(c,v)=>v<0.5*(+c.p.Uc||230);
def('cont',{n:'كونتاكتور',cat:'ctl',w:170,h:130,
 terms:[['A1',15,0],['1',45,0],['3',72,0],['5',99,0],['13',128,0],['21',155,0],['A2',15,130],['2',45,130],['4',72,130],['6',99,130],['14',128,130],['22',155,130]],
 props:{Uc:{l:'جهد الملف V',o:['230','24'],v:'230'}},
 desc:'مفتاح كهرومغناطيسي: عند تغذية الملف A1-A2 بجهده المقنن يسحب فتغلق التلامسات الرئيسية 1-2، 3-4، 5-6 والمساعد 13-14 (NO) ويفتح 21-22 (NC). تصنيف AC-3 للمحركات.',
 st:()=>({on:false,v:0}),
 stamp(c,S){const U=+c.p.Uc||230;S.r('A1','A2',U*U/8);if(c.st.on){S.r('1','2',.002);S.r('3','4',.002);S.r('5','6',.002);S.r('13','14',.01)}else S.r('21','22',.01)},
 logic(c,X){const v=X.vm(c,'A1','A2');c.st.v=v;if(v>1.3*(+c.p.Uc)&&!c.st.burn){c.st.burn=1;notify('جهد ملف الكونتاكتور '+c.lb+' أعلى من المقنن! تأكد من جهد الملف.',1)}if(!c.st.on&&coilOk(c,v)){c.st.on=true;return true}if(c.st.on&&coilOff(c,v)){c.st.on=false;return true}return false},
 info:c=>`الملف (${c.p.Uc}V): ${c.st.on?'مسحوب ON':'غير مسحوب'}  الجهد ${c.st.v.toFixed(0)}V\nالرئيسية و13-14: ${c.st.on?'مغلقة':'مفتوحة'} | 21-22: ${c.st.on?'مفتوح':'مغلق'}`,
 draw(c){const on=c.st.on;return box(170,130,'#e3e6ec',6)+`<rect x="30" y="22" width="80" height="86" rx="4" fill="#d3d7df"/><rect x="118" y="22" width="46" height="86" rx="4" fill="#dadee5"/>`+
  `<rect x="52" y="40" width="36" height="${on?44:28}" rx="3" fill="#2a2f3a"/><rect x="58" y="${on?70:52}" width="24" height="10" fill="${on?'#2f9e6a':'#888'}"/>`+tx(70,100,on?'ON':'OFF','sm')+tx(141,50,'NO','sm','style="font-size:8px"')+tx(141,62,'13-14','sm','style="font-size:8px"')+tx(141,82,'NC','sm','style="font-size:8px"')+tx(141,94,'21-22','sm','style="font-size:8px"')+tx(16,74,c.p.Uc+'V','sm','style="font-size:8px"')}
});
def('timer',{n:'مؤقت تأخير تشغيل',cat:'ctl',w:110,h:110,terms:[['A1',18,0],['15',60,0],['A2',18,110],['16',60,110],['18',92,110]],
 props:{t:{l:'زمن التأخير s',o:['2','3','5','8','10'],v:'5'},Uc:{l:'جهد الملف V',o:['230','24'],v:'230'}},
 desc:'مؤقت On-delay: عند تغذية الملف يبدأ العد، وبعد انتهاء الزمن ينتقل التلامس 15 من 16 (NC) إلى 18 (NO). يُستخدم في نجمة-دلتا للانتقال بعد تسارع المحرك.',
 st:()=>({en:false,el:0,out:false}),
 stamp(c,S){const U=+c.p.Uc||230;S.r('A1','A2',U*U/2.3);if(c.st.out)S.r('15','18',.01);else S.r('15','16',.01)},
 logic(c,X){const en=coilOk(c,X.vm(c,'A1','A2'));c.st.en=en;if(!en&&(c.st.out||c.st.el>0)){const ch=c.st.out;c.st.out=false;c.st.el=0;return ch}return false},
 tick(c,X,dt){if(c.st.en&&!c.st.out){c.st.el+=dt;if(c.st.el>=+c.p.t)c.st.out=true}},
 info:c=>`الملف: ${c.st.en?'مغذى':'غير مغذى'}  الزمن: ${c.st.el.toFixed(1)} / ${c.p.t}s\nالتلامس: 15 ${c.st.out?'مع 18':'مع 16'}`,
 draw(c){const s=c.st,f=Math.min(1,s.el/ +c.p.t);return box(110,110,'#f2f4f7',4)+`<rect x="10" y="22" width="90" height="26" rx="3" fill="#20241f"/>`+tx(55,40,(s.en&&!s.out?(+c.p.t-s.el).toFixed(1):s.out?'0.0':c.p.t+'.0')+'s','lcd','style="fill:#9cff8a;font-size:14px"')+`<rect x="10" y="54" width="90" height="6" fill="#d9dce3"/><rect x="10" y="54" width="${90*f}" height="6" fill="#f2a900"/>`+ledc(30,76,s.en,'#2f9e6a')+tx(30,96,'U')+ledc(80,76,s.out,'#f2a900')+tx(80,96,'R')}
});
def('vmr',{n:'ريليه مراقبة الجهد',cat:'ctl',w:150,h:110,
 terms:[['L1',20,0],['L2',45,0],['L3',70,0],['N',95,0],['12',15,110],['11',38,110],['14',61,110],['22',89,110],['21',112,110],['24',135,110]],
 desc:'يراقب جهد الفازات الثلاث. إذا كانت كلها سليمة لمدة ثانيتين يغلق 11-14 و21-24، وإذا نقص أي فاز يرجع فوراً إلى 11-12 و21-22. يُستخدم في ATS لتشغيل المولد ونقل الأحمال.',
 st:()=>({ok:true,t:2,v:[0,0,0]}),
 stamp(c,S){['L1','L2','L3'].forEach(k=>S.r(k,'N',1e5));if(c.st.ok){S.r('11','14',.01);S.r('21','24',.01)}else{S.r('11','12',.01);S.r('21','22',.01)}},
 logic(c,X){const v=['L1','L2','L3'].map(k=>X.vm(c,k,'N'));c.st.v=v;const h=v.every(x=>x>195&&x<260);c.st.h=h;if(!h&&c.st.ok){c.st.ok=false;c.st.t=0;return true}return false},
 tick(c,X,dt){if(c.st.h&&!c.st.ok){c.st.t+=dt;if(c.st.t>=2)c.st.ok=true}},
 info:c=>`الجهود: ${c.st.v.map(v=>v.toFixed(0)).join(' / ')} V\nالحالة: ${c.st.ok?'سليم: 11-14 و21-24 مغلقة':'عطل جهد: 11-12 و21-22 مغلقة'}`,
 draw(c){return box(150,110,'#f2f4f7',4)+`<rect x="10" y="22" width="130" height="30" rx="4" fill="#e4eaff"/>`+tx(75,42,'U< U> مراقبة','sm','style="font-size:11px"')+ledc(30,72,c.st.h,'#2f9e6a')+tx(30,92,'U')+ledc(75,72,c.st.ok,'#f2a900')+tx(75,92,'R')+ledc(120,72,!c.st.h,'#e0596a')+tx(120,92,'F')}});
def('pilot',{n:'لمبة إشارة',cat:'ctl',w:50,h:70,terms:[['X1',25,0],['X2',25,70]],
 props:{col:{l:'اللون',o:['أخضر','أحمر','أصفر'],v:'أخضر'},U:{l:'الجهد V',o:['230','24'],v:'230'}},
 desc:'لمبة بيان على باب اللوحة: الأخضر للتشغيل، الأحمر للعطل، الأصفر للتحذير.',
 st:()=>({v:0}),stamp(c,S){const U=+c.p.U;S.r('X1','X2',U*U/2)},tick(c,X){c.st.v=X.vm(c,'X1','X2')},
 info:c=>'الجهد: '+fmtV(c.st.v),
 draw(c){const col={'أخضر':'#2bff7a','أحمر':'#ff3b30','أصفر':'#ffcc00'}[c.p.col];const on=c.st.v>0.65*c.p.U;return box(50,70,'#353b48',8)+`<circle cx="25" cy="35" r="17" fill="#8a909c"/><circle cx="25" cy="35" r="13" fill="${on?col:'#565c68'}" stroke="#222"/>`+(on?`<circle cx="25" cy="35" r="24" fill="${col}" opacity=".3"/>`:'')}
});
def('cos',{n:'مفتاح تحويل يدوي I-0-II',cat:'ctl',w:240,h:150,
 terms:[['I1',20,0,'L1'],['I2',45,0,'L2'],['I3',70,0,'L3'],['IN',95,0,'N'],['II1',145,0,'L1'],['II2',170,0,'L2'],['II3',195,0,'L3'],['IIN',220,0,'N'],['O1',75,150,'L1'],['O2',100,150,'L2'],['O3',125,150,'L3'],['ON',150,150,'N']],
 desc:'مفتاح تحويل 4 أقطاب: I الشبكة – 0 فصل – II المولد. يمنع ميكانيكياً توصيل المصدرين معاً ويمنع التغذية العكسية للشبكة.',
 st:()=>({pos:1}),
 stamp(c,S){const p=c.st.pos;if(p===0)return;const pre=p===1?'I':'II';['1','2','3','N'].forEach(k=>S.r(pre+k,'O'+k,.002))},
 acts:[['next','تدوير المقبض'],['p1','وضع I (الشبكة)'],['p0','وضع 0'],['p2','وضع II (المولد)']],
 act(c,a){if(a==='next')c.st.pos=(c.st.pos+1)%3;else c.st.pos=+a[1]},
 info:c=>'الوضع: '+['0 — فصل','I — الشبكة','II — المولد'][c.st.pos],
 draw(c){const ang=[0,-50,50][c.st.pos];return box(240,150,'#eef0f4',6)+tx(57,24,'I  الشبكة','sm')+tx(182,24,'II  المولد','sm')+`<g data-act="next" style="cursor:pointer"><circle cx="120" cy="80" r="34" fill="#ffd23f" stroke="#a37b00" stroke-width="2"/><g transform="rotate(${ang} 120 80)"><rect x="112" y="46" width="16" height="68" rx="7" fill="#1f232b"/><path d="M120 50v12" stroke="#fff" stroke-width="3"/></g></g>`+tx(72,70,'I','sm','style="font-size:14px"')+tx(120,128,'0','sm','style="font-size:12px"')+tx(168,70,'II','sm','style="font-size:14px"')}
});
def('tank',{n:'خزان بعوامة',cat:'ctl',w:130,h:170,terms:[['C',30,0],['NO',65,0],['NC',100,0]],
 props:{use:{l:'الاستهلاك %/ث',o:['2','4','8'],v:'4'}},
 desc:'خزان ماء بمفتاح عوامة: عندما ينخفض المستوى إلى 20% يُغلق C-NO (طلب تشغيل المضخة) ويبقى مغلقاً حتى يمتلئ إلى 90%. المضخة العاملة في الدائرة تملأ الخزان.',
 st:()=>({lvl:55,need:false}),
 stamp(c,S){if(c.st.need)S.r('C','NO',.01);else S.r('C','NC',.01)},
 tick(c,X,dt){const s=c.st;const pumps=comps.filter(o=>(o.type==='mot1'||o.type==='mot3')&&Math.abs(o.st.s||0)>0.8).length;s.lvl=Math.max(0,Math.min(100,s.lvl+dt*(pumps*10-(+c.p.use))));if(s.lvl<=20)s.need=true;if(s.lvl>=90)s.need=false},
 acts:[['drain','تفريغ سريع'],['fill','ملء']],act(c,a){c.st.lvl=a==='drain'?15:95},
 info:c=>`المستوى: ${c.st.lvl.toFixed(0)}%\nالعوامة: ${c.st.need?'تطلب التشغيل (C-NO مغلق)':'لا تطلب (C-NC مغلق)'}`,
 draw(c){const l=c.st.lvl;return `<rect class="bx" x="10" y="20" width="110" height="140" rx="10" fill="#f3f7fb" stroke="#7d8494" stroke-width="1.4"/><rect x="14" y="${24+132*(1-l/100)}" width="102" height="${132*l/100}" rx="7" fill="#7fb6f0" opacity=".85"/><path d="M14 ${24+132*(1-0.9)}h102M14 ${24+132*0.8}h102" stroke="#5b74f0" stroke-dasharray="4 4"/><circle cx="95" cy="${Math.min(150,30+132*(1-l/100))}" r="8" fill="#f2a900" stroke="#a37b00"/>`+tx(60,98,l.toFixed(0)+'%','sm','style="font-size:16px"')+tx(60,14,'خزان','sm')}});
// ---- Loads
def('lamp',{n:'لمبة إنارة',cat:'load',w:70,h:100,terms:[['L',20,100],['N',50,100]],
 props:{V:{l:'الجهد المقنن',o:['230','12'],v:'230'},P:{l:'القدرة W',o:['25','60','100','21'],v:'100'}},
 desc:'حمل مقاومي. R = V²/P. إذا زاد الجهد عن 125% من المقنن (مثلاً 400V على لمبة 230V) يحترق الفتيل.',
 st:()=>({b:0,burnt:false,t:0,v:0}),
 stamp(c,S){if(!c.st.burnt)S.r('L','N',(+c.p.V)**2/ +c.p.P)},
 tick(c,X,dt){const v=X.vm(c,'L','N'),Vr=+c.p.V;c.st.v=v;const open=isOpen(c,'L','N');c.st.b=c.st.burnt||open?0:Math.min(1.4,(v/Vr)**2);if(!c.st.burnt&&!open&&v>1.25*Vr){c.st.t+=dt;if(c.st.t>0.4){c.st.burnt=true;notify('احترقت اللمبة: الجهد '+fmtV(v)+' أعلى من المقنن '+Vr+'V.',1)}}else c.st.t=0},
 acts:[['reset','استبدال اللمبة']],act(c){c.st.burnt=false;c.st.t=0},
 info:c=>c.st.burnt?'محترقة':`الجهد: ${fmtV(c.st.v)}\nالقدرة: ${(c.st.b*c.p.P).toFixed(1)} W`,
 draw(c){const b=c.st.b;return (b>0.02?`<circle cx="35" cy="34" r="${30+b*20}" fill="url(#glow)" opacity="${Math.min(1,b)}"/>`:'')+`<rect class="bx" x="18" y="62" width="34" height="38" rx="4" fill="#c3c7cf" stroke="#7d8494"/><path d="M18 70h34M18 78h34M18 86h34" stroke="#969ba5"/>`+`<path d="M22 62 C4 46 6 6 35 6 C64 6 66 46 48 62Z" fill="${c.st.burnt?'#d5d8dd':b>0.02?`rgba(255,${200+55*Math.min(1,b)|0},120,${0.35+0.6*Math.min(1,b)})`:'#f1f4f7'}" stroke="#9aa3ad" stroke-width="1.5"/>`+(c.st.burnt?`<path d="M28 44 l5 -12 M42 44 l-5 -14" stroke="#444" stroke-width="1.5"/>`:`<path d="M28 50 V36 l4 -6 3 6 3 -6 4 6 V50" fill="none" stroke="${b>0.05?'#fff':'#777'}" stroke-width="1.6"/>`)}
});
def('heater',{n:'سخان مقاومي',cat:'load',w:120,h:70,terms:[['L',35,70],['N',85,70]],
 props:{P:{l:'القدرة W',o:['1000','2000','3000'],v:'2000'}},
 desc:'حمل مقاومي بقدرة عالية. سخان 3kW يسحب حوالي 13A ويحتاج دائرة مستقلة بقاطع 16–20A وكابل 2.5mm².',
 st:()=>({v:0}),stamp(c,S){S.r('L','N',230*230/ +c.p.P)},tick(c,X){c.st.v=X.vm(c,'L','N')},
 info:c=>`الجهد: ${fmtV(c.st.v)}\nالتيار: ${fmtA(c.st.v*c.p.P/52900)}\nالقدرة: ${(c.st.v**2*c.p.P/52900).toFixed(0)} W`,
 draw(c){const k=Math.min(1,(c.st.v/230)**2);return box(120,70,'#d9dce2',8)+`<path d="M14 30 q6 -14 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0" fill="none" stroke="rgb(${120+135*k|0},${80-40*k|0},40)" stroke-width="${4+2*k}"/>`+tx(60,56,(c.p.P/1000)+' kW')}
});
const SER=[1,4.7,10,20,47,100,220,470,1000,4700,10000];
def('res',{n:'مقاومة',cat:'load',w:90,h:40,terms:[['a',0,20,'',0],['b',90,20,'',0]],
 props:{R:{l:'القيمة Ω',o:SER.map(String),v:'10'},W:{l:'تحمل القدرة',o:['0.25','5','50'],v:'5'}},
 desc:'مقاومة ثابتة. V = I×R و P = I²R. إذا زادت القدرة عن ضعف تحمّلها تحترق وتصبح دائرة مفتوحة.',
 st:()=>({burnt:false,t:0,I:0}),
 stamp(c,S){if(!c.st.burnt)S.r('a','b',+c.p.R)},
 tick(c,X,dt){if(c.st.burnt||isOpen(c,'a','b')){c.st.I=0;return}const I=X.im(c,'a','b',+c.p.R);c.st.I=I;if(I*I*c.p.R>2*c.p.W){c.st.t+=dt;if(c.st.t>1){c.st.burnt=true;notify('احترقت المقاومة: القدرة '+(I*I*c.p.R).toFixed(1)+'W أكبر من تحملها '+c.p.W+'W.',1)}}else c.st.t=0},
 acts:[['reset','استبدال']],act(c){c.st.burnt=false},
 info:c=>c.st.burnt?'محترقة (مفتوحة)':`التيار: ${fmtA(c.st.I)}\nالجهد: ${fmtV(c.st.I*c.p.R)}\nالقدرة: ${(c.st.I**2*c.p.R).toFixed(2)} W من ${c.p.W} W`,
 draw(c){const R=+c.p.R;const e=Math.floor(Math.log10(R)+1e-9)-1;const d=Math.round(R/10**e);const bc=['#000','#8B4513','#e00','#f80','#ff0','#0a0','#00f','#80f','#888','#fff'];const m=e<0?'#d4af37':bc[e];
  return `<path d="M0 20h14M76 20h14" stroke="#999" stroke-width="3"/><rect class="bx" x="12" y="8" width="66" height="24" rx="10" fill="${c.st.burnt?'#3a2a20':'#ead6ac'}" stroke="#8a7550"/>`+[bc[Math.floor(d/10)],bc[d%10],m,'#d4af37'].map((col,i)=>`<rect x="${24+i*12}" y="8" width="6" height="24" fill="${col}"/>`).join('')+tx(45,-2,fmtR(R),'sm','style="font-size:9px"')}
});
const INS={'سليم':5e8,'رطوبة':6e5,'تالف':2000};
const motZ=(P,Vw,s)=>{const S=P*1000/(0.88*0.85)/3;const zr=Vw*Vw/S,zs=zr/6.5;const k=Math.pow(Math.min(1,Math.abs(s)/0.97),4);return cpol(zs+(zr-zs)*k,(69.5+(31.8-69.5)*k))};
def('mot3',{n:'محرك حثي 3 فاز',cat:'load',w:180,h:200,
 terms:[['W2',55,25,'W2',-11],['U2',90,25,'U2',-11],['V2',125,25,'V2',-11],['U1',55,58,'U1',20],['V1',90,58,'V1',20],['W1',125,58,'W1',20],['PE',163,42,'⏚',-11]],
 props:{P:{l:'القدرة kW',o:['1.5','4','5.5','11'],v:'5.5'},ins:{l:'حالة العزل',o:['سليم','رطوبة','تالف'],v:'سليم'}},
 desc:'محرك قفص سنجابي 400VΔ/690VY، 1450rpm. علبة الأطراف فيها 6 أطراف لثلاثة ملفات. نجمة = U2+V2+W2 معاً، دلتا = U1-W2، V1-U2، W1-V2. تيار البدء المباشر 6–7 أضعاف المقنن. فقد فاز = همهمة بدون دوران.',
 st:()=>({s:0,ang:0,msg:'متوقف',Iw:[0,0,0],T:0,P:0,f:1}),
 stamp(c,S){const f=Math.max(0.1,c.st.f||1);const Z=csc(motZ(+c.p.P,400,c.st.s/Math.max(0.1,f)),f);S.z('U1','U2',Z);S.z('V1','V2',Z);S.z('W1','W2',Z);const ri=INS[c.p.ins]||5e8;['U1','V1','W1'].forEach(t=>S.r(t,'PE',ri))},
 tick(c,X,dt){const s=c.st;const f=X.tag(c,'U1');s.f=f;const Va=X.vd(c,'U1','U2'),Vb=X.vd(c,'V1','V2'),Vc=X.vd(c,'W1','W2');
  const V1=csc(cadd(Va,cadd(cmul(A120,Vb),cmul(A240,Vc))),1/3),V2=csc(cadd(Va,cadd(cmul(A240,Vb),cmul(A120,Vc))),1/3);
  const ff=Math.max(0.1,f);const T=(cabs(V1)**2-cabs(V2)**2)/(160000*ff*ff);s.T=T;const Z=csc(motZ(+c.p.P,400,s.s/ff),ff);s.Iw=[Va,Vb,Vc].map(v=>cabs(v)/cabs(Z));
  const vmax=Math.max(cabs(Va),cabs(Vb),cabs(Vc));s.P=[Va,Vb,Vc].reduce((a,v)=>a+cabs(v)**2*Math.cos(Math.atan2(Z.i,Z.r))/cabs(Z),0);
  let tgt=0;if(Math.abs(T)>0.2&&f>0.02)tgt=Math.sign(T)*(Math.abs(T)>0.3?0.97:0.9)*Math.min(1,f);
  const acc=dt/1.2*Math.max(0.25,Math.min(1.2,Math.abs(T)));
  if(tgt===0)s.s+=-Math.sign(s.s)*Math.min(Math.abs(s.s),dt/2.5);else{if(Math.abs(tgt-s.s)<acc)s.s=tgt;else s.s+=Math.sign(tgt-s.s)*acc}
  s.ang=(s.ang+s.s*dt*600)%360;
  s.msg=vmax>1.2*400*ff?'جهد زائد على الملفات! تحقق من التوصيل':tgt!==0?(Math.abs(s.s)<0.88*Math.min(1,f)?'يتسارع (تيار بدء عالٍ)':'يعمل '+(s.s>0?'باتجاه عقارب الساعة':'عكس عقارب الساعة')):vmax>60?'همهمة بدون دوران: فقد فاز أو توصيل خاطئ!':Math.abs(s.s)>0.02?'يتباطأ...':'متوقف';
  if(vmax>60&&tgt===0)s.hum=(s.hum||0)+dt;else s.hum=0;if(s.hum>0&&s.hum<dt*1.5)notify('المحرك '+(c.lb||'')+' يهمهم ولا يدور: فقد فاز أو ملفات غير موصلة صحيحاً.',1)},
 info:c=>{const s=c.st;return`الحالة: ${s.msg}\nالسرعة: ${Math.round(Math.abs(s.s)*1500)} rpm${s.f!==1?'  التردد: '+(s.f*50).toFixed(0)+'Hz':''}\nتيار الملفات: ${s.Iw.map(fmtA).join(' | ')}\nالقدرة المسحوبة: ${(s.P/1000).toFixed(2)} kW`},
 draw(c){const s=c.st;const sp=Math.abs(s.s);return `<rect x="0" y="85" width="180" height="105" rx="12" fill="url(#met)" stroke="#2b3f8a"/>`+[0,1,2,3,4,5,6].map(i=>`<rect x="8" y="${92+i*13}" width="164" height="5" rx="2" fill="#000" opacity=".14"/>`).join('')+
  `<rect class="bx" x="30" y="4" width="148" height="76" rx="6" fill="#5b74f0" stroke="#2b3f8a" stroke-width="1.4"/><rect x="38" y="10" width="110" height="64" rx="4" fill="#f4f1e4"/>`+
  `<circle cx="90" cy="138" r="40" fill="#2b3a6e" stroke="#18224a" stroke-width="3"/><g transform="rotate(${s.ang} 90 138)">${[0,60,120,180,240,300].map(a=>`<path d="M90 138 L${90+34*Math.cos(a*DEG)} ${138+34*Math.sin(a*DEG)} L${90+34*Math.cos((a+28)*DEG)} ${138+34*Math.sin((a+28)*DEG)}Z" fill="#b9c6f7"/>`).join('')}</g><circle cx="90" cy="138" r="7" fill="#ddd"/>`+
  (sp>0.05?`<text x="${s.s>0?150:30}" y="134" style="font-size:20px;fill:#ffd23f;text-anchor:middle">${s.s>0?'↻':'↺'}</text>`:'')+
  tx(90,184,c.p.P+'kW 400VΔ/690VY '+Math.round(sp*1500)+'rpm','hd','style="font-size:9.5px"')+tx(15,40,'M','sm','style="font-size:14px;fill:#2b3f8a"')+tx(15,56,'3~','sm','style="font-size:10px;fill:#2b3f8a"')}
});
def('mot1',{n:'محرك أحادي الطور',cat:'load',w:140,h:130,terms:[['L',40,22],['N',75,22],['PE',110,22,'⏚']],
 props:{P:{l:'القدرة kW',o:['0.37','0.75','1.5'],v:'0.75'}},
 desc:'محرك بمكثف تشغيل 230V (مضخات صغيرة، مراوح، كمبروسرات). تيار البدء 4–6 أضعاف المقنن.',
 st:()=>({s:0,ang:0,v:0}),
 stamp(c,S){const zr=230*230/(c.p.P*1000/(0.8*0.75)),k=Math.pow(c.st.s/0.96,4);S.z('L','N',cpol(zr/5+(zr-zr/5)*k,70-35*k))},
 tick(c,X,dt){const v=X.vm(c,'L','N');c.st.v=v;const open=isOpen(c,'L','N');if(v>0.75*230&&!open)c.st.s=Math.min(0.96,c.st.s+dt/1);else c.st.s=Math.max(0,c.st.s-dt/2.5);c.st.ang=(c.st.ang+c.st.s*dt*600)%360},
 info:c=>`الجهد: ${fmtV(c.st.v)}\nالسرعة: ${Math.round(c.st.s*1500)} rpm`,
 draw(c){return `<rect x="0" y="45" width="140" height="85" rx="10" fill="url(#met)" stroke="#2b3f8a"/><rect class="bx" x="25" y="4" width="100" height="40" rx="5" fill="#5b74f0" stroke="#2b3f8a"/><rect x="32" y="10" width="86" height="28" rx="3" fill="#f4f1e4"/><circle cx="70" cy="88" r="32" fill="#2b3a6e"/><g transform="rotate(${c.st.ang} 70 88)">${[0,90,180,270].map(a=>`<path d="M70 88 L${70+28*Math.cos(a*DEG)} ${88+28*Math.sin(a*DEG)} L${70+28*Math.cos((a+30)*DEG)} ${88+28*Math.sin((a+30)*DEG)}Z" fill="#b9c6f7"/>`).join('')}</g>`+tx(70,126,'1~ '+c.p.P+'kW','hd','style="font-size:9px"')}
});
def('cap',{n:'مكثفات تحسين القدرة',cat:'load',w:120,h:100,terms:[['L1',20,0],['L2',60,0],['L3',100,0]],
 props:{kvar:{l:'القدرة kVAR',o:['2.5','5','7.5','10','20'],v:'5'}},
 desc:'بنك مكثفات موصّل دلتا ينتج قدرة غير فعالة سعوية تعوّض القدرة الحثية للمحركات، فيرتفع معامل القدرة ويقل تيار الخط. زيادة المكثفات عن الحاجة تجعل الحمل سعوياً.',
 st:()=>({q:0}),stamp(c,S){const B=+c.p.kvar*1000/(3*160000);[['L1','L2'],['L2','L3'],['L3','L1']].forEach(([a,b])=>S.y(S.n(a),S.n(b),0,B))},
 tick(c,X){const B=+c.p.kvar*1000/(3*160000);c.st.q=[['L1','L2'],['L2','L3'],['L3','L1']].reduce((s,[a,b])=>s+X.vm(c,a,b)**2*B,0)},
 info:c=>'القدرة الحالية: '+(c.st.q/1000).toFixed(2)+' kVAR',
 draw(c){return box(120,100,'#eef0f4',6)+[0,1,2].map(i=>`<rect x="${16+i*32}" y="22" width="24" height="56" rx="6" fill="#5b74f0"/><rect x="${20+i*32}" y="26" width="16" height="6" rx="2" fill="#ffd88a"/>`).join('')+tx(60,94,c.p.kvar+' kVAR','sm')}});
// ---- Drives
def('soft',{n:'سوفت ستارتر',cat:'drive',w:120,h:150,terms:[['L1',20,0],['L2',60,0],['L3',100,0],['T1',20,150],['T2',60,150],['T3',100,150]],
 props:{Ilim:{l:'حد تيار البدء A',o:['20','30','40','60'],v:'40'},ramp:{l:'زمن التسارع s',o:['5','10'],v:'5'}},
 desc:'يبدأ المحرك بجهد منخفض ويرفعه تدريجياً مع تحديد التيار (ثايرستورات)، ثم يغلق كونتاكتور التجاوز (Bypass) بعد التسارع. يقلل تيار البدء والصدمات الميكانيكية. حد تيار منخفض جداً قد يمنع المحرك من الإقلاع.',
 st:()=>({run:false,R:30,el:0,byp:false,I:0}),
 stamp(c,S){const s=c.st;if(!s.run)return;const R=s.byp?0.002:s.R;S.r('L1','T1',R);S.r('L2','T2',R);S.r('L3','T3',R)},
 tick(c,X,dt){const s=c.st;s.I=s.run?Math.max(X.im(c,'L1','T1',s.byp?.002:s.R),X.im(c,'L2','T2',s.byp?.002:s.R),X.im(c,'L3','T3',s.byp?.002:s.R)):0;if(!s.run||s.byp)return;s.el+=dt;const lim=+c.p.Ilim;if(s.I>lim)s.R*=1.12;else s.R=Math.max(0.05,s.R*(1-dt*0.9/ +c.p.ramp*3));if(s.el>+c.p.ramp&&s.I<lim*0.45){s.byp=true;notify('السوفت ستارتر: اكتمل التسارع وأُغلق التجاوز Bypass')}},
 acts:[['run','تشغيل'],['stop','إيقاف']],act(c,a){const s=c.st;if(a==='run'&&!s.run){s.run=true;s.R=30;s.el=0;s.byp=false}if(a==='stop'){s.run=false;s.byp=false}},
 info:c=>`الحالة: ${!c.st.run?'متوقف':c.st.byp?'يعمل (Bypass)':'تسارع ناعم'}\nالتيار: ${fmtA(c.st.I)}  الحد: ${c.p.Ilim}A`,
 draw(c){const s=c.st;return box(120,150,'#3d4456',8)+`<rect x="12" y="18" width="96" height="36" rx="5" fill="#1f2a1f"/>`+tx(60,41,!s.run?'READY':s.byp?'BYPASS':'RAMP','lcd','style="fill:#9cff8a;font-size:13px"')+btnc(38,82,14,'#2f9e6a','تشغيل','run')+btnc(82,82,14,'#e0596a','إيقاف','stop')+ledc(36,118,s.run,'#2f9e6a')+ledc(84,118,s.byp,'#f2a900')+tx(60,140,'Soft Starter','hd','style="font-size:9px"')}});
def('vfd',{n:'عاكس تردد VFD',cat:'drive',w:130,h:170,terms:[['L1',20,0],['L2',65,0],['L3',110,0],['U',20,170],['V',65,170],['W',110,170]],
 props:{f:{l:'التردد المطلوب Hz',o:['10','20','30','40','50'],v:'50'},ramp:{l:'زمن التسارع s',o:['3','5','10'],v:'5'}},
 desc:'يحوّل 50Hz إلى تردد وجهد متغيرين (V/f) فيتحكم بسرعة المحرك: السرعة ∝ التردد. تيار البدء قريب من المقنن، وتوفير كبير في الطاقة للمضخات والمراوح. يعكس الدوران إلكترونياً.',
 st:()=>({run:false,f:0,dir:1,th:0,P:0,I:0}),
 stamp(c,S){const s=c.st;if(s.P>30){const R=3*52900/(s.P/0.96);['L1','L2','L3'].forEach(t=>S.r(t,'_s',R))}if(s.f>0.2){const V=230*Math.max(0.1,s.f/50);const sq=s.dir>0?PH:[0,120,-120];['U','V','W'].forEach((t,k)=>{S.vs(t,'_n',cpol(V,sq[k]),0.05);S.tag(t,s.f/50)})}},
 tick(c,X,dt){const s=c.st;const inV=Math.min(X.vm(c,'L1','L2'),X.vm(c,'L2','L3'));const tgt=(s.run&&inV>300)?+c.p.f:0;const r=50/ +c.p.ramp*dt;s.f=Math.abs(tgt-s.f)<r?tgt:s.f+Math.sign(tgt-s.f)*r;
  if(s.f>0.2){const V=230*Math.max(0.1,s.f/50);const sq=s.dir>0?PH:[0,120,-120];let P=0,I=0;['U','V','W'].forEach((t,k)=>{const E=cpol(V,sq[k]);const vt=X.vd(c,t,'_n');const Ik=cdiv(csub(E,vt),{r:.05,i:0});I=Math.max(I,cabs(Ik));P+=cmul(vt,conj(Ik)).r});s.P=Math.max(0,P);s.I=I}else{s.P=0;s.I=0}},
 acts:[['run','تشغيل'],['stop','إيقاف'],['dir','عكس الاتجاه']],act(c,a){const s=c.st;if(a==='run')s.run=true;if(a==='stop')s.run=false;if(a==='dir'){if(s.f>1){notify('أوقف المحرك أولاً ثم اعكس الاتجاه');return}s.dir*=-1}},
 info:c=>`التردد: ${c.st.f.toFixed(1)} Hz  الاتجاه: ${c.st.dir>0?'أمامي':'عكسي'}\nتيار الخرج: ${fmtA(c.st.I)}\nالقدرة: ${(c.st.P/1000).toFixed(2)} kW`,
 draw(c){const s=c.st;return box(130,170,'#eceef3',8)+`<rect x="12" y="16" width="106" height="44" rx="5" fill="#1f2a1f"/>`+tx(65,38,s.f.toFixed(1)+' Hz','lcd','style="fill:#9cff8a;font-size:16px"')+tx(65,54,(s.run?'RUN ':'STOP ')+(s.dir>0?'FWD':'REV'),'lcd','style="fill:#9cff8a;font-size:9px"')+btnc(36,90,14,'#2f9e6a','تشغيل','run')+btnc(94,90,14,'#e0596a','إيقاف','stop')+`<g data-act="dir" style="cursor:pointer"><rect x="42" y="112" width="46" height="22" rx="6" fill="#5b74f0"/>${tx(65,127,'⇄','hd','style="font-size:13px"')}</g>`+tx(65,154,'VFD','sm','style="font-size:12px"')}});
def('tr',{n:'محول تحكم',cat:'drive',w:110,h:120,terms:[['P1',25,0],['P2',85,0],['S1',25,120],['S2',85,120]],
 props:{r:{l:'النسبة',o:['400/24','230/24','400/230','230/12'],v:'400/24'},va:{l:'القدرة VA',o:['100','250','630'],v:'250'}},
 desc:'محول عزل لدوائر التحكم: يخفض الجهد (مثلاً 400V إلى 24V) فتصبح دائرة التحكم أكثر أماناً ومعزولة عن الشبكة. يُحمى الطرف الثانوي بفيوز صغير.',
 st:()=>({vp:{r:0,i:0},is:{r:0,i:0}}),
 stamp(c,S){const[a,b]=c.p.r.split('/').map(Number);const k=b/a;const Vs=b,Rs=Vs*Vs/ +c.p.va*0.04;S.r('P1','P2',a*a/(+c.p.va*0.04));S.vs('S1','S2',csc(c.st.vp,k),Rs);S.inj('P1',-c.st.is.r*k,-c.st.is.i*k);S.inj('P2',c.st.is.r*k,c.st.is.i*k)},
 tick(c,X){const[a,b]=c.p.r.split('/').map(Number);const k=b/a;const Rs=b*b/ +c.p.va*0.04;c.st.vp=X.vd(c,'P1','P2');c.st.is=cdiv(csub(csc(c.st.vp,k),X.vd(c,'S1','S2')),{r:Rs,i:0})},
 info:c=>`الابتدائي: ${fmtV(cabs(c.st.vp))}\nالثانوي: ${fmtV(cabs(c.st.vp)*c.p.r.split('/')[1]/c.p.r.split('/')[0])}  التيار: ${fmtA(cabs(c.st.is))}`,
 draw(c){return box(110,120,'#e3e6ec',6)+`<rect x="22" y="22" width="66" height="70" rx="4" fill="#5c6478"/><rect x="30" y="30" width="20" height="54" rx="3" fill="#c27a35"/><rect x="60" y="30" width="20" height="54" rx="3" fill="#c27a35"/>`+tx(55,108,c.p.r+'V','sm','style="font-size:10px"')}});
// ---- Meters
def('mm',{n:'ملتيميتر رقمي',cat:'meas',w:130,h:200,terms:[['A',25,200,'10A',-14],['COM',65,200,'COM',-14],['VO',105,200,'VΩ',-14]],
 props:{mode:{l:'الوضع',o:['V','A','Ω'],v:'V'}},
 desc:'الجهد: الأسود في COM والأحمر في VΩ ويوصل على التوازي. التيار: الأحمر في 10A ويوصل على التوالي. المقاومة: الدائرة مفصولة. خطأ شائع: قياس جهد والمجس في مدخل 10A = قصر وينصهر فيوز الجهاز.',
 st:()=>({fuse:true,disp:'',h:0}),
 stamp(c,S){if(c.st.fuse)S.r('A','COM',0.01);if(c.p.mode==='Ω'){S.r('VO','COM',3000);S.inj('VO',0.001,0);S.inj('COM',-0.001,0)}},
 logic(c,X){if(c.st.fuse&&X.im(c,'A','COM',.01)>40){c.st.fuse=false;X.short=true;notify('انصهر فيوز الملتيميتر! المجس كان في مدخل 10A وتم توصيله على جهد.',1);return true}return false},
 tick(c,X,dt){const s=c.st,m=c.p.mode;
  if(s.fuse&&thermal(s,X.im(c,'A','COM',.01),10,20,dt)){s.fuse=false;notify('انصهر فيوز 10A في الملتيميتر بسبب تيار زائد.',1)}
  if(m==='V'){const fl=X.deg(c,'VO')===0||X.deg(c,'COM')===0;const v=X.vm(c,'VO','COM');s.disp=fl?'0.00':v.toFixed(v<100?2:1);s.u='V~'}
  else if(m==='A'){s.disp=s.fuse?X.im(c,'A','COM',.01).toFixed(2):'0.00';s.u='A'}
  else{const v=X.vd(c,'VO','COM');const vm=cabs(v);if(Math.abs(v.i)>0.05||v.r<-0.05||vm>3.2){s.disp='LIVE';s.u='!'}else if(v.r>2.97){s.disp='OL';s.u='Ω'}else{const R=3000*v.r/(3-v.r);s.disp=R>=1000?(R/1000).toFixed(2)+'k':R.toFixed(1);s.u=R<30?'Ω •)))':'Ω'}}},
 acts:[['mode','تغيير الوضع'],['reset','استبدال الفيوز']],
 act(c,a){if(a==='mode'){const o=['V','A','Ω'];c.p.mode=o[(o.indexOf(c.p.mode)+1)%3]}else c.st.fuse=true},
 info:c=>`القراءة: ${c.st.disp} ${c.st.u||''}${c.st.disp==='LIVE'?'\nتحذير: تقيس مقاومة في دائرة مكهربة! افصل التغذية أولاً.':''}${c.st.fuse?'':'\nفيوز 10A منصهر'}`,
 meter:1,
 draw(c){const s=c.st,m=c.p.mode,ang={V:-40,A:0,'Ω':40}[m];return `<rect class="bx" width="130" height="200" rx="16" fill="#ffc53d" stroke="#a37b00" stroke-width="1.4"/><rect x="8" y="8" width="114" height="184" rx="10" fill="#2f3542"/>`+
  `<rect x="16" y="16" width="98" height="44" rx="4" fill="#c4dcae"/>`+tx(65,46,s.disp||'0.00','lcd','style="font-size:'+((s.disp||'').length>5?15:19)+'px'+(s.disp==='LIVE'?';fill:#b00':'')+'"')+tx(106,56,s.u||'','lcd','style="font-size:8px;text-anchor:end"')+
  `<g data-act="mode" style="cursor:pointer"><circle cx="65" cy="112" r="30" fill="#454c5c" stroke="#111"/><circle cx="65" cy="112" r="20" fill="#1f232b"/><rect x="62" y="84" width="6" height="22" rx="3" fill="#ffc53d" transform="rotate(${ang} 65 112)"/></g>`+
  tx(35,82,'V~','hd','style="font-size:11px;fill:'+(m==='V'?'#ffd23f':'#bbb')+'"')+tx(65,74,'A','hd','style="font-size:11px;fill:'+(m==='A'?'#ffd23f':'#bbb')+'"')+tx(95,82,'Ω','hd','style="font-size:11px;fill:'+(m==='Ω'?'#ffd23f':'#bbb')+'"')+
  `<circle cx="25" cy="170" r="9" fill="#e0596a" stroke="#111"/><circle cx="65" cy="170" r="9" fill="#111" stroke="#555"/><circle cx="105" cy="170" r="9" fill="#e0596a" stroke="#111"/>`+(s.fuse?'':tx(25,154,'FUSE','hd','style="font-size:8px;fill:#ff6b6b"'))}
});
const needle=(v,rng,lab,unit)=>{const f=Math.min(1.08,v/rng);const a=-150+f*120;return `<rect class="bx" width="110" height="110" rx="8" fill="#2f3542" stroke="#111"/><rect x="8" y="8" width="94" height="68" rx="4" fill="#f6f3e8"/><path d="M${55+40*Math.cos(-150*DEG)} ${70+40*Math.sin(-150*DEG)} A40 40 0 0 1 ${55+40*Math.cos(-30*DEG)} ${70+40*Math.sin(-30*DEG)}" fill="none" stroke="#333" stroke-width="1.5"/>`+[0,.25,.5,.75,1].map(t=>{const aa=(-150+t*120)*DEG;return`<path d="M${55+40*Math.cos(aa)} ${70+40*Math.sin(aa)} L${55+34*Math.cos(aa)} ${70+34*Math.sin(aa)}" stroke="#333"/><text x="${55+27*Math.cos(aa)}" y="${72+27*Math.sin(aa)}" style="font-size:7px;text-anchor:middle;fill:#333">${+(rng*t).toFixed(1)}</text>`}).join('')+`<path d="M55 70 L${55+42*Math.cos(a*DEG)} ${70+42*Math.sin(a*DEG)}" stroke="#e0596a" stroke-width="2"/><circle cx="55" cy="70" r="3" fill="#222"/>`+tx(55,62,unit,'sm','style="font-size:12px"')+tx(55,92,lab,'hd','style="font-size:10px"')};
def('amm',{n:'أميتر تماثلي',cat:'meas',w:110,h:110,terms:[['+',25,110,'+'],['-',85,110,'−']],
 props:{rng:{l:'المدى A',o:['1','10','50','100'],v:'10'}},meter:1,
 desc:'يقيس التيار ويوصل دائماً على التوالي (مقاومته شبه صفرية). توصيله على التوازي مع المصدر = قصر.',
 st:()=>({I:0}),stamp(c,S){S.r('+','-',0.001)},tick(c,X){c.st.I=X.im(c,'+','-',.001)},
 info:c=>'التيار: '+fmtA(c.st.I),draw:c=>needle(c.st.I,+c.p.rng,fmtA(c.st.I),'A')});
def('volt',{n:'فولتميتر تماثلي',cat:'meas',w:110,h:110,terms:[['+',25,110,'+'],['-',85,110,'−']],
 props:{rng:{l:'المدى V',o:['15','30','300','500'],v:'500'}},meter:1,
 desc:'يقيس الجهد ويوصل على التوازي (مقاومته عالية جداً). اختر مدى أكبر من الجهد المتوقع.',
 st:()=>({V:0}),tick(c,X){c.st.V=(X.deg(c,'+')&&X.deg(c,'-'))?X.vm(c,'+','-'):0},
 info:c=>'الجهد: '+fmtV(c.st.V),draw:c=>needle(c.st.V,+c.p.rng,fmtV(c.st.V),'V')});
def('clamp',{n:'كلامب ميتر (موصل)',cat:'meas',w:100,h:150,terms:[['a',0,30,'',0],['b',100,30,'',0]],meter:1,
 desc:'يقيس التيار بدون فصل الدائرة عبر المجال المغناطيسي حول السلك. ضع الفكين حول موصل واحد فقط. يمكنك أيضاً استخدام أداة «كلامب» من شريط المختبر والضغط على أي سلك.',
 st:()=>({I:0}),stamp(c,S){S.r('a','b',0.0005)},tick(c,X){c.st.I=X.im(c,'a','b',.0005)},
 info:c=>'التيار: '+fmtA(c.st.I),
 draw(c){return `<path d="M0 30h100" stroke="#b87333" stroke-width="4"/><path class="bx" d="M20 30 a30 26 0 0 1 60 0" fill="none" stroke="#e0596a" stroke-width="9"/><path d="M20 30 a30 26 0 0 0 60 0" fill="none" stroke="#e0596a" stroke-width="9"/><rect x="25" y="52" width="50" height="96" rx="10" fill="#e0596a" stroke="#8a2230"/><rect x="31" y="62" width="38" height="24" rx="3" fill="#c4dcae"/>`+tx(50,79,c.st.I<10?c.st.I.toFixed(2):c.st.I.toFixed(1),'lcd','style="font-size:12px"')+tx(50,100,'A~','hd','style="font-size:10px"')+`<circle cx="50" cy="124" r="12" fill="#2f3542"/>`}});
def('seq',{n:'كاشف تسلسل الأطوار',cat:'meas',w:120,h:90,terms:[['L1',25,0],['L2',60,0],['L3',95,0]],meter:1,
 desc:'يكشف ترتيب الفازات قبل تشغيل المحركات والمضخات لأول مرة أو بعد تغيير مصدر التغذية مثل المولد. التسلسل المعكوس يعكس دوران المحركات.',
 st:()=>({r:'—'}),
 tick(c,X){const a=X.v(c,'L1'),b=X.v(c,'L2'),d=X.v(c,'L3');const Va=csub(a,b),Vb=csub(b,d),Vc=csub(d,a);const m=Math.min(cabs(Va),cabs(Vb),cabs(Vc));if(m<100){c.st.r='فاز مفقود';return}
  const V1=cabs(cadd(Va,cadd(cmul(A120,Vb),cmul(A240,Vc)))),V2=cabs(cadd(Va,cadd(cmul(A240,Vb),cmul(A120,Vc))));c.st.r=V1>V2?'صحيح':'معكوس'},
 info:c=>'التسلسل: '+c.st.r,
 draw(c){const r=c.st.r;return box(120,90,'#5b74f0',8)+`<rect x="10" y="20" width="100" height="40" rx="4" fill="#eef1ff"/>`+tx(60,47,r==='صحيح'?'↻ L1-L2-L3':r==='معكوس'?'↺ معكوس':r,'sm','style="font-size:13px;fill:'+(r==='صحيح'?'#2f9e6a':'#e0596a')+'"')+tx(60,80,'Phase sequence','hd','style="font-size:9px"')}});
def('pa',{n:'محلل قدرة',cat:'meas',w:150,h:110,terms:[['I1',20,0,'L1'],['I2',50,0,'L2'],['I3',80,0,'L3'],['N',125,0],['O1',20,110,'L1'],['O2',50,110,'L2'],['O3',80,110,'L3']],meter:1,
 desc:'يُركّب على التغذية الثلاثية ويقيس القدرة الفعلية kW وغير الفعالة kVAR والظاهرية kVA ومعامل القدرة cosφ والتيار. أداة أساسية لدراسات الطاقة وتحسين معامل القدرة.',
 st:()=>({P:0,Q:0,I:0,pf:1}),
 stamp(c,S){S.r('I1','O1',1e-4);S.r('I2','O2',1e-4);S.r('I3','O3',1e-4)},
 tick(c,X){let P=0,Q=0,I=0;const ref=X.deg(c,'N')?X.v(c,'N'):csc(cadd(X.v(c,'I1'),cadd(X.v(c,'I2'),X.v(c,'I3'))),1/3);[1,2,3].forEach(k=>{const v=csub(X.v(c,'I'+k),ref);const ik=cdiv(X.vd(c,'I'+k,'O'+k),{r:1e-4,i:0});const s=cmul(v,conj(ik));P+=s.r;Q+=s.i;I=Math.max(I,cabs(ik))});Object.assign(c.st,{P,Q,I,pf:Math.hypot(P,Q)>1?P/Math.hypot(P,Q):1})},
 info:c=>{const s=c.st;return`P = ${(s.P/1000).toFixed(2)} kW   Q = ${(s.Q/1000).toFixed(2)} kVAR\nS = ${(Math.hypot(s.P,s.Q)/1000).toFixed(2)} kVA   cosφ = ${s.pf.toFixed(2)} ${s.Q<-50?'(سعوي)':s.Q>50?'(حثي)':''}\nأعلى تيار: ${fmtA(s.I)}`},
 draw(c){const s=c.st;return box(150,110,'#2f3542',8)+`<rect x="10" y="16" width="130" height="62" rx="5" fill="#1f2a1f"/>`+tx(75,36,(s.P/1000).toFixed(2)+' kW','lcd','style="fill:#9cff8a;font-size:13px"')+tx(75,53,'PF '+s.pf.toFixed(2)+'  '+(s.Q/1000).toFixed(1)+'kVAR','lcd','style="fill:#9cff8a;font-size:10px"')+tx(75,70,fmtA(s.I),'lcd','style="fill:#9cff8a;font-size:10px"')+tx(75,95,'Power Analyzer','hd','style="font-size:9px"')}});
def('meg',{n:'جهاز الميجر (عزل)',cat:'meas',w:130,h:180,terms:[['L',30,180,'L',-14],['E',100,180,'E',-14]],meter:1,
 props:{V:{l:'جهد الاختبار V',o:['250','500','1000'],v:'500'}},
 desc:'يقيس مقاومة العزل بجهد DC عالٍ (500V لدوائر 230/400V). الدائرة يجب أن تكون مفصولة ومعزولة. القيمة الدنيا المقبولة عادة 1MΩ، والمحرك السليم مئات الميغا أوم. اضغط مطولاً على TEST.',
 st:()=>({test:false,disp:'---',live:0}),
 stamp(c,S){if(c.st.test)S.vs('L','E',{r:+c.p.V,i:0},1e5)},
 tick(c,X){const s=c.st;const v=X.vd(c,'L','E');if(!s.test){s.live=cabs(v);s.disp=s.live>30?'LIVE':'---';return}const V=+c.p.V;if(Math.abs(v.i)>5||cabs(v)>V*1.05){s.disp='LIVE';return}const vm=v.r;if(vm>=V*0.99999){s.disp='>999M';return}const R=1e5*vm/(V-vm);s.disp=R>=1e6?(R/1e6).toFixed(R>=1e8?0:2)+'M':R>=1e3?(R/1e3).toFixed(1)+'k':R.toFixed(0)},
 acts:[['test','TEST (اضغط مطولاً)',1]],act(c,a,d){c.st.test=!!d},
 info:c=>`القراءة: ${c.st.disp}Ω${c.st.disp==='LIVE'?'\nخطر: الدائرة مكهربة! افصل واعزل قبل الاختبار.':''}`,
 draw(c){const s=c.st;return `<rect class="bx" width="130" height="180" rx="12" fill="#e0596a" stroke="#8a2230" stroke-width="1.4"/><rect x="8" y="8" width="114" height="164" rx="8" fill="#2f3542"/><rect x="16" y="16" width="98" height="44" rx="4" fill="#c4dcae"/>`+tx(65,44,s.disp+'Ω','lcd','style="font-size:15px'+(s.disp==='LIVE'?';fill:#b00':'')+'"')+tx(65,74,c.p.V+'V DC','hd','style="font-size:10px"')+btnc(65,110,20,s.test?'#b23a49':'#ffd23f','TEST','test',1)+tx(65,150,'MEGGER','hd','style="font-size:9px"')}});
def('etest',{n:'جهاز قياس مقاومة الأرض',cat:'meas',w:120,h:150,terms:[['E',60,150,'E',-14]],meter:1,
 desc:'يقيس مقاومة قطب التأريض بالنسبة للأرض الحقيقية (بطريقة 3 نقاط في الواقع مع أوتاد مساعدة). افصل رابط الاختبار بين القطب وقضيب الأرضي الرئيسي قبل القياس وإلا ستقرأ مسارات أخرى. اضغط مطولاً على TEST.',
 st:()=>({test:false,disp:'---'}),
 stamp(c,S){if(c.st.test)S.vsg('E',{r:20,i:0},200)},
 tick(c,X){if(!c.st.test)return;const v=X.v(c,'E').r;if(v>=19.99){c.st.disp='OL';return}const R=200*v/(20-v);c.st.disp=R.toFixed(R<10?2:1)},
 acts:[['test','TEST (اضغط مطولاً)',1]],act(c,a,d){c.st.test=!!d},
 info:c=>'مقاومة الأرض: '+c.st.disp+' Ω',
 draw(c){return `<rect class="bx" width="120" height="150" rx="12" fill="#ffc53d" stroke="#a37b00" stroke-width="1.4"/><rect x="8" y="8" width="104" height="134" rx="8" fill="#2f3542"/><rect x="16" y="16" width="88" height="40" rx="4" fill="#c4dcae"/>`+tx(60,42,c.st.disp+'Ω','lcd','style="font-size:15px"')+btnc(60,88,18,c.st.test?'#b23a49':'#2f9e6a','TEST','test',1)+tx(60,124,'EARTH','hd','style="font-size:9px"')}});
// ---- misc
def('bar',{n:'قضيب توزيع (N/PE)',cat:'misc',w:130,h:34,terms:[1,2,3,4,5,6].map(i=>['t'+i,12+(i-1)*21,17,'',0]),shorts:[['t1','t2','t3','t4','t5','t6']],
 props:{lab:{l:'النوع',o:['N','PE','L','0V'],v:'N'}},
 desc:'قضيب نحاسي (Busbar) لتجميع النيوترال أو الأرضي في اللوحة. كل نقاطه موصولة ببعضها. لا يجوز خلط قضيب N مع PE بعد قاطع RCD.',
 draw(c){const col={N:'#3d7be0',PE:'#2fa84f',L:'#8B4513','0V':'#6b7396'}[c.p.lab];return box(130,34,col,4)+`<rect x="4" y="10" width="122" height="14" rx="2" fill="#d6a85a"/>`+tx(-12,22,c.p.lab,'sm','style="font-size:12px;fill:'+col+'"')}});
def('rod',{n:'قطب تأريض',cat:'misc',w:60,h:120,terms:[['T',30,0,'',0]],
 props:{R:{l:'مقاومة الأرض Ω',o:['1','5','10','30','100'],v:'5'}},
 desc:'قضيب نحاسي مغروس في الأرض يربط نظام التأريض بالتربة. قيمته تعتمد على التربة والرطوبة وعمق القضيب.',
 stamp(c,S){S.rg('T',+c.p.R)},
 draw(c){return `<path d="M30 0V110" stroke="#c27a35" stroke-width="6"/><path d="M0 40h60" stroke="#8a6a3d" stroke-width="2"/><path d="M4 46h52M10 52h40M18 58h24" stroke="#a8875a" stroke-width="1.5"/>`+tx(30,30,c.p.R+'Ω','sm')}});
def('touch',{n:'عطل أرضي (لمس إنسان)',cat:'misc',w:70,h:100,terms:[['P',35,0,'',0]],
 desc:'يمثل جسم إنسان (≈1000Ω) يلمس موصلاً حياً وهو واقف على الأرض. التيار فوق 30mA قد يسبب رجفاناً قلبياً. وظيفة RCD أن يفصل قبل الخطر.',
 st:()=>({I:0,t:0}),stamp(c,S){S.rg('P',1000)},
 tick(c,X,dt){const I=cabs(X.v(c,'P'))/1000;c.st.I=I;if(I>0.03){c.st.t+=dt;if(c.st.t>0.3&&c.st.t-dt<=0.3)notify('خطر! تيار '+fmtA(I)+' يمر في جسم الإنسان ولم يفصل أي جهاز. هذا ما يمنعه RCD 30mA.',1)}else c.st.t=0},
 info:c=>'التيار عبر الجسم: '+fmtA(c.st.I)+(c.st.I>0.03?'\nخطر صعق قاتل':c.st.I>0.001?'\nإحساس بالصعق':''),
 draw(c){const d=c.st.I>0.005;return box(70,100,'transparent',6,'stroke-dasharray="4 3"')+`<g stroke="${d?'#e0596a':'#454c5c'}" stroke-width="4" fill="none" stroke-linecap="round"><circle cx="35" cy="22" r="9" fill="${d?'#e0596a':'#454c5c'}"/><path d="M35 32v30M35 40l-16 -16M35 40l16 12M35 62l-12 24M35 62l12 24"/></g>`+`<path d="M10 92h50M18 97h34M26 102h18" stroke="#2fa84f" stroke-width="2"/>`+(d?`<path d="M14 18 l6 4 -4 2 6 4" stroke="#f2a900" stroke-width="2" fill="none"/>`:'')}});

const CATS=[['src','مصادر'],['prot','حماية'],['ctl','تحكم'],['drive','محركات ودرايف'],['load','أحمال'],['meas','قياس'],['misc','توصيل وأعطال']];
DEF.mot3.cat='drive';DEF.mot1.cat='drive';

/* ================= PRESETS ================= */
function builder(){const C=[],W=[];let id=1;const B={C,W,
 a(type,x,y,p,lb){const c=makeComp(type,p);c.id='c'+id++;c.x=x;c.y=y;const pre=PREFIX[type]||'X';if(!lb){let n=1;while(C.some(o=>o.lb===pre+n))n++;lb=pre+n}c.lb=lb;C.push(c);return c.id},
 w(a,ta,b,tb,col){W.push({id:'w'+(W.length+1),a:a+':'+ta,b:b+':'+tb,col})},
 st(id,o){Object.assign(C.find(c=>c.id===id).st,o)}};return B}
const P3=(B,src,ts,dst,td,cols=['br','bk','gy'])=>ts.forEach((t,i)=>B.w(src,t,dst,td[i],cols[i]));
const DELTA=(B,M)=>{B.w(M,'U1',M,'W2','cu');B.w(M,'V1',M,'U2','cu');B.w(M,'W1',M,'V2','cu')};
const PRESETS=[
{k:'lamp1',t:'إنارة بمفتاح مفرد',tags:['منزلي','أساسيات'],lvl:1,build:1,
 goal:'أبسط دائرة إنارة: قاطع ← مفتاح على الفاز ← لمبة ← نيوترال.',
 steps:['اضغط على المفتاح لتشغيل اللمبة.','وصّل COM الملتيميتر بالنيوترال وVΩ بطرف اللمبة واقرأ الجهد.','افصل القاطع ثم قِس المقاومة بين طرفي اللمبة (≈529Ω للمبة 100W).','انقل المفتاح إلى سلك النيوترال ولاحظ أن اللمبة المطفأة تبقى مكهربة.'],
 hint:'اضغط على المفتاح لتشغيل اللمبة. الملتيميتر جاهز: وصّل مجساته لتقيس الجهد.',
 b(B){const G=B.a('grid1',0,0),Q=B.a('mcb1',30,170,{In:'10',curve:'B'}),S=B.a('sw1',15,330),L=B.a('lamp',190,330),M=B.a('mm',330,140);
  B.w(G,'L',Q,'1','br');B.w(Q,'2',S,'L','br');B.w(S,'L1',L,'L','br');B.w(G,'N',L,'N','bu')}},
{k:'twoway',t:'إنارة درج من مكانين',tags:['منزلي'],lvl:1,build:1,
 goal:'التحكم بلمبة من مكانين بمفتاحي Two-way وسلكي ربط.',
 steps:['اضغط على أي مفتاح وسيتغير حال اللمبة.','تتبّع المسار: الفاز يدخل COM الأول ويخرج من COM الثاني إلى اللمبة.','اعكس سلكي الربط بين L1 وL2 ولاحظ أن الدائرة ما زالت تعمل.'],
 hint:'اضغط على أي من المفتاحين: كل مفتاح يعكس حالة اللمبة.',
 b(B){const G=B.a('grid1',0,0),Q=B.a('mcb1',30,170,{In:'10',curve:'B'}),A=B.a('sw2',0,330),Bb=B.a('sw2',220,330),L=B.a('lamp',360,180);
  B.w(G,'L',Q,'1','br');B.w(Q,'2',A,'C','br');B.w(A,'L1',Bb,'L1','gy');B.w(A,'L2',Bb,'L2','bk');B.w(Bb,'C',L,'L','br');B.w(G,'N',L,'N','bu')}},
{k:'rcd',t:'حماية الأشخاص بقاطع RCD',tags:['سلامة','منزلي'],lvl:1,build:1,
 goal:'كيف يكتشف RCD تيار التسريب عبر جسم إنسان ويفصل خلال أجزاء من الثانية.',
 steps:['اضغط مطولاً على الزر الأخضر «لمس»: يلمس الشخص الموصل الحي فيفصل RCD.','أعد تشغيل RCD ثم اضغط زر الاختبار T عليه.','احذف RCD ووصّل القاطع مباشرة ثم كرر اللمس: MCB لا يفصل والتيار في الجسم خطير.'],
 hint:'اضغط مطولاً على الزر الأخضر (يمثّل لمس الشخص للسلك الحي) وراقب RCD.',
 b(B){const G=B.a('grid1',0,0),R=B.a('rcd',0,170),Q=B.a('mcb1',130,170,{In:'16',curve:'C'}),L=B.a('lamp',60,350),P=B.a('pbno',230,340),T=B.a('touch',225,470);
  B.w(G,'L',R,'Li','br');B.w(G,'N',R,'Ni','bu');B.w(R,'Lo',Q,'1','br');B.w(Q,'2',L,'L','br');B.w(R,'No',L,'N','bu');B.w(Q,'2',P,'3','br');B.w(P,'4',T,'P','br')}},
{k:'ohm',t:'قانون أوم بالقياس (DC)',tags:['أساسيات','قياس'],lvl:1,build:1,
 goal:'بطارية 12V ومقاومتان على التوالي مع أميتر وملتيميتر لإثبات V = I × R.',
 steps:['اقرأ التيار من الأميتر: 12V ÷ (10+20)Ω = 0.4A.','الملتيميتر يقيس جهد R1: 0.4 × 10 = 4V.','غيّر R2 إلى 1Ω ولاحظ ارتفاع القدرة على R1 حتى تحترق.','حوّل الملتيميتر إلى A دون تغيير المجسات: ماذا يحدث؟'],
 hint:'اقرأ الأميتر والملتيميتر، ثم غيّر قيم المقاومات من خصائصها.',
 b(B){const Bt=B.a('bat',0,260),A=B.a('amm',-20,40),R1=B.a('res',170,40,{R:'10'}),R2=B.a('res',170,190,{R:'20'}),M=B.a('mm',330,-10);
  B.w(Bt,'+',A,'+','rd');B.w(A,'-',R1,'a','rd');B.w(R1,'b',R2,'b','rd');B.w(R2,'a',Bt,'-','bk');B.w(M,'VO',R1,'a','rd');B.w(M,'COM',R1,'b','bk')}},
{k:'dol',t:'تشغيل مباشر DOL لمحرك 3 فاز',tags:['تحكم','محركات'],lvl:2,build:1,
 goal:'أشهر دائرة تحكم صناعية: قاطع، كونتاكتور بتلامس ذاتي، أوفرلود، زر تشغيل وإيقاف ولمبتا تشغيل وعطل.',
 steps:['اضغط زر التشغيل الأخضر: يسحب الكونتاكتور ويبقى بفضل تلامس 13-14.','راقب الكلامب: تيار البدء ≈ 69A ثم ينخفض إلى ≈ 10.6A.','اضغط الأحمر للإيقاف.','اضبط الأوفرلود على 6.3A وشغّل: سيفصل بعد ثوانٍ وتضيء اللمبة الحمراء.','احذف سلكاً من الفازات أثناء التشغيل: لاحظ الهمهمة وفصل الأوفرلود.'],
 hint:'اضغط زر التشغيل الأخضر (I) وراقب الكلامب وسرعة المحرك. الأحمر (O) للإيقاف.',
 b(B){const G=B.a('grid3',0,0),Q=B.a('mcb3',20,170,{In:'20',curve:'C'},'Q1'),K=B.a('cont',-25,350,{},'K1'),F=B.a('ols',20,550,{Ir:'11'},'F1'),CL=B.a('clamp',-190,650,{},'P1'),M=B.a('mot3',-20,760,{},'M1'),F2=B.a('mcb1',330,170,{In:'6',curve:'C'},'Q2'),S0=B.a('pbnc',300,500,{},'S0'),S1=B.a('pbno',400,500,{},'S1'),H1=B.a('pilot',510,500,{col:'أخضر'},'H1'),H2=B.a('pilot',590,500,{col:'أحمر'},'H2'),NB=B.a('bar',330,700,{lab:'N'},'X1');
  P3(B,G,['L1','L2','L3'],Q,['1','3','5']);P3(B,Q,['2','4','6'],K,['1','3','5']);P3(B,K,['2','4','6'],F,['1','3','5']);
  B.w(F,'2',CL,'a','br');B.w(CL,'b',M,'U1','br');B.w(F,'4',M,'V1','bk');B.w(F,'6',M,'W1','gy');DELTA(B,M);B.w(G,'PE',M,'PE','pe');
  B.w(Q,'2',F2,'1','rd');B.w(F2,'2',F,'95','rd');B.w(F,'95',F,'97','rd');B.w(F,'96',S0,'1','rd');B.w(S0,'2',S1,'3','rd');B.w(S1,'4',K,'A1','rd');B.w(K,'13',S1,'3','rd');B.w(K,'14',S1,'4','rd');B.w(K,'A1',H1,'X1','rd');B.w(F,'98',H2,'X1','rd');
  B.w(G,'N',NB,'t1','bu');B.w(NB,'t2',K,'A2','bu');B.w(NB,'t3',H1,'X2','bu');B.w(NB,'t4',H2,'X2','bu')}},
{k:'stardelta',t:'تشغيل نجمة-دلتا Y-Δ',tags:['تحكم','محركات'],lvl:3,
 goal:'تقليل تيار البدء إلى الثلث: 3 كونتاكتورات (KM، نجمة KS، دلتا KD) ومؤقت KT مع تداخل كهربائي.',
 steps:['اضغط التشغيل: يعمل KM وKS (نجمة) ويبدأ المؤقت.','لاحظ تيار البدء ≈ 23A بدلاً من 69A.','بعد 5 ثوانٍ يفصل KS ثم يعمل KD (دلتا).','الأوفرلود مضبوط على 6.3A = 0.58 × In لأنه يقيس تيار الملف.','احذف سلك تداخل 21-22 وتخيّل ما يحدث لو عمل KS وKD معاً.'],
 hint:'اضغط التشغيل الأخضر وراقب انتقال المحرك من النجمة إلى الدلتا بعد 5 ثوانٍ.',
 b(B){const G=B.a('grid3',0,0),Q=B.a('mcb3',20,170,{In:'20',curve:'C'},'Q1'),KM=B.a('cont',0,340,{},'KM'),F=B.a('ols',20,530,{Ir:'6.3'},'F1'),M=B.a('mot3',20,720,{},'M1'),KD=B.a('cont',260,520,{},'KD'),KS=B.a('cont',260,780,{},'KS'),CL=B.a('clamp',-170,130,{},'P1'),
   F2=B.a('mcb1',560,170,{In:'6',curve:'C'},'Q2'),S0=B.a('pbnc',520,330,{},'S0'),S1=B.a('pbno',620,330,{},'S1'),KT=B.a('timer',520,480,{t:'5'},'KT'),H1=B.a('pilot',720,330,{col:'أخضر'},'H1'),NB=B.a('bar',560,700,{lab:'N'},'X1');
  B.w(G,'L1',CL,'a','br');B.w(CL,'b',Q,'1','br');B.w(G,'L2',Q,'3','bk');B.w(G,'L3',Q,'5','gy');P3(B,Q,['2','4','6'],KM,['1','3','5']);P3(B,KM,['2','4','6'],F,['1','3','5']);
  P3(B,F,['2','4','6'],M,['U1','V1','W1']);P3(B,KM,['2','4','6'],KD,['1','3','5']);
  B.w(KD,'2',M,'W2','br');B.w(KD,'4',M,'U2','bk');B.w(KD,'6',M,'V2','gy');B.w(M,'U2',KS,'1','bk');B.w(M,'V2',KS,'3','gy');B.w(M,'W2',KS,'5','br');B.w(KS,'2',KS,'4','cu');B.w(KS,'4',KS,'6','cu');B.w(G,'PE',M,'PE','pe');
  B.w(Q,'2',F2,'1','rd');B.w(F2,'2',F,'95','rd');B.w(F,'96',S0,'1','rd');B.w(S0,'2',S1,'3','rd');B.w(S1,'4',KM,'A1','rd');B.w(KM,'13',S1,'3','rd');B.w(KM,'14',S1,'4','rd');
  B.w(S1,'4',KT,'A1','rd');B.w(KT,'A1',KT,'15','rd');B.w(KT,'16',KD,'21','rd');B.w(KD,'22',KS,'A1','rd');B.w(KT,'18',KS,'21','rd');B.w(KS,'22',KD,'A1','rd');B.w(S1,'4',H1,'X1','rd');
  B.w(G,'N',NB,'t1','bu');B.w(NB,'t2',KM,'A2','bu');B.w(NB,'t3',KT,'A2','bu');B.w(NB,'t4',KD,'A2','bu');B.w(NB,'t5',KS,'A2','bu');B.w(NB,'t6',H1,'X2','bu')}},
{k:'revers',t:'عكس اتجاه دوران المحرك',tags:['تحكم','محركات'],lvl:2,build:1,
 goal:'كونتاكتوران للأمام والخلف يبدّلان L1 وL3، مع تداخل كهربائي يمنع عملهما معاً.',
 steps:['اضغط «أمام» (الزر الأوسط): يدور المحرك مع عقارب الساعة.','اضغط «خلف» أثناء الدوران: لا يحدث شيء بسبب التداخل.','اضغط الإيقاف، انتظر التوقف ثم اضغط «خلف».','لاحظ: خرج KR يبدّل الفاز الأول مع الثالث.'],
 hint:'الزر الأخضر الأول = أمام، الثاني = خلف، الأحمر = إيقاف.',
 b(B){const G=B.a('grid3',0,0),Q=B.a('mcb3',20,170,{In:'20',curve:'C'},'Q1'),KF=B.a('cont',-80,340,{},'KF'),KR=B.a('cont',180,340,{},'KR'),F=B.a('ols',20,560,{Ir:'11'},'F1'),M=B.a('mot3',0,740,{},'M1'),F2=B.a('mcb1',460,170,{In:'6',curve:'C'},'Q2'),S0=B.a('pbnc',430,330,{},'S0'),SF=B.a('pbno',530,330,{},'S1'),SR=B.a('pbno',630,330,{},'S2'),NB=B.a('bar',460,560,{lab:'N'},'X1');
  P3(B,G,['L1','L2','L3'],Q,['1','3','5']);P3(B,Q,['2','4','6'],KF,['1','3','5']);P3(B,Q,['2','4','6'],KR,['1','3','5']);
  P3(B,KF,['2','4','6'],F,['1','3','5']);B.w(KR,'2',F,'5','br');B.w(KR,'4',F,'3','bk');B.w(KR,'6',F,'1','gy');
  P3(B,F,['2','4','6'],M,['U1','V1','W1']);DELTA(B,M);B.w(G,'PE',M,'PE','pe');
  B.w(Q,'2',F2,'1','rd');B.w(F2,'2',F,'95','rd');B.w(F,'96',S0,'1','rd');B.w(S0,'2',SF,'3','rd');B.w(S0,'2',SR,'3','rd');
  B.w(SF,'4',KR,'21','rd');B.w(KR,'22',KF,'A1','rd');B.w(KF,'13',SF,'3','rd');B.w(KF,'14',SF,'4','rd');
  B.w(SR,'4',KF,'21','rd');B.w(KF,'22',KR,'A1','rd');B.w(KR,'13',SR,'3','rd');B.w(KR,'14',SR,'4','rd');
  B.w(G,'N',NB,'t1','bu');B.w(NB,'t2',KF,'A2','bu');B.w(NB,'t3',KR,'A2','bu')}},
{k:'ctrl24',t:'تحكم 24V بمحول تحكم',tags:['تحكم','سلامة'],lvl:3,
 goal:'نفس دائرة DOL لكن دائرة التحكم تعمل على 24V من محول عزل 400/24V محمي بفيوز، مع كونتاكتور ملفه 24V.',
 steps:['اضغط التشغيل وراقب الكونتاكتور ذا الملف 24V.','قِس الجهد بين S1 وS2 للمحول (≈24V).','غيّر جهد ملف الكونتاكتور إلى 230V: لن يسحب أبداً.','لماذا تستخدم المصانع 24V؟ أمان للمشغّل وعزل عن الشبكة.'],
 hint:'اضغط التشغيل الأخضر: الملف يعمل على 24V من محول التحكم.',
 b(B){const G=B.a('grid3',0,0),Q=B.a('mcb3',20,170,{In:'20',curve:'C'},'Q1'),K=B.a('cont',-25,350,{Uc:'24'},'K1'),F=B.a('ols',20,550,{Ir:'11'},'F1'),M=B.a('mot3',-20,720,{},'M1'),T=B.a('tr',330,170,{r:'400/24'},'T1'),FU=B.a('fuse',350,350,{In:'2'},'F2'),S0=B.a('pbnc',300,500,{},'S0'),S1=B.a('pbno',400,500,{},'S1'),H1=B.a('pilot',510,500,{col:'أخضر',U:'24'},'H1'),NB=B.a('bar',330,700,{lab:'0V'},'X1');
  P3(B,G,['L1','L2','L3'],Q,['1','3','5']);P3(B,Q,['2','4','6'],K,['1','3','5']);P3(B,K,['2','4','6'],F,['1','3','5']);P3(B,F,['2','4','6'],M,['U1','V1','W1']);DELTA(B,M);B.w(G,'PE',M,'PE','pe');
  B.w(Q,'2',T,'P1','br');B.w(Q,'4',T,'P2','bk');B.w(T,'S1',FU,'1','rd');B.w(FU,'2',F,'95','rd');B.w(F,'96',S0,'1','rd');B.w(S0,'2',S1,'3','rd');B.w(S1,'4',K,'A1','rd');B.w(K,'13',S1,'3','rd');B.w(K,'14',S1,'4','rd');B.w(K,'A1',H1,'X1','rd');
  B.w(T,'S2',NB,'t1','gy');B.w(NB,'t2',K,'A2','gy');B.w(NB,'t3',H1,'X2','gy');B.w(NB,'t6',G,'PE','pe')}},
{k:'gen',t:'مولد احتياطي ومفتاح تحويل يدوي',tags:['مولدات','توزيع'],lvl:2,
 goal:'نقل الأحمال بين الشبكة والمولد بمفتاح I-0-II، مع كاشف تسلسل أطوار ومحرك لاكتشاف أخطاء ترتيب الفازات.',
 steps:['شغّل المولد وانتظر حتى يصل 400V.','حوّل المفتاح إلى II: الأحمال على المولد.','من خصائص المولد اجعل التسلسل «معكوس»: يكشفه الكاشف وينعكس دوران المحرك.','اربط المولد مباشرة على خط الشبكة لترى نتيجة الربط غير المتزامن.'],
 hint:'شغّل المولد ثم حوّل مفتاح التحويل إلى وضع II بالضغط عليه.',
 b(B){const G=B.a('grid3',0,0),GN=B.a('gen',270,0,{},'G2'),C=B.a('cos',60,220,{},'Q1'),Q=B.a('mcb3',90,440,{In:'32',curve:'C'},'Q2'),L1=B.a('lamp',-60,620),L2=B.a('lamp',40,620),L3=B.a('lamp',140,620),NB=B.a('bar',-40,790,{lab:'N'}),SQ=B.a('seq',260,440),M=B.a('mot3',300,600,{P:'4'});
  ['1','2','3'].forEach((k,i)=>{const col=['br','bk','gy'][i];B.w(G,'L'+k,C,'I'+k,col);B.w(GN,'L'+k,C,'II'+k,col)});B.w(G,'N',C,'IN','bu');B.w(GN,'N',C,'IIN','bu');B.w(G,'PE',GN,'PE','pe');
  P3(B,C,['O1','O2','O3'],Q,['1','3','5']);B.w(Q,'2',L1,'L','br');B.w(Q,'4',L2,'L','bk');B.w(Q,'6',L3,'L','gy');
  B.w(C,'ON',NB,'t1','bu');B.w(NB,'t2',L1,'N','bu');B.w(NB,'t3',L2,'N','bu');B.w(NB,'t4',L3,'N','bu');
  P3(B,Q,['2','4','6'],SQ,['L1','L2','L3']);P3(B,Q,['2','4','6'],M,['U1','V1','W1']);DELTA(B,M);B.w(G,'PE',M,'PE','pe')}},
{k:'ats',t:'تحويل تلقائي ATS للمولد',tags:['مولدات','تحكم'],lvl:3,
 goal:'عند انقطاع الشبكة يكتشف ريليه مراقبة الجهد العطل، يشغّل المولد تلقائياً وينقل الأحمال بكونتاكتورين بينهما تداخل، ثم يعيدها عند عودة الكهرباء.',
 steps:['اضغط «انقطاع» على مصدر الشبكة.','راقب: K1 يسقط، المولد يبدأ تلقائياً، K2 يسحب والأحمال تعود.','اضغط «عودة»: بعد ثانيتين يتوقف المولد ثم يسحب K1.','لاحظ التداخل 21-22 الذي يمنع عمل K1 وK2 معاً.'],
 hint:'اضغط زر «انقطاع» على مصدر الشبكة وراقب التحويل التلقائي إلى المولد.',
 b(B){const G=B.a('grid3',0,0),GN=B.a('gen',420,0,{mode:'تلقائي'},'G2'),V=B.a('vmr',0,180,{},'K3'),KG=B.a('cont',190,200,{},'K1'),KN=B.a('cont',420,200,{},'K2'),F1=B.a('mcb1',-80,180,{In:'6'},'Q1'),F2=B.a('mcb1',640,180,{In:'6'},'Q2'),
   L1=B.a('lamp',180,480),L2=B.a('lamp',280,480),L3=B.a('lamp',380,480),NB=B.a('bar',480,640,{lab:'N'}),SQ=B.a('seq',560,440);
  P3(B,G,['L1','L2','L3'],V,['L1','L2','L3']);B.w(G,'N',V,'N','bu');
  P3(B,G,['L1','L2','L3'],KG,['1','3','5']);P3(B,GN,['L1','L2','L3'],KN,['1','3','5']);P3(B,KG,['2','4','6'],KN,['2','4','6']);
  B.w(KG,'2',L1,'L','br');B.w(KG,'4',L2,'L','bk');B.w(KG,'6',L3,'L','gy');P3(B,KN,['2','4','6'],SQ,['L1','L2','L3']);
  B.w(G,'N',NB,'t1','bu');B.w(GN,'N',NB,'t2','bu');B.w(NB,'t3',L1,'N','bu');B.w(NB,'t4',L2,'N','bu');B.w(NB,'t5',L3,'N','bu');B.w(G,'PE',GN,'PE','pe');
  B.w(G,'L1',F1,'1','rd');B.w(F1,'2',V,'11','rd');B.w(V,'14',KN,'21','rd');B.w(KN,'22',KG,'A1','rd');B.w(KG,'A2',NB,'t6','bu');
  B.w(GN,'L1',F2,'1','rd');B.w(F2,'2',KG,'21','rd');B.w(KG,'22',KN,'A1','rd');B.w(KN,'A2',GN,'N','bu');
  B.w(V,'21',GN,'S1','rd');B.w(V,'22',GN,'S2','rd')}},
{k:'pf',t:'تحسين معامل القدرة بالمكثفات',tags:['طاقة','قياس'],lvl:2,
 goal:'محرك 11kW يسحب قدرة غير فعالة كبيرة. شغّل بنك المكثفات وشاهد ارتفاع cosφ وانخفاض التيار على محلل القدرة.',
 steps:['اقرأ محلل القدرة والمحرك يعمل: cosφ ≈ 0.85.','شغّل القاطع Q2 للمكثفات: يرتفع cosφ ويقل التيار.','جرّب 20kVAR: يصبح الحمل سعوياً (تعويض زائد).','احسب المطلوب من «الحاسبات» وقارن.'],
 hint:'المحرك يعمل. شغّل القاطع Q2 (المكثفات) وراقب cosφ والتيار على محلل القدرة.',
 b(B){const G=B.a('grid3',0,0),PA=B.a('pa',20,170,{},'P1'),Q=B.a('mcb3',20,340,{In:'32',curve:'D'},'Q1'),M=B.a('mot3',0,520,{P:'11'},'M1'),Q2=B.a('mcb3',240,340,{In:'25',curve:'C'},'Q2'),C=B.a('cap',235,520,{kvar:'5'},'C1');
  P3(B,G,['L1','L2','L3'],PA,['I1','I2','I3']);B.w(G,'N',PA,'N','bu');P3(B,PA,['O1','O2','O3'],Q,['1','3','5']);P3(B,PA,['O1','O2','O3'],Q2,['1','3','5']);
  P3(B,Q,['2','4','6'],M,['U1','V1','W1']);DELTA(B,M);P3(B,Q2,['2','4','6'],C,['L1','L2','L3']);B.w(G,'PE',M,'PE','pe');
  B.st(Q2,{on:false})}},
{k:'soft',t:'تشغيل ناعم بسوفت ستارتر',tags:['محركات','درايف'],lvl:2,
 goal:'سوفت ستارتر يحد تيار البدء ويرفع الجهد تدريجياً ثم يغلق التجاوز.',
 steps:['اضغط تشغيل على السوفت ستارتر وراقب الكلامب: التيار لا يتجاوز الحد.','قارن مع DOL (69A).','اجعل حد التيار 20A: هل يقلع المحرك؟'],
 hint:'اضغط «تشغيل» على السوفت ستارتر وراقب تيار البدء في الكلامب.',
 b(B){const G=B.a('grid3',0,0),Q=B.a('mcb3',20,170,{In:'20',curve:'C'},'Q1'),SS=B.a('soft',15,340,{},'U1'),CL=B.a('clamp',-160,520,{},'P1'),M=B.a('mot3',0,600,{},'M1');
  P3(B,G,['L1','L2','L3'],Q,['1','3','5']);P3(B,Q,['2','4','6'],SS,['L1','L2','L3']);B.w(SS,'T1',CL,'a','br');B.w(CL,'b',M,'U1','br');B.w(SS,'T2',M,'V1','bk');B.w(SS,'T3',M,'W1','gy');DELTA(B,M);B.w(G,'PE',M,'PE','pe')}},
{k:'vfd',t:'التحكم بالسرعة بعاكس VFD',tags:['محركات','درايف'],lvl:2,
 goal:'العاكس يغيّر التردد فتتغير سرعة المحرك، مع تيار بدء منخفض وعكس دوران إلكتروني.',
 steps:['اضغط تشغيل على الـ VFD: يرتفع التردد تدريجياً إلى 50Hz.','غيّر التردد المطلوب إلى 25Hz من الخصائص: تنخفض السرعة للنصف.','أوقف ثم اعكس الاتجاه وشغّل من جديد.'],
 hint:'اضغط «تشغيل» على العاكس، ثم غيّر التردد من خصائصه وراقب السرعة.',
 b(B){const G=B.a('grid3',0,0),Q=B.a('mcb3',20,170,{In:'20',curve:'C'},'Q1'),U=B.a('vfd',10,340,{},'U1'),M=B.a('mot3',0,600,{},'M1');
  P3(B,G,['L1','L2','L3'],Q,['1','3','5']);P3(B,Q,['2','4','6'],U,['L1','L2','L3']);P3(B,U,['U','V','W'],M,['U1','V1','W1']);DELTA(B,M);B.w(G,'PE',M,'PE','pe')}},
{k:'pump',t:'مضخة خزان بعوامة (يدوي-0-تلقائي)',tags:['تحكم','مضخات'],lvl:2,build:1,
 goal:'مضخة تملأ خزاناً تلقائياً بعوامة، مع مفتاح اختيار يدوي-0-تلقائي ولمبة تشغيل.',
 steps:['اضغط «تفريغ سريع» على الخزان: تطلب العوامة التشغيل فتعمل المضخة.','تتوقف المضخة عند امتلاء الخزان 90%.','حوّل المفتاح إلى H: تعمل المضخة مباشرة بغض النظر عن العوامة.'],
 hint:'المفتاح على A (تلقائي). اضغط على الخزان ثم «تفريغ سريع» وراقب تشغيل المضخة.',
 b(B){const G=B.a('grid1',0,0),Q=B.a('mcb1',20,170,{In:'16',curve:'C'},'Q1'),Q2=B.a('mcb1',300,170,{In:'6',curve:'C'},'Q2'),K=B.a('cont',0,340,{},'K1'),M=B.a('mot1',-20,560,{},'M1'),SA=B.a('sel',300,330,{},'S1'),T=B.a('tank',440,300,{},'B1'),H=B.a('pilot',300,520,{col:'أخضر'},'H1'),NB=B.a('bar',300,660,{lab:'N'},'X1');
  B.w(G,'L',Q,'1','br');B.w(Q,'2',K,'1','br');B.w(K,'2',M,'L','br');B.w(G,'N',M,'N','bu');B.w(G,'PE',M,'PE','pe');
  B.w(G,'L',Q2,'1','rd');B.w(Q2,'2',SA,'C','rd');B.w(SA,'1',K,'A1','rd');B.w(SA,'2',T,'C','rd');B.w(T,'NO',K,'A1','rd');B.w(K,'A1',H,'X1','rd');
  B.w(G,'N',NB,'t1','bu');B.w(NB,'t2',K,'A2','bu');B.w(NB,'t3',H,'X2','bu')}},
{k:'insul',t:'اختبار العزل ومقاومة الأرض',tags:['اختبار','سلامة'],lvl:2,
 goal:'اختبارات ما قبل التشغيل: عزل ملفات المحرك بالميجر 500V، ومقاومة قطب التأريض بجهاز الأرض.',
 steps:['اضغط مطولاً على TEST في الميجر: محرك سليم = مئات الميغا أوم.','غيّر «حالة العزل» للمحرك إلى رطوبة ثم تالف وكرر.','اضغط TEST في جهاز الأرض لقراءة مقاومة القطب، وغيّرها من خصائص القطب.'],
 hint:'اضغط مطولاً على زر TEST في الميجر ثم في جهاز قياس الأرض.',
 b(B){const M=B.a('mot3',0,150,{},'M1'),MG=B.a('meg',260,100,{},'P1'),ROD=B.a('rod',560,120,{},'X1'),ET=B.a('etest',470,290,{},'P2');
  B.w(MG,'L',M,'U1','rd');B.w(MG,'E',M,'PE','pe');B.w(ET,'E',ROD,'T','pe')}}
];
function buildPreset(k){const P=PRESETS.find(p=>p.k===k);const B=builder();P.b(B);return{comps:B.C,wires:B.W,P}}

/* ===== Build-it-yourself: compare nets ===== */
const NOBUILD=new Set(['mm','volt','meg','etest']);
function stripForBuild(k){const r=buildPreset(k);let C=r.comps.filter(c=>!NOBUILD.has(c.type)),W=r.wires.filter(w=>C.some(c=>w.a.startsWith(c.id+':'))&&C.some(c=>w.b.startsWith(c.id+':')));
 for(const cl of C.filter(c=>c.type==='clamp')){const ea=W.filter(w=>w.a===cl.id+':a'||w.b===cl.id+':a'),eb=W.filter(w=>w.a===cl.id+':b'||w.b===cl.id+':b');const oa=ea.map(w=>w.a===cl.id+':a'?w.b:w.a),ob=eb.map(w=>w.a===cl.id+':b'?w.b:w.a);W=W.filter(w=>!ea.includes(w)&&!eb.includes(w));if(oa[0]&&ob[0])W.push({id:'wx'+cl.id,a:oa[0],b:ob[0],col:'br'});C=C.filter(c=>c!==cl)}
 return{comps:C,ref:W,P:r.P}}
function netsOf(C,W){const u=UF();for(const c of C){const D=DEF[c.type];for(const t of D.terms)u.f(c.id+':'+t[0]);if(D.shorts)for(const g of D.shorts)for(let j=1;j<g.length;j++)u.u(c.id+':'+g[0],c.id+':'+g[j])}for(const w of W)if(u.has(w.a)&&u.has(w.b))u.u(w.a,w.b);return u}
function checkBuild(C,ref,W){const R=netsOf(C,ref),U=netsOf(C,W);const name=k=>{const[i,t]=k.split(':');const c=C.find(x=>x.id===i);if(!c)return k;const tt=DEF[c.type].terms.find(q=>q[0]===t);return (c.lb||DEF[c.type].n)+' «'+(tt&&tt[3]!==undefined&&tt[3]!==''?tt[3]:t)+'»'};
 const miss=[],bad=[];for(const w of ref)if(U.f(w.a)!==U.f(w.b))miss.push(name(w.a)+' ↔ '+name(w.b));for(const w of W)if(C.some(c=>w.a.startsWith(c.id+':'))&&R.f(w.a)!==R.f(w.b))bad.push(name(w.a)+' ↔ '+name(w.b));return{miss,bad,ok:!miss.length&&!bad.length}}

/* ===== Fault challenges ===== */
const CHALLENGES=[
{id:'fx-lamp',base:'lamp1',lvl:1,t:'الإنارة لا تعمل',story:'بلاغ من الزبون: «اللمبة لا تضيء». القاطع ON والمفتاح في وضع التشغيل. استخدم الملتيميتر أو فاحص الجهد لتحديد العطل.',
 setup:{S1:{on:true}},
 opts:[['feed','السلك من القاطع إلى المفتاح مقطوع'],['swl','السلك من المفتاح إلى اللمبة مقطوع'],['sw','تلامس المفتاح تالف'],['lamp','فتيل اللمبة مقطوع'],['n','سلك النيوترال مقطوع'],['mcb','القاطع تالف من الداخل']],
 v:[{a:'feed',w:['Q1:2','S1:L']},{a:'swl',w:['S1:L1','E1:L']},{a:'sw',c:'S1',o:['L-L1']},{a:'lamp',c:'E1',o:['L-N']},{a:'n',w:['G1:N','E1:N']},{a:'mcb',c:'Q1',o:['1-2']}],
 ex:{feed:'لا يوجد جهد على طرف دخول المفتاح رغم وجوده على خرج القاطع.',swl:'الجهد موجود على خرج المفتاح ولا يصل لطرف اللمبة.',sw:'الجهد موجود على دخول المفتاح ولا يخرج منه وهو مغلق.',lamp:'الجهد 230V موجود بين طرفي اللمبة ولا تضيء، والمقاومة OL بعد الفصل.',n:'يوجد 230V بين طرف اللمبة L والأرضي، لكن صفر بين L وN عند اللمبة لأن النيوترال مفتوح.',mcb:'الجهد موجود على دخول القاطع ولا يخرج منه رغم أنه ON.'}},
{id:'fx-rcd',base:'rcd',lvl:2,t:'قاطع التسريب يفصل',story:'بلاغ: «قاطع RCD يفصل كلما رفعته». استخدم الميجر بعد عزل الدائرة (افصل RCD) لتحديد السبب.',
 extra:[['meg',360,170]],setup:{},
 opts:[['leakL','تسريب من الفاز إلى الأرضي داخل الحمل (عزل تالف)'],['leakN','تلامس النيوترال مع الأرضي داخل الحمل'],['rcd','قاطع RCD نفسه تالف'],['mcb','القاطع MCB صغير على الحمل']],
 v:[{a:'leakL',c:'E1',o:['leak:L:1500']},{a:'leakN',c:'E1',o:['leak:N:0.05']},{a:'rcd',c:'F1',o:['trip']}],
 ex:{leakL:'الميجر بين طرف L للحمل والأرضي يعطي قيمة منخفضة جداً (كيلو أوم).',leakN:'الميجر بين النيوترال والأرضي يعطي صفراً تقريباً: تلامس N-PE يسبب عدم توازن التيار.',rcd:'عزل الحمل سليم (فوق 999MΩ) ومع ذلك يفصل RCD: الجهاز نفسه تالف.'}},
{id:'fx-dol',base:'dol',lvl:2,t:'محرك المضخة لا يعمل بشكل طبيعي',story:'بلاغ من المشغّل: «أضغط زر التشغيل والمحرك لا يعمل أو لا يكمل». شغّل وراقب ثم قِس الجهود في دائرة التحكم والقدرة.',
 opts:[['f2','قاطع دائرة التحكم Q2 تالف من الداخل'],['ol','تلامس الأوفرلود 95-96 مفتوح'],['s0','زر الإيقاف S0 لا يوصل'],['s1','زر التشغيل S1 لا يوصل'],['coil','ملف الكونتاكتور K1 مقطوع'],['na2','سلك النيوترال لملف K1 مقطوع'],['hold','التلامس الذاتي 13-14 لا يعمل'],['pole','تلامس رئيسي في K1 محترق (فقد فاز)'],['wind','ملف في المحرك مقطوع']],
 v:[{a:'f2',c:'Q2',o:['1-2']},{a:'ol',c:'F1',o:['95-96']},{a:'s0',c:'S0',o:['1-2']},{a:'s1',c:'S1',o:['3-4']},{a:'coil',c:'K1',o:['A1-A2']},{a:'na2',w:['X1:t2','K1:A2']},{a:'hold',c:'K1',o:['13-14']},{a:'pole',c:'K1',o:['3-4']},{a:'wind',c:'M1',o:['V1-V2']}],
 ex:{f2:'يوجد جهد على دخول Q2 ولا يخرج منه وهو ON.',ol:'الجهد موجود على 95 ومفقود على 96 والأوفرلود ليس في وضع TRIP.',s0:'جهد على طرف 1 للزر الأحمر ولا يوجد على 2 دون ضغط.',s1:'الجهد على طرف 3 للزر الأخضر ولا يصل إلى 4 عند الضغط.',coil:'يصل 230V بين A1 وA2 عند الضغط ولا يسحب الكونتاكتور.',na2:'عند الضغط يوجد 230V بين A1 والأرضي، لكن صفر بين A1 وA2.',hold:'الكونتاكتور يعمل أثناء الضغط فقط ويسقط عند رفع الإصبع.',pole:'المحرك يهمهم: يوجد جهد على 3 ولا يخرج على 4 والكونتاكتور مسحوب.',wind:'المحرك يهمهم مع أن الجهود الثلاثة سليمة على أطرافه: ملف V مفتوح (قسها بالأوم بعد الفصل).'}},
{id:'fx-sd',base:'stardelta',lvl:3,t:'نجمة-دلتا لا تكمل التسلسل',story:'بلاغ: «محرك المروحة بنجمة-دلتا لا يعمل بشكل طبيعي». شغّل وراقب تسلسل KM وKS وKD والمؤقت والتيار.',
 opts:[['t18','تلامس المؤقت 15-18 لا يغلق'],['ks22','تلامس التداخل 21-22 في KS مفتوح'],['kdcoil','ملف KD مقطوع'],['kscoil','ملف KS مقطوع'],['kt','ملف المؤقت KT مقطوع']],
 v:[{a:'t18',c:'KT',o:['15-18']},{a:'ks22',c:'KS',o:['21-22']},{a:'kdcoil',c:'KD',o:['A1-A2']},{a:'kscoil',c:'KS',o:['A1-A2']},{a:'kt',c:'KT',o:['A1-A2']}],
 ex:{t18:'بعد انتهاء الزمن يسقط KS ولا يصل جهد إلى 18.',ks22:'الجهد يصل إلى 21 في KS بعد سقوطه ولا يخرج من 22.',kdcoil:'يصل 230V إلى A1-A2 في KD ولا يسحب.',kscoil:'المحرك لا يبدأ في النجمة، ثم يقفز للدلتا بتيار عالٍ بعد الزمن.',kt:'المؤقت لا يعد أبداً فيبقى المحرك على النجمة.'}},
{id:'fx-pump',base:'pump',lvl:2,t:'المضخة لا تعمل تلقائياً',story:'بلاغ: «الخزان فرغ والمضخة لم تعمل في الوضع التلقائي، لكنها تعمل في اليدوي». فرّغ الخزان وتتبع دائرة التحكم.',
 opts:[['float','تلامس العوامة C-NO لا يغلق'],['selA','تلامس الوضع A في مفتاح الاختيار تالف'],['wire','السلك من العوامة إلى الكونتاكتور مقطوع'],['coil','ملف الكونتاكتور مقطوع']],
 v:[{a:'float',c:'B1',o:['C-NO']},{a:'selA',c:'S1',o:['C-2']},{a:'wire',w:['B1:NO','K1:A1']}],
 ex:{float:'الجهد موجود على C في العوامة ولا يخرج على NO رغم أنها تطلب التشغيل.',selA:'في الوضع A لا يوجد جهد على الطرف 2 للمفتاح.',wire:'الجهد موجود على NO في العوامة ولا يصل إلى A1.',coil:'الملف لا يعمل حتى في اليدوي.'}}
];
function buildChallenge(ch,vi){const r=buildPreset(ch.base);const v=ch.v[vi];const byLb=lb=>r.comps.find(c=>c.lb===lb);
 if(ch.extra){let n=1;for(const[t,x,y]of ch.extra){const c=makeComp(t);c.id='cx'+n++;c.x=x;c.y=y;c.lb=PREFIX[t]+(9);r.comps.push(c)}}
 for(const lb in (ch.setup||{})){const c=byLb(lb);if(c)Object.assign(c.st,ch.setup[lb])}
 if(v.c){const c=byLb(v.c);c.fault=v.o.slice()}
 if(v.w){const[a,b]=v.w.map(s=>{const[lb,t]=s.split(':');const c=byLb(lb);return c.id+':'+t});const w=r.wires.find(w=>(w.a===a&&w.b===b)||(w.a===b&&w.b===a));if(w)w.broken=true}
 return{comps:r.comps,wires:r.wires,P:r.P,ans:v.a}}
if(typeof module!=='undefined')module.exports={};
