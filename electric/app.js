{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st=$('#st');
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const dkey=(d=new Date())=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const fmtD=t=>{try{return new Date(t).toLocaleString('ar',{dateStyle:'medium',timeStyle:'short'})}catch(e){return''}};
const timeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms))]);
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- state ---------- */
const DEF_S={name:'',xp:0,view:'home',done:{les:{},lab:{},build:{},fault:{},quiz:{}},h:[],cfg:{topics:[],n:20,lvl:0,timer:false,auto:true,wrongOnly:false},wrong:{},streak:{d:'',n:0},daily:'',circuits:[],wire:'curve',nums:false,flow:true,lab:null,joined:Date.now()};
let S=clone(DEF_S);
try{const o=JSON.parse(localStorage.getItem('ew3')||'{}');Object.assign(S,o);S.done=Object.assign(clone(DEF_S.done),S.done||{});S.cfg=Object.assign({},DEF_S.cfg,S.cfg||{});if(!Array.isArray(S.h))S.h=[];if(!Array.isArray(S.circuits))S.circuits=[];if(!S.streak)S.streak={d:'',n:0}}catch(e){}
const save=()=>{try{localStorage.setItem('ew3',JSON.stringify(S))}catch(e){}};

/* ---------- config ---------- */
const TABS=[['path','المسار'],['lab','المختبر'],['faults','الأعطال والتحديات'],['test','الاختبار'],['lessons','الدروس'],['calc','الحاسبات'],['field','خبرات ميدانية'],['mine','نتائجي']];
const DEF_CFG={title:'ورشة الكهربائي',subtitle:'تعلّم الكهرباء بيدك: نظري وعملي',heroTitle:'تعلّم الكهرباء كما تُمارَس في الموقع',heroText:'مسار خطوة بخطوة، مختبر توصيل بمحاكاة حقيقية، أعطال تشخّصها بنفسك، وأكثر من 220 سؤالاً في كل مواضيع الكهرباء.',announce:'',accent:'#5b74f0',accent2:'#ffd88a',tabs:{},test:{n:20,pass:60,timer:false,ai:true},qs:[],hideQ:[],lessons:[],tips:[],css:'',log:[]};
let CFG=clone(DEF_CFG);
const okColor=c=>/^#[0-9a-fA-F]{6}$/.test(c||'');
function applyCfg(){CFG=Object.assign(clone(DEF_CFG),CFG);CFG.test=Object.assign({},DEF_CFG.test,CFG.test||{});
 ['qs','hideQ','lessons','tips','log'].forEach(k=>{if(!Array.isArray(CFG[k]))CFG[k]=[]});if(!CFG.tabs||typeof CFG.tabs!=='object')CFG.tabs={};
 $('#h1').textContent=CFG.title;$('#sub').textContent=CFG.subtitle;document.title=CFG.title;
 const r=document.documentElement.style;if(okColor(CFG.accent))r.setProperty('--blue',CFG.accent);if(okColor(CFG.accent2))r.setProperty('--yel',CFG.accent2);
 $('#cfgcss').textContent=String(CFG.css||'').replace(/<\/?style/gi,'');
 $$('nav button').forEach(b=>{const v=b.dataset.v;if(v==='admin')b.hidden=!OWNER;else if(v!=='home')b.hidden=CFG.tabs[v]===false})}
const allQ=()=>QB.concat(CFG.qs.filter(q=>q&&q.q&&q.a&&Array.isArray(q.w)).map(q=>Object.assign({},q,{custom:1}))).filter(q=>!CFG.hideQ.includes(q.id));
const paras=t=>String(t||'').split(/\n\s*\n/).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
const allLessons=()=>LESSONS.concat(CFG.lessons.filter(l=>l&&l.t).map(l=>({id:l.id,t:l.t,top:l.top||'basics',custom:1,b:paras(l.b)})));
const allTips=()=>FIELD.concat(CFG.tips.filter(t=>t&&t.t&&Array.isArray(t.items)).map(t=>[t.t,t.items,1]));
const topicName=t=>(TOPICS.find(x=>x[0]===t)||[t,t])[1];

/* ---------- online ---------- */
let db=null,user=null,uid=null,OWNER=false,ONLINE=false,ME=null,SAMPLE=null,MODE='none',AKEY='';
const ENDPOINT=String(window.EW_ENDPOINT||'').startsWith('https://')?window.EW_ENDPOINT:'';
async function gget(a,p={}){const q=Object.entries(p).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');const r=await timeout(fetch(ENDPOINT+'?action='+a+(q?'&'+q:'')),15000);return r.json()}
async function gpost(o,ka){try{const r=await timeout(fetch(ENDPOINT,{method:'POST',body:JSON.stringify(o),keepalive:!!ka}),20000);try{return await r.json()}catch(e){return{ok:r.ok}}}catch(e){return{ok:false}}}
function getUid(){let u='';try{u=localStorage.getItem('ew3_uid')||''}catch(e){}if(!u){const m=document.cookie.match(/(?:^|; )ew3_uid=([^;]+)/);if(m)u=m[1]}if(!u)u='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);try{localStorage.setItem('ew3_uid',u)}catch(e){}document.cookie='ew3_uid='+u+';max-age=31536000;path=/;SameSite=Lax';return u}
async function connect(){const C=window.claude;
 if(C&&C.use){MODE='claude';
  timeout(C.use('sample'),20000).then(x=>{SAMPLE=x||null;if(S.view==='test'&&!R)render()}).catch(()=>{});
  [user,db]=await Promise.all([timeout(C.use('user'),15000).catch(()=>null),timeout(C.use('db'),15000).catch(()=>null)]);
  if(user){try{OWNER=!!(await user.isOwner())}catch(e){}try{uid=await user.id()}catch(e){}}
  if(db){try{const c=await timeout(db.doc('config/app').get(),10000);if(c.exists)CFG=clone(c.data())}catch(e){}}
  applyCfg();
  if(db&&uid){try{const s=await timeout(db.doc('players/'+uid).get(),10000);ONLINE=true;if(s.exists){ME=clone(s.data());if(ME.name)S.name=ME.name;if((+ME.xp||0)>S.xp)S.xp=+ME.xp;save()}}catch(e){ONLINE=false}}
  return}
 if(!ENDPOINT)return;MODE='gas';uid=getUid();try{AKEY=localStorage.getItem('ew3_ak')||''}catch(e){}
 try{const j=await gget('config');if(j&&j.ok){ONLINE=true;if(j.cfg&&typeof j.cfg==='object'&&Object.keys(j.cfg).length)CFG=j.cfg}}catch(e){}
 if(AKEY){try{const j=await gget('check',{key:AKEY});OWNER=!!(j&&j.ok);if(!OWNER){AKEY='';localStorage.removeItem('ew3_ak')}}catch(e){OWNER=false}}
 applyCfg()}
const progData=()=>JSON.stringify({name:S.name,xp:S.xp,done:S.done,h:S.h.slice(0,60),wrong:S.wrong,streak:S.streak,daily:S.daily,joined:S.joined,cfg:S.cfg});
let syncT=null,syncing=false;
function syncMe(now){if(!ONLINE)return;clearTimeout(syncT);syncT=setTimeout(async()=>{if(syncing)return syncMe();syncing=true;const qa=S.h.filter(a=>a.type==='quiz');ME=Object.assign({joined:S.joined},ME||{},{name:S.name,xp:S.xp,level:LEVELS[levelOf(S.xp)][1],count:qa.length,sum:qa.reduce((s,a)=>s+(+a.pct||0),0),best:qa.reduce((m,a)=>Math.max(m,+a.pct||0),0),faults:Object.keys(S.done.fault).length,builds:Object.keys(S.done.build).length,last:Date.now()});
 try{if(MODE==='claude')await db.doc('players/'+uid).set(ME);else if(MODE==='gas')await gpost(Object.assign({type:'sync',uid,data:progData()},ME),now)}catch(e){}syncing=false},now?0:1500)}
async function saveAttempt(a){a.id=a.id||('a'+Date.now()+(Math.random()*1e4|0));a.at=Date.now();S.h.unshift(a);S.h=S.h.slice(0,300);save();syncMe();if(!ONLINE)return;try{if(MODE==='claude')await db.doc(`attempts/${uid}/items/${a.id}`).set(a);else await gpost({type:'attempt',uid,name:S.name,a})}catch(e){}}
addEventListener('pagehide',()=>{if(MODE==='gas'&&S.name)syncMe(true)});
/* ---------- XP / levels ---------- */
function levelOf(xp){let i=0;LEVELS.forEach((l,k)=>{if(xp>=l[0])i=k});return i}
function streak(){const t=dkey();if(S.streak.d===t)return;const y=new Date();y.setDate(y.getDate()-1);S.streak.n=S.streak.d===dkey(y)?S.streak.n+1:1;S.streak.d=t}
function addXP(n,why){const b=levelOf(S.xp);S.xp+=n;streak();save();header();if(n>0)gtoast(`+${n} XP${why?' · '+why:''}`);const a=levelOf(S.xp);if(a>b)setTimeout(()=>gtoast('مبروك! وصلت إلى مستوى «'+LEVELS[a][1]+'»',1),600);syncMe()}
function gtoast(m,big){let g=$('#gt');if(!g){g=document.createElement('div');g.id='gt';g.style.cssText='position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none';document.body.appendChild(g)}const d=document.createElement('div');d.textContent=m;d.style.cssText=`background:${big?'var(--yel)':'var(--ink)'};color:${big?'#3b2d00':'#fff'};padding:10px 18px;border-radius:99px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.2);font-size:15px`;g.appendChild(d);setTimeout(()=>d.remove(),2600)}

/* ---------- header / routing ---------- */
function header(){$('#who').innerHTML=(S.name?`مرحباً، <b>${esc(S.name)}</b> <button data-a="rename">تغيير الاسم</button>`:'')+(MODE==='gas'&&!OWNER?' <button data-a="login">دخول المسؤول</button>':'');
 const i=levelOf(S.xp),lo=LEVELS[i][0],hi=(LEVELS[i+1]||[lo+1000])[0];$('#lv').innerHTML=`<b>${LEVELS[i][1]}</b>`;$('#xp').textContent=`${S.xp} XP`;$('#pb').style.width=Math.min(100,(S.xp-lo)/(hi-lo)*100)+'%';
 $$('nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===S.view))}
const VIEWS=['home','path','lab','faults','test','lessons','calc','field','mine','admin'];
let R=null;
function go(v){if(!VIEWS.includes(v))v='home';if(v==='admin'&&!OWNER)v='home';if(v!=='home'&&v!=='admin'&&CFG.tabs[v]===false)v='home';
 if(R&&v!=='test'){stopQT();R=null}
 S.view=v;save();if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v);
 if(!S.name)return regView();header();document.body.classList.toggle('lab',v==='lab');
 if(v==='lab'){labEnter();return}render();window.scrollTo({top:0})}
function render(){({home,path,faults,test:testPanel,lessons,calc,field,mine,admin})[S.view]?.()}
addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(v&&v!==S.view)go(v)});
$('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)go(b.dataset.v)});
$('#who').addEventListener('click',e=>{if(e.target.closest('[data-a=rename]'))regView(true);if(e.target.closest('[data-a=login]'))loginView()});

/* ---------- register ---------- */
function regView(re){document.body.classList.remove('lab');header();
 st.innerHTML=`<div class="hero" style="grid-template-columns:minmax(0,1fr)"><div><h2>أهلاً بك في ${esc(CFG.title)}</h2><p>${re?'اكتب اسمك الجديد.':'اكتب اسمك لنحفظ تقدمك ونتائجك ونقاط خبرتك.'}</p>
 <form id="rf" class="row" style="max-width:460px"><input class="inp" id="rn" maxlength="40" placeholder="اسمك" value="${esc(S.name)}" style="flex:1;background:#fff;color:var(--ink)" autocomplete="name"><button class="b1" type="submit">${re?'حفظ':'ابدأ التعلّم'}</button></form></div></div>`;
 $('#rf').onsubmit=e=>{e.preventDefault();const n=$('#rn').value.trim();if(!n)return;S.name=n;save();syncMe();go(re?S.view:'home')};$('#rn').focus()}

/* ---------- icons ---------- */
const IC={path:'<path d="M4 18c4 0 4-12 8-12s4 12 8 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="4" cy="18" r="2.2" fill="currentColor"/><circle cx="20" cy="18" r="2.2" fill="currentColor"/>',
 lab:'<rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7 9v6M12 9v6M17 9v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
 fault:'<circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
 build:'<path d="M4 20 14 10M14 10l3-6 3 3-6 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
 test:'<path d="M5 12l4 4 10-10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
 book:'<path d="M4 5h7v15H4zM13 5h7v15h-7z" fill="none" stroke="currentColor" stroke-width="2.2"/>',
 calc:'<rect x="5" y="3" width="14" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 8h8M8 13h2M12 13h2M8 17h2M12 17h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
 tool:'<path d="M14 4a5 5 0 0 0-5 6L3 16l3 3 6-6a5 5 0 0 0 6-5l-3 2-3-3z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>'};
const ic=k=>`<span class="ic"><svg viewBox="0 0 24 24">${IC[k]}</svg></span>`;
const HERO_ILL=`<svg class="ill" viewBox="0 0 320 240" aria-hidden="true"><rect x="20" y="20" width="200" height="200" rx="18" fill="rgba(255,255,255,.16)" stroke="rgba(255,255,255,.5)" stroke-width="2"/><rect x="36" y="44" width="168" height="10" rx="3" fill="rgba(255,255,255,.55)"/>${[0,1,2,3,4].map(i=>`<rect x="${44+i*32}" y="62" width="24" height="56" rx="4" fill="#fff"/><rect x="${50+i*32}" y="${i===2?72:88}" width="12" height="18" rx="2" fill="#2a2f3a"/><rect x="${48+i*32}" y="108" width="16" height="4" fill="${i===3?'#e0596a':'#2f9e6a'}"/>`).join('')}<rect x="36" y="134" width="168" height="10" rx="3" fill="rgba(255,255,255,.55)"/>${[0,1,2].map(i=>`<rect x="${48+i*54}" y="154" width="44" height="50" rx="6" fill="#e3e6ec"/><rect x="${58+i*54}" y="166" width="24" height="${i===1?24:16}" rx="3" fill="#2a2f3a"/>`).join('')}<path d="M220 80 C260 80 250 150 280 150" fill="none" stroke="#ffd88a" stroke-width="5" stroke-linecap="round"/><path d="M220 120 C250 120 240 190 280 190" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><circle cx="290" cy="110" r="26" fill="#ffd88a" opacity=".35"/><path d="M290 84c-14 0-22 10-22 22 0 9 6 14 9 19h26c3-5 9-10 9-19 0-12-8-22-22-22z" fill="#fff8d6"/><rect x="280" y="126" width="20" height="10" rx="2" fill="#e3e6ec"/><path d="M296 30 284 48h8l-3 14 13-19h-8z" fill="#ffd88a"/></svg>`;

/* ---------- path helpers ---------- */
const PR=k=>PRESETS.find(p=>p.k===k),CH=id=>CHALLENGES.find(c=>c.id===id),LS=id=>allLessons().find(l=>l.id===id);
function stepDone(s){const[t,k]=s;return!!(t==='les'?S.done.les[k]:t==='lab'?S.done.lab[k]:t==='build'?S.done.build[k]:t==='fault'?S.done.fault[k]:S.done.quiz[k])}
function stepLabel(s){const[t,k]=s;return t==='les'?['درس',(LS(k)||{}).t||k]:t==='lab'?['تجربة في المختبر',(PR(k)||{}).t||k]:t==='build'?['ابنِ الدائرة بنفسك',(PR(k)||{}).t||k]:t==='fault'?['اكتشف العطل',(CH(k)||{}).t||k]:['اختبار قصير',topicName(k)]}
function runStep(s){const[t,k]=s;if(t==='les'){S.openLes=k;go('lessons')}else if(t==='lab')openPreset(k);else if(t==='build')openBuild(k);else if(t==='fault')openFault(k);else startQuiz({topics:[k],n:10,lvl:0,tag:k})}
function nextStep(){for(const u of PATH)for(const s of u.s)if(!stepDone(s))return{u,s};return null}

/* ---------- home ---------- */
function home(){const n=nextStep(),i=levelOf(S.xp);const tot=PATH.reduce((a,u)=>a+u.s.length,0),dn=PATH.reduce((a,u)=>a+u.s.filter(stepDone).length,0);
 const Q=allQ();const dq=Q[(Math.floor(Date.now()/864e5))%Q.length];const done=S.daily===dkey();
 st.innerHTML=`<section class="hero"><div><h2>${esc(CFG.heroTitle)}</h2><p>${esc(CFG.heroText)}</p><div class="cta"><button class="b1" data-a="cont">${dn?'تابع التعلّم':'ابدأ من هنا'}</button><button class="b2" data-go="lab">افتح المختبر</button></div>
 <div class="chipsw"><span>المستوى <b>${LEVELS[i][1]}</b></span><span><b>${S.xp}</b> XP</span><span>سلسلة الأيام <b>${S.streak.d===dkey()?S.streak.n:0}</b></span><span>المسار <b>${Math.round(dn/tot*100)}%</b></span></div></div>${HERO_ILL}</section>
 ${CFG.announce?`<div class="ann">${esc(CFG.announce)}</div>`:''}
 ${n?`<h2 class="sec">خطوتك التالية</h2><button class="act main" style="width:100%;min-height:auto;flex-direction:row;align-items:center;gap:12px" data-a="cont">${ic('path')}<div style="flex:1"><span>${esc(n.u.t)} · ${esc(stepLabel(n.s)[0])}</span><b style="display:block">${esc(stepLabel(n.s)[1])}</b></div><b style="font-size:22px">←</b></button>`:''}
 <h2 class="sec">ماذا تريد أن تتعلم اليوم؟</h2>
 <div class="acts">
  <button class="act" data-go="path">${ic('path')}<b>المسار التعليمي</b><span>${PATH.length} وحدات من الأساسيات إلى المولدات</span></button>
  <button class="act" data-go="lab">${ic('lab')}<b>مختبر التوصيل</b><span>${Object.keys(DEF).length} جهازاً بمحاكاة حية</span></button>
  <button class="act" data-go="faults">${ic('fault')}<b>اكتشف العطل</b><span>${CHALLENGES.length} تحديات بأعطال مخفية</span></button>
  <button class="act" data-a="builds">${ic('build')}<b>ابنِ الدائرة</b><span>وصّل بنفسك ويصحح لك التطبيق</span></button>
  <button class="act" data-go="test">${ic('test')}<b>الاختبار</b><span>${Q.length} سؤالاً في ${TOPICS.length} موضوعاً</span></button>
  <button class="act" data-go="lessons">${ic('book')}<b>الدروس</b><span>${allLessons().length} درساً مركّزاً</span></button>
  <button class="act" data-go="calc">${ic('calc')}<b>الحاسبات</b><span>تيار، كابلات، محركات، مولدات</span></button>
  <button class="act" data-go="field">${ic('tool')}<b>خبرات ميدانية</b><span>ممارسات المواقع والصيانة</span></button>
 </div>
 <h2 class="sec">سؤال اليوم <span class="tag y">+10 XP</span></h2>
 <div class="q" id="dq">${dqHTML(dq,done)}</div>
 <h2 class="sec">إنجازاتك</h2>
 <div class="stats"><div class="kpi"><b>${S.h.filter(a=>a.type==='quiz').length}</b><span>اختبار</span></div><div class="kpi"><b>${Object.keys(S.done.fault).length}/${CHALLENGES.length}</b><span>عطل مكتشف</span></div><div class="kpi"><b>${Object.keys(S.done.build).length}</b><span>دائرة بنيتها</span></div><div class="kpi"><b>${Object.keys(S.done.les).length}/${allLessons().length}</b><span>درس مكتمل</span></div></div>`;
 home.dq=dq}
function dqHTML(q,done){const o=home.dqo=home.dqo&&home.dqo.q===q.q?home.dqo:{q:q.q,o:shuf([q.a,...q.w])};return`<div class="qh"><span class="tag">${esc(topicName(q.t))}</span>${done?'<span class="tag g">تمت الإجابة اليوم</span>':''}</div><div class="qs">${esc(q.q)}</div><div class="opts">${o.o.map((x,i)=>`<button class="opt" data-dq="${i}" ${done?'disabled':''}>${esc(x)}</button>`).join('')}</div>`}

/* ---------- path ---------- */
function path(){st.innerHTML=`<div class="panel" style="margin-bottom:14px"><h2>المسار التعليمي</h2><p class="lead" style="margin:0">اتبع الوحدات بالترتيب: درس ← تجربة ← بناء ← عطل ← اختبار. كل خطوة تمنحك نقاط خبرة وترفع مستواك.</p></div>`+
 PATH.map((u,ui)=>{const d=u.s.filter(stepDone).length;return`<div class="unit ${d===u.s.length?'done':''}"><div class="uh"><div class="num">${d===u.s.length?'✓':ui+1}</div><div style="flex:1"><h3>${esc(u.t)}</h3><div class="ud">${esc(u.d)}</div></div><span class="tag">${d}/${u.s.length}</span></div><div class="ubar"><i style="width:${d/u.s.length*100}%"></i></div>
 <div class="steps">${u.s.map((s,si)=>{const[a,b]=stepLabel(s);return`<button class="stp ${stepDone(s)?'d':''}" data-step="${ui}:${si}"><span class="k">${stepDone(s)?'✓':''}</span><span><small>${esc(a)}</small><b>${esc(b)}</b></span></button>`}).join('')}</div></div>`}).join('')}

/* ---------- faults & builds & circuits ---------- */
function faults(){st.innerHTML=`<div class="panel" style="margin-bottom:14px"><h2>الأعطال والتحديات</h2><p class="lead" style="margin:0">ثلاثة أنواع من التدريب العملي: شخّص عطلاً مخفياً بالقياس، ابنِ دائرة من الصفر ويصححها التطبيق، أو افتح دائرة جاهزة وجرّبها.</p></div>
 <h2 class="sec" id="fx">اكتشف العطل <span class="note">عطل عشوائي في كل مرة</span></h2><div class="cards">${CHALLENGES.map(c=>`<div class="card"><div><span class="tag y">${'★'.repeat(c.lvl)}</span>${S.done.fault[c.id]?'<span class="tag g">حُلّ</span>':''}<span class="tag">${c.v.length} أعطال محتملة</span></div><h3 style="margin-top:8px">${esc(c.t)}</h3><p>${esc(c.story)}</p><button class="btn p" data-fault="${c.id}">ابدأ التشخيص</button></div>`).join('')}</div>
 <h2 class="sec" id="bx">ابنِ الدائرة بنفسك</h2><div class="cards">${PRESETS.filter(p=>p.build).map(p=>`<div class="card"><div><span class="tag y">${'★'.repeat(p.lvl)}</span>${S.done.build[p.k]?'<span class="tag g">أنجزت</span>':''}</div><h3 style="margin-top:8px">${esc(p.t)}</h3><p>${esc(p.goal)}</p><button class="btn p" data-build="${p.k}">ابدأ البناء</button></div>`).join('')}</div>
 <h2 class="sec">الدوائر الجاهزة</h2><div class="cards">${PRESETS.map(p=>`<div class="card"><div>${p.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}${SCH[p.k]?'<span class="tag y">مع مخطط</span>':''}${S.done.lab[p.k]?'<span class="tag g">جرّبتها</span>':''}</div><h3 style="margin-top:8px">${esc(p.t)}</h3><p>${esc(p.goal)}</p><b style="font-size:14px">جرّب:</b><ol>${p.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><button class="btn p" data-pre="${p.k}">افتح في المختبر</button></div>`).join('')}</div>`}

/* ---------- lessons ---------- */
function lessons(){const L=allLessons();const open=S.openLes;S.openLes=null;
 st.innerHTML=`<div class="panel" style="margin-bottom:6px"><h2>الدروس</h2><p class="lead" style="margin:0">أكثر المفاهيم استخداماً في العمل اليومي. أنهِ الدرس لتحصل على 10 XP، ثم جرّبه في المختبر واختبر نفسك.</p></div>`+
 L.map(l=>`<details class="les" id="l-${esc(l.id)}" ${open===l.id?'open':''}><summary>${esc(l.t)}${S.done.les[l.id]?'<span class="ok">✓ مكتمل</span>':''}</summary><div class="lb">${l.b}<div class="row" style="margin-top:10px">${S.done.les[l.id]?'':`<button class="btn ok" data-les="${esc(l.id)}">أنهيت الدرس +10</button>`}${l.pre?`<button class="btn p" data-pre="${l.pre}">جرّبها في المختبر</button>`:''}<button class="btn" data-qt="${esc(l.top)}">اختبر نفسك (10 أسئلة)</button></div></div></details>`).join('');
 if(open)setTimeout(()=>{const e=document.getElementById('l-'+open);if(e)e.scrollIntoView({block:'start'})},50)}

/* ---------- calc / field ---------- */
function calc(){st.innerHTML=`<div class="panel" style="margin-bottom:14px"><h2>حاسبات المهندس</h2><p class="lead" style="margin:0">نتائج تقريبية للتعلم والتحقق السريع. التصميم النهائي حسب الكود المعتمد وكتالوج الصانع.</p></div><div class="cards">${CALC.map((C,i)=>`<div class="card calc" data-ci="${i}"><h3>${C.t}</h3>${C.note?`<p class="note">${C.note}</p>`:''}<div class="frm">${C.f.map(([k,l,d])=>`<label>${l}${Array.isArray(d)?`<select data-k="${k}">${d.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input data-k="${k}" type="number" inputmode="decimal" step="any" value="${d}">`}</label>`).join('')}</div><div class="diff out" style="background:var(--blue2);white-space:pre-line;line-height:1.8"></div></div>`).join('')}</div>`;
 $$('[data-ci]').forEach(c=>{runCalc(c);c.addEventListener('input',()=>runCalc(c))})}
function runCalc(card){const C=CALC[card.dataset.ci];const v={};card.querySelectorAll('[data-k]').forEach(e=>{const x=e.value;v[e.dataset.k]=e.tagName==='SELECT'?(isNaN(+x)?x:+x):(x===''?0:+x)});try{card.querySelector('.out').innerHTML=C.run(v)}catch(e){card.querySelector('.out').textContent='تحقق من المدخلات'}}
function field(){st.innerHTML=`<div class="panel" style="margin-bottom:14px"><h2>خبرات ميدانية</h2><p class="lead" style="margin:0">خلاصة ممارسات العمل المتعارف عليها في المواقع واللوحات والصيانة، من المعايير الشائعة (IEC 60364، NFPA 70E) وتجارب الفنيين والمهندسين.</p></div><div class="cards">${allTips().map(([t,l])=>`<div class="card"><h3>${esc(t)}</h3><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`}

/* ---------- test ---------- */
const LVN=['الكل','سهل','متوسط','صعب'];
function testPanel(){if(R)return drawQ();const c=S.cfg,Q=allQ();if(!c.n)c.n=CFG.test.n;
 const cnt=t=>Q.filter(q=>q.t===t).length;const sel=c.topics.length?c.topics:[];const pool=poolFor({topics:sel,lvl:c.lvl,wrongOnly:c.wrongOnly});
 st.innerHTML=`<div class="panel"><h2>الاختبار</h2><p class="lead">اختر المواضيع والعدد والمستوى. كل إجابة صحيحة = 2 XP.</p>
 <div class="fld"><span class="lbl">المواضيع <button class="lnk" data-a="tall" style="font-size:13px;margin-inline-start:6px">كل المواضيع</button></span><div class="chips">${TOPICS.map(([k,n])=>`<button class="chip" data-tp="${k}" aria-pressed="${!sel.length||sel.includes(k)}">${n} <small>${cnt(k)}</small></button>`).join('')}</div><div class="note">بدون تحديد = كل المواضيع.</div></div>
 <div class="fld"><span class="lbl">عدد الأسئلة</span><div class="cnt"><input type="range" id="cn" min="5" max="100" value="${Math.min(100,c.n)}"><output id="co">${Math.min(100,c.n)}</output></div><div class="row">${[10,20,30,50,100].map(n=>`<button class="chip" data-n="${n}" aria-pressed="${c.n==n}">${n}</button>`).join('')}</div></div>
 <div class="fld"><span class="lbl">المستوى</span><div class="chips">${LVN.map((n,i)=>`<button class="chip" data-lvl="${i}" aria-pressed="${c.lvl==i}">${n}</button>`).join('')}</div></div>
 <div class="fld"><label class="tog"><input type="checkbox" id="ctm" ${c.timer?'checked':''}> مؤقت 30 ثانية لكل سؤال</label><label class="tog"><input type="checkbox" id="cwr" ${c.wrongOnly?'checked':''}> أسئلتي الخاطئة فقط (${Object.keys(S.wrong).length})</label><label class="tog"><input type="checkbox" id="cau" ${c.auto?'checked':''}> الانتقال التلقائي بعد الإجابة الصحيحة</label></div>
 <button class="btn p" style="width:100%;min-height:54px;font-size:18px" data-a="qstart" ${pool.length?'':'disabled'}>ابدأ (${Math.min(pool.length,c.n)} سؤالاً متاحاً من ${pool.length})</button>
 ${SAMPLE&&(CFG.test.ai||OWNER)?`<div class="ai" style="margin-top:14px"><b>أسئلة جديدة بالذكاء الاصطناعي</b><p class="note" style="margin:4px 0 10px">يكتب Claude أسئلة جديدة لم ترها من قبل في المواضيع المختارة.</p><div class="row"><select class="inp" id="aiN" style="width:auto"><option>5</option><option selected>10</option><option>20</option></select><button class="btn y" data-a="aiq">ولّد واختبرني</button></div><div id="aist" class="note"></div></div>`:''}</div>`;
 const r=$('#cn');r.oninput=()=>{c.n=+r.value;$('#co').textContent=r.value;save()}}
function poolFor(o){let Q=allQ();if(o.topics&&o.topics.length)Q=Q.filter(q=>o.topics.includes(q.t));if(o.lvl)Q=Q.filter(q=>q.l===+o.lvl);if(o.wrongOnly)Q=Q.filter(q=>S.wrong[q.id]);return Q}
let QT=null;function stopQT(){clearInterval(QT);QT=null}
function startQuiz(o){const pool=o.qs||poolFor(o);if(!pool.length){gtoast('لا توجد أسئلة بهذه الإعدادات');return}
 const pick=o.qs?o.qs:shuf(pool).sort((a,b)=>(S.wrong[b.id]?1:0)-(S.wrong[a.id]?1:0)).slice(0,o.n||20);
 R={qs:shuf(pick).map(q=>({q,o:shuf([q.a,...q.w]),c:null})),i:0,ok:0,o,timer:o.timer??S.cfg.timer};if(S.view!=='test'){S.view='test';save();history.replaceState(null,'','#test');header();document.body.classList.remove('lab')}drawQ()}
function drawQ(){stopQT();const it=R.qs[R.i],q=it.q;const n=R.qs.length;
 st.innerHTML=`<div class="q"><div class="qh"><span>سؤال ${R.i+1} من ${n} · <span class="tag">${esc(topicName(q.t))}</span>${q.ai?'<span class="tag y">ذكي</span>':''}</span><span>${R.timer&&!it.c?`<span class="timer" id="qtm">30</span> ث · `:''}صحيح ${R.ok}</span></div><div class="qbar"><i style="width:${R.i/n*100}%"></i></div>
 <div class="qs">${esc(q.q)}</div><div class="opts">${it.o.map((x,i)=>`<button class="opt ${it.c!=null?(x===q.a?'ok':i===it.c?'no':''):''}" data-o="${i}" ${it.c!=null?'disabled':''}>${esc(x)}</button>`).join('')}</div>
 ${it.c!=null?fbHTML(it):''}<div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn ghost" data-a="qquit">إنهاء الاختبار</button>${it.c!=null?`<button class="btn p" data-a="qnext">${R.i+1<n?'التالي':'النتيجة'}</button>`:''}</div></div>`;
 if(R.timer&&it.c==null){let t=30;QT=setInterval(()=>{t--;const e=$('#qtm');if(e)e.textContent=t;if(t<=0){stopQT();answer(-1)}},1000)}}
function fbHTML(it){const ok=it.o[it.c]===it.q.a;return`<div class="fb ${ok?'ok':'no'}"><h3>${ok?'إجابة صحيحة':it.c<0?'انتهى الوقت':'ليست هذه'}</h3>${ok?'':`<p>الصحيح: <b>${esc(it.q.a)}</b></p>`}<p>${esc(it.q.e)}</p></div>`}
let AT=null;
function answer(i){const it=R.qs[R.i];if(it.c!=null)return;stopQT();it.c=i;const ok=i>=0&&it.o[i]===it.q.a;if(ok){R.ok++;delete S.wrong[it.q.id]}else if(it.q.id)S.wrong[it.q.id]=1;save();drawQ();if(ok&&S.cfg.auto){clearTimeout(AT);AT=setTimeout(()=>{if(R&&R.qs[R.i]===it)qnext()},1600)}}
function qnext(){clearTimeout(AT);if(!R)return;if(R.i+1<R.qs.length){R.i++;drawQ()}else finishQuiz()}
const starsOf=p=>p>=90?3:p>=70?2:p>=50?1:0;
function finishQuiz(){const n=R.qs.filter(x=>x.c!=null).length||1,pct=Math.round(R.ok/n*100),o=R.o;const wrong=R.qs.filter(x=>x.c!=null&&x.q.a!==x.o[x.c]);
 if(o.tag&&pct>=CFG.test.pass)S.done.quiz[o.tag]=1;const topics=[...new Set(R.qs.map(x=>x.q.t))];
 saveAttempt({type:'quiz',title:o.ai?'أسئلة ذكية':topics.length>3?'متنوع':topics.map(topicName).join('، '),correct:R.ok,total:n,pct,wrong:wrong.map(x=>x.q.q.slice(0,80)).slice(0,20)});
 addXP(R.ok*2+(pct===100?10:0),'الاختبار');const aiQs=o.ai?R.qs.map(x=>x.q):null;const s=starsOf(pct);
 st.innerHTML=`<div class="q res"><div class="stars">${'★'.repeat(s)}<span>${'★'.repeat(3-s)}</span></div><div class="score">${pct}%</div><p>${R.ok} من ${n} صحيحة · ${pct>=CFG.test.pass?'ناجح':'تحتاج مراجعة'}</p>
 ${wrong.length?`<h3 style="text-align:start;margin-top:14px">راجع أخطاءك</h3><ul class="wl">${wrong.map(x=>`<li><b>${esc(x.q.q)}</b><br><span style="color:var(--ok)">${esc(x.q.a)}</span><div class="note">${esc(x.q.e)}</div></li>`).join('')}</ul>`:'<p>ممتاز! لا أخطاء.</p>'}
 <div class="row" style="justify-content:center"><button class="btn p" data-a="qagain">اختبار جديد</button>${wrong.length?'<button class="btn" data-a="qwrong">أعد أخطائي</button>':''}<button class="btn" data-go="path">المسار</button>${OWNER&&aiQs?'<button class="btn y" data-a="aisave">أضف الأسئلة للبنك</button>':''}</div></div>`;
 finishQuiz.ai=aiQs;R=null;window.scrollTo({top:0})}
async function aiQuestions(){if(!SAMPLE)return;const n=+$('#aiN').value,topics=S.cfg.topics.length?S.cfg.topics:TOPICS.map(t=>t[0]);const lv=S.cfg.lvl?LVN[S.cfg.lvl]:'متنوع';const ex=allQ().filter(q=>topics.includes(q.t)).slice(0,25).map(q=>'- '+q.q).join('\n');
 $('#aist').textContent='Claude يكتب الأسئلة…';
 const prompt=`اكتب ${n} أسئلة اختيار من متعدد جديدة باللغة العربية لمهندسي وفنيي الكهرباء في المواضيع: ${topics.map(topicName).join('، ')}. المستوى: ${lv}. ركّز على مواقف عملية من المواقع واللوحات والقياس والتحكم، ومعلومات صحيحة تقنياً حسب IEC. لا تكرر هذه الأسئلة الموجودة:\n${ex}\nأعد JSON فقط: مصفوفة عناصر بالشكل {"t":"معرّف الموضوع من (${topics.join(', ')})","l":1-3,"q":"السؤال","a":"الإجابة الصحيحة","w":["خطأ1","خطأ2","خطأ3"],"e":"شرح قصير"}`;
 try{const v=await SAMPLE.json(prompt,{modelTier:'default'});const arr=(Array.isArray(v)?v:(v&&v.questions)||[]).filter(q=>q&&typeof q.q==='string'&&typeof q.a==='string'&&Array.isArray(q.w)&&q.w.length>=3).map((q,i)=>({id:'ai'+Date.now()+i,t:TOPICS.some(t=>t[0]===q.t)?q.t:topics[0],l:Math.min(3,Math.max(1,+q.l||2)),q:String(q.q),a:String(q.a),w:q.w.slice(0,3).map(String),e:String(q.e||''),ai:1}));
  if(!arr.length)throw 0;startQuiz({qs:arr,ai:1})}catch(e){const m=$('#aist');if(m)m.textContent=e&&e.code==='rate_limited'?'تم الوصول للحد المؤقت، حاول بعد قليل.':'تعذّر توليد الأسئلة الآن. حاول مرة أخرى.'}}

/* ---------- mine ---------- */
document.addEventListener('submit',async e=>{if(e.target.id!=='rsf')return;e.preventDefault();const c=$('#rsc').value.trim();if(!c)return;$('#rsm').textContent='جارٍ الاسترجاع…';try{const j=await gget('restore',{uid:c});if(!j.ok||!j.data)throw 0;const d=JSON.parse(j.data);Object.assign(S,d);S.done=Object.assign(clone(DEF_S.done),S.done||{});uid=c;localStorage.setItem('ew3_uid',c);document.cookie='ew3_uid='+c+';max-age=31536000;path=/;SameSite=Lax';save();header();mine();gtoast('تم استرجاع تقدمك')}catch(err){$('#rsm').textContent='لم يُعثر على هذا الرمز.'}});
function mine(){const H=S.h,qa=H.filter(a=>a.type==='quiz');const avg=qa.length?Math.round(qa.reduce((s,a)=>s+a.pct,0)/qa.length):0;
 st.innerHTML=`<div class="panel"><h2>نتائجي</h2><p class="lead">${esc(S.name)} · ${LEVELS[levelOf(S.xp)][1]}${ONLINE?' · نتائجك محفوظة في حسابك':''}</p>
 <div class="stats" style="margin-bottom:16px"><div class="kpi"><b>${S.xp}</b><span>نقاط خبرة</span></div><div class="kpi"><b>${qa.length}</b><span>اختبار · متوسط ${avg}%</span></div><div class="kpi"><b>${Object.keys(S.done.fault).length}</b><span>عطل مكتشف</span></div><div class="kpi"><b>${Object.keys(S.done.build).length}</b><span>دائرة بنيتها</span></div></div>
 ${H.length?`<table class="stack"><thead><tr><th>النوع</th><th>العنوان</th><th>النتيجة</th><th>التاريخ</th></tr></thead><tbody>${H.slice(0,80).map(a=>`<tr><td>${a.type==='quiz'?'اختبار':a.type==='fault'?'عطل':'بناء'}</td><td>${esc(a.title||'')}</td><td>${a.type==='quiz'?`<span class="sm-stars">${'★'.repeat(starsOf(a.pct))}</span> ${a.pct}%`:a.ok?'✓ نجح':'✗'}${a.meas!=null?` · ${a.meas} قياس`:''}</td><td>${fmtD(a.at)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">لا توجد نتائج بعد. ابدأ اختباراً أو تحدياً.</div>'}
 ${MODE==='gas'&&ONLINE?`<div class="ai" style="margin-top:14px"><b>رمز الاستعادة</b><p class="note" style="margin:4px 0 8px">احفظ هذا الرمز لاسترجاع تقدمك على جهاز آخر: <b dir="ltr" style="user-select:all">${esc(uid)}</b></p><form id="rsf" class="row"><input class="inp" id="rsc" dir="ltr" placeholder="الصق رمزاً من جهاز آخر" style="flex:1"><button class="btn" type="submit">استرجاع</button></form><p class="note" id="rsm"></p></div>`:''}
 <div class="row" style="margin-top:14px">${Object.keys(S.wrong).length?`<button class="btn" data-a="qwrong2">اختبرني في أخطائي (${Object.keys(S.wrong).length})</button>`:''}</div></div>`}

/* ================= ADMIN ================= */
let AD={tab:'users',players:[],open:null,items:{},prop:null,busy:false,qsrch:''};
async function admin(){if(!OWNER)return go('home');const t=AD.tab;
 const tabs=[['users','المستخدمون'],['ai','المساعد الذكي'],['settings','الإعدادات'],['qs','الأسئلة'],['content','الدروس والنصائح']];
 st.innerHTML=`<div class="panel"><div class="qh"><h2 style="margin:0">لوحة المسؤول</h2><span class="note">تظهر لك وحدك</span></div>${ONLINE?'':'<div class="warn">تعذّر الاتصال بقاعدة البيانات، لذلك لن تُحفظ التعديلات.</div>'}${MODE==='gas'?'<div class="row" style="justify-content:flex-end;margin-bottom:6px"><button class="btn ghost" data-a="logout">خروج المسؤول</button></div>':''}<div class="atabs">${tabs.map(([k,n])=>`<button data-at="${k}" aria-pressed="${t===k}">${n}</button>`).join('')}</div><div id="ap"></div></div>`;
 ({users:adUsers,ai:adAI,settings:adSettings,qs:adQs,content:adContent})[t]()}
async function adUsers(){const ap=$('#ap');ap.innerHTML='<div class="empty">جارٍ تحميل المستخدمين…</div>';if(!ONLINE&&MODE!=='claude'){ap.innerHTML='<div class="empty">غير متصل بقاعدة البيانات.</div>';return}
 try{if(MODE==='claude'){const q=await timeout(db.collection('players').get(),10000);AD.players=q.docs.map(d=>Object.assign({id:d.id},clone(d.data())))}else{const j=await gget('list',{key:AKEY});if(!j.ok)throw 0;AD.players=j.players||[]}AD.players.sort((a,b)=>(b.last||0)-(a.last||0))}catch(e){ap.innerHTML='<div class="warn">تعذّر التحميل.</div><button class="btn p" data-a="adreload">إعادة المحاولة</button>';return}drawUsers()}
function drawUsers(){const P=AD.players,ap=$('#ap');if(!ap||AD.tab!=='users')return;const att=P.reduce((s,p)=>s+(+p.count||0),0),sum=P.reduce((s,p)=>s+(+p.sum||0),0);const avg=p=>p.count?Math.round(p.sum/p.count):0;
 ap.innerHTML=`<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="btn" data-a="adreload">تحديث</button></div><div class="stats" style="margin-bottom:14px"><div class="kpi"><b>${P.length}</b><span>متعلم مسجّل</span></div><div class="kpi"><b>${att}</b><span>اختبار</span></div><div class="kpi"><b>${att?Math.round(sum/att):0}%</b><span>متوسط الكل</span></div><div class="kpi"><b>${P.filter(p=>p.last&&Date.now()-p.last<864e5).length}</b><span>نشط اليوم</span></div></div>
 ${P.length?`<table class="stack"><thead><tr><th>الاسم</th><th>المستوى</th><th>الاختبارات</th><th>الأعطال/البناء</th><th>آخر نشاط</th></tr></thead><tbody>${P.map(p=>`<tr><td><button class="lnk" data-u="${esc(p.id)}">${esc(p.name||'بدون اسم')}</button></td><td>${esc(p.level||'')} · ${+p.xp||0} XP</td><td>${+p.count||0} · ${avg(p)}%</td><td>${+p.faults||0} / ${+p.builds||0}</td><td>${p.last?fmtD(p.last):'—'}</td></tr>${AD.open===p.id?`<tr class="det"><td colspan="5">${AD.items[p.id]?(AD.items[p.id].length?AD.items[p.id].map(a=>`<div style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${a.type==='quiz'?(+a.correct)+'/'+(+a.total)+' ('+(+a.pct)+'%)':a.ok?'✓':'✗'}</b> · ${esc(a.type==='quiz'?'اختبار':a.type==='fault'?'عطل':'بناء')}: ${esc(a.title||'')} · <span class="note">${fmtD(a.at)}</span>${Array.isArray(a.wrong)&&a.wrong.length?`<div class="note">أخطاء: ${a.wrong.map(esc).join(' · ')}</div>`:''}</div>`).join(''):'<span class="note">لا توجد نتائج بعد.</span>'):'<span class="note">جارٍ التحميل…</span>'}</td></tr>`:''}`).join('')}</tbody></table>`:'<div class="empty">لم يسجّل أحد بعد. شارك رابط التطبيق.</div>'}`}
async function openUser(id){if(AD.open===id){AD.open=null;return drawUsers()}AD.open=id;drawUsers();try{if(MODE==='claude'){const q=await timeout(db.collection(`attempts/${id}/items`).get(),10000);AD.items[id]=q.docs.map(d=>clone(d.data()))}else{const j=await gget('attempts',{key:AKEY,uid:id});AD.items[id]=j.items||[]}AD.items[id].sort((a,b)=>b.at-a.at)}catch(e){AD.items[id]=[]}drawUsers()}
async function saveCfg(next,label){if(MODE==='none'||(MODE==='claude'&&!db)){gtoast('غير متصل: لا يمكن الحفظ');return false}const prev=clone(CFG);next.log=[{at:Date.now(),t:label||'تعديل'}].concat(next.log||[]).slice(0,30);
 try{if(MODE==='claude'){await db.doc('config/prev').set({cfg:JSON.stringify(Object.assign({},prev,{log:[]}))});await db.doc('config/app').set(next)}else{const j=await gpost({type:'config',key:AKEY,cfg:next});if(!j||!j.ok)throw 0}CFG=next;applyCfg();gtoast('تم الحفظ والتطبيق لكل المستخدمين');return true}catch(e){gtoast('تعذّر الحفظ: تأكد من الاتصال وكلمة المرور');return false}}
function adSettings(){const c=CFG,ap=$('#ap');ap.innerHTML=`<form id="sf"><div class="frm">
 <label>اسم التطبيق<input name="title" value="${esc(c.title)}"></label><label>الوصف تحت الاسم<input name="subtitle" value="${esc(c.subtitle)}"></label>
 <label class="full">عنوان الصفحة الرئيسية<input name="heroTitle" value="${esc(c.heroTitle)}"></label><label class="full">نص الصفحة الرئيسية<textarea name="heroText">${esc(c.heroText)}</textarea></label>
 <label class="full">إعلان يظهر للجميع في الرئيسية (اتركه فارغاً لإخفائه)<textarea name="announce">${esc(c.announce)}</textarea></label>
 <label>اللون الأساسي<input type="color" name="accent" value="${okColor(c.accent)?c.accent:'#5b74f0'}"></label><label>اللون الثانوي<input type="color" name="accent2" value="${okColor(c.accent2)?c.accent2:'#ffd88a'}"></label>
 <label>عدد أسئلة الاختبار الافتراضي<input type="number" name="n" min="5" max="100" value="${c.test.n}"></label><label>نسبة النجاح %<input type="number" name="pass" min="10" max="100" value="${c.test.pass}"></label></div>
 <label class="tog"><input type="checkbox" name="ai" ${c.test.ai?'checked':''}> السماح للمتعلمين بتوليد أسئلة بالذكاء الاصطناعي</label>
 <div class="fld"><span class="lbl">الأقسام الظاهرة</span><div class="chips">${TABS.map(([k,n])=>`<label class="chip tog" style="min-height:40px"><input type="checkbox" name="tab_${k}" ${c.tabs[k]===false?'':'checked'}> ${n}</label>`).join('')}</div></div>
 <div class="frm"><label class="full">CSS إضافي (متقدم)<textarea name="css" dir="ltr" style="font-family:ui-monospace,monospace">${esc(c.css)}</textarea></label></div>
 <div class="row"><button class="btn p" type="submit">حفظ وتطبيق</button><button class="btn" type="button" data-a="cfgundo">تراجع عن آخر تعديل</button><button class="btn ghost" type="button" data-a="cfgreset">استعادة الافتراضي</button></div></form>
 <h3 style="margin:18px 0 6px">نقل الإعدادات بين النسختين</h3><p class="note">انسخ كل الإعدادات والمحتوى المضاف (JSON) من نسخة والصقه في الأخرى، مثلاً من نسخة claude.ai بعد تعديلها بالمساعد الذكي إلى الرابط المستقل.</p><div class="row"><button class="btn" type="button" data-a="cfgexp">نسخ الإعدادات</button><button class="btn" type="button" data-a="cfgimp">استيراد الإعدادات الملصقة</button></div><textarea class="inp" id="cfgx" dir="ltr" placeholder="الصق JSON هنا للاستيراد" style="margin-top:8px;min-height:80px"></textarea>
 <h3 style="margin:18px 0 6px">سجل التعديلات</h3>${c.log.length?`<ul class="wl">${c.log.map(l=>`<li>${esc(l.t)} <span class="note">· ${fmtD(l.at)}</span></li>`).join('')}</ul>`:'<p class="note">لا يوجد.</p>'}`;
 $('#sf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),n=clone(CFG);['title','subtitle','heroTitle','heroText','announce','accent','accent2','css'].forEach(k=>n[k]=String(f.get(k)||''));n.test=Object.assign({},n.test,{n:Math.max(5,Math.min(100,+f.get('n')||20)),pass:Math.max(10,Math.min(100,+f.get('pass')||60)),ai:!!f.get('ai')});n.tabs={};TABS.forEach(([k])=>{if(!f.get('tab_'+k))n.tabs[k]=false});if(await saveCfg(n,'تعديل الإعدادات يدوياً'))admin()}}
function adQs(){const ap=$('#ap');const s=AD.qsrch.trim();const found=s?QB.filter(q=>q.q.includes(s)||q.a.includes(s)).slice(0,30):[];
 ap.innerHTML=`<h3>إضافة سؤال</h3><form id="qf"><div class="frm"><label>الموضوع<select name="t">${TOPICS.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label><label>المستوى<select name="l"><option value="1">سهل</option><option value="2" selected>متوسط</option><option value="3">صعب</option></select></label>
 <label class="full">السؤال<input name="q" required></label><label class="full">الإجابة الصحيحة<input name="a" required></label><label>خطأ 1<input name="w1" required></label><label>خطأ 2<input name="w2" required></label><label>خطأ 3<input name="w3" required></label><label class="full">الشرح<input name="e"></label></div><button class="btn p" type="submit">إضافة</button></form>
 <h3 style="margin-top:18px">الأسئلة المضافة (${CFG.qs.length})</h3>${CFG.qs.length?`<ul class="wl">${CFG.qs.map(q=>`<li><span class="tag">${esc(topicName(q.t))}</span> ${esc(q.q)} <button class="lnk" style="color:var(--bad)" data-delq="${esc(q.id)}">حذف</button></li>`).join('')}</ul>`:'<p class="note">لا يوجد. يمكنك أيضاً طلب أسئلة من المساعد الذكي.</p>'}
 <h3 style="margin-top:18px">إخفاء أسئلة من البنك الأساسي</h3><input class="inp" id="qsr" placeholder="ابحث بكلمة من السؤال" value="${esc(s)}"><ul class="wl">${found.map(q=>`<li>${esc(q.q)} <button class="lnk" data-hq="${q.id}">${CFG.hideQ.includes(q.id)?'إظهار':'إخفاء'}</button></li>`).join('')}</ul>${CFG.hideQ.length?`<p class="note">مخفي حالياً: ${CFG.hideQ.length} سؤال.</p>`:''}`;
 $('#qf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),n=clone(CFG);n.qs.push({id:'c'+Date.now(),t:f.get('t'),l:+f.get('l'),q:f.get('q'),a:f.get('a'),w:[f.get('w1'),f.get('w2'),f.get('w3')],e:f.get('e')||''});if(await saveCfg(n,'إضافة سؤال'))adQs()};
 const qs=$('#qsr');qs.oninput=()=>{AD.qsrch=qs.value;clearTimeout(adQs.t);adQs.t=setTimeout(()=>{adQs();const x=$('#qsr');x.focus();x.setSelectionRange(x.value.length,x.value.length)},400)}}
function adContent(){const ap=$('#ap');ap.innerHTML=`<h3>إضافة درس</h3><form id="lf"><div class="frm"><label class="full">العنوان<input name="t" required></label><label>الموضوع<select name="top">${TOPICS.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label><label class="full">نص الدرس (افصل الفقرات بسطر فارغ)<textarea name="b" required style="min-height:140px"></textarea></label></div><button class="btn p" type="submit">إضافة الدرس</button></form>
 ${CFG.lessons.length?`<ul class="wl">${CFG.lessons.map(l=>`<li>${esc(l.t)} <button class="lnk" style="color:var(--bad)" data-dell="${esc(l.id)}">حذف</button></li>`).join('')}</ul>`:''}
 <h3 style="margin-top:18px">إضافة بطاقة خبرة ميدانية</h3><form id="tf"><div class="frm"><label class="full">العنوان<input name="t" required></label><label class="full">النقاط (كل سطر نقطة)<textarea name="items" required></textarea></label></div><button class="btn p" type="submit">إضافة البطاقة</button></form>
 ${CFG.tips.length?`<ul class="wl">${CFG.tips.map((t,i)=>`<li>${esc(t.t)} <button class="lnk" style="color:var(--bad)" data-delt="${i}">حذف</button></li>`).join('')}</ul>`:''}`;
 $('#lf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),n=clone(CFG);n.lessons.push({id:'cl'+Date.now(),t:f.get('t'),top:f.get('top'),b:f.get('b')});if(await saveCfg(n,'إضافة درس'))adContent()};
 $('#tf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),n=clone(CFG);n.tips.push({t:f.get('t'),items:String(f.get('items')).split('\n').map(s=>s.trim()).filter(Boolean)});if(await saveCfg(n,'إضافة بطاقة خبرة'))adContent()}}
function adAI(){const ap=$('#ap');const p=AD.prop;
 ap.innerHTML=`<div class="ai"><h3>اكتب التعديل الذي تريده</h3><p class="note" style="margin:4px 0 10px">يفهم Claude طلبك ويطبّقه على إعدادات التطبيق ومحتواه مباشرة لكل المستخدمين: الألوان، النصوص، الإعلانات، إظهار أو إخفاء الأقسام، إضافة أسئلة ودروس ونصائح، إعدادات الاختبار، وتنسيقات CSS. ترى ملخص التغيير قبل التطبيق، ويمكنك التراجع.</p>
 <textarea class="inp" id="aiT" placeholder="مثال: أضف 10 أسئلة صعبة عن المحولات، وغيّر اللون الأساسي إلى أخضر زيتي، واكتب إعلاناً عن مسابقة نهاية الشهر" style="min-height:110px">${esc(AD.req||'')}</textarea>
 <div class="row" style="margin-top:8px"><button class="btn p" data-a="aido" ${AD.busy||!SAMPLE?'disabled':''}>${AD.busy?'Claude يعمل…':'نفّذ بالذكاء الاصطناعي'}</button>${SAMPLE?'':'<span class="note">المساعد الذكي يحتاج Claude، فهو يعمل فقط في نسخة التطبيق داخل claude.ai. يمكنك تنفيذ التعديل هناك ثم «نسخ الإعدادات» ولصقها هنا في تبويب الإعدادات ← «استيراد».</span>'}</div>
 <div class="row" style="margin-top:8px">${['أضف 10 أسئلة صعبة عن المحولات','اجعل الألوان أخضر وذهبي','اكتب إعلاناً ترحيبياً للمتعلمين الجدد','أخفِ قسم الحاسبات','أضف درساً عن الإنارة الطارئة'].map(s=>`<button class="chip" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
 <div id="aip">${p?propHTML(p):''}</div>
 <p class="note" style="margin-top:12px">ما يحتاج تعديلاً في كود التطبيق نفسه (أجهزة محاكاة جديدة أو ميزات جديدة) لا يستطيع المساعد تطبيقه، وسيخبرك بذلك.</p>`;
 $('#aiT').oninput=e=>AD.req=e.target.value}
function propHTML(p){if(p.impossible)return`<div class="warn"><b>لا يمكن تطبيقه من هنا:</b> ${esc(p.summary)}</div>`;const L=[];if(p.set)for(const k in p.set)L.push(`تعديل «${k}»: ${typeof p.set[k]==='object'?JSON.stringify(p.set[k]):String(p.set[k]).slice(0,140)}`);
 if(p.addQuestions?.length)L.push(`إضافة ${p.addQuestions.length} سؤالاً:\n`+p.addQuestions.slice(0,5).map(q=>'• '+q.q).join('\n')+(p.addQuestions.length>5?'\n…':''));if(p.removeQuestions?.length)L.push('حذف أسئلة: '+p.removeQuestions.length);if(p.hideQuestions?.length)L.push('إخفاء أسئلة: '+p.hideQuestions.length);if(p.unhideQuestions?.length)L.push('إظهار أسئلة: '+p.unhideQuestions.length);
 if(p.addLessons?.length)L.push('إضافة دروس: '+p.addLessons.map(l=>l.t).join('، '));if(p.removeLessons?.length)L.push('حذف دروس: '+p.removeLessons.length);if(p.addTips?.length)L.push('إضافة بطاقات خبرة: '+p.addTips.map(t=>t.t).join('، '));if(p.removeTips?.length)L.push('حذف بطاقات: '+p.removeTips.length);
 return`<div class="card" style="margin-top:12px"><h3>معاينة التعديل</h3><p>${esc(p.summary||'')}</p><div class="diff">${esc(L.join('\n\n')||'لا تغييرات')}</div><div class="row"><button class="btn ok" data-a="aiapply" ${L.length?'':'disabled'}>تطبيق</button><button class="btn ghost" data-a="aicancel">إلغاء</button></div></div>`}
async function aiDo(){const t=($('#aiT')||{}).value?.trim();if(!t||!SAMPLE)return;AD.req=t;AD.busy=true;AD.prop=null;adAI();
 const cur={title:CFG.title,subtitle:CFG.subtitle,heroTitle:CFG.heroTitle,heroText:CFG.heroText,announce:CFG.announce,accent:CFG.accent,accent2:CFG.accent2,tabs:CFG.tabs,test:CFG.test,css:CFG.css,customQuestions:CFG.qs.map(q=>({id:q.id,t:q.t,q:q.q})),hidden:CFG.hideQ,customLessons:CFG.lessons.map(l=>({id:l.id,t:l.t})),customTips:CFG.tips.map((x,i)=>({i,t:x.t}))};
 const prompt=`أنت مساعد يعدّل إعدادات ومحتوى تطبيق تعليمي عربي للكهرباء. لا تستطيع تعديل الكود، فقط هذه الإعدادات.
المفاتيح المسموحة داخل "set": title, subtitle, heroTitle, heroText, announce (نص إعلان في الرئيسية، "" للإخفاء), accent و accent2 (ألوان hex بصيغة #rrggbb، accent للون الأساسي و accent2 للون الثانوي الفاتح), tabs (كائن مفاتيحه من path, lab, faults, test, lessons, calc, field, mine وقيمته false للإخفاء أو true للإظهار), test ({"n":5-100 عدد الأسئلة الافتراضي,"pass":نسبة النجاح,"timer":boolean,"ai":boolean}), css (CSS إضافي؛ المتغيرات: --bg --hd --ink --mut --blue --blue2 --yel --line --card --ok --bad؛ عناصر: header, nav, .hero, .act, .card, .panel, .kpi, .q, .opt, #lab).
مفاتيح أخرى: "addQuestions":[{"t":"معرّف موضوع","l":1-3,"q":"السؤال","a":"الإجابة الصحيحة","w":["خطأ","خطأ","خطأ"],"e":"شرح"}] (معرفات المواضيع: ${TOPICS.map(t=>t[0]+'='+t[1]).join('، ')}), "removeQuestions":[ids مخصصة], "hideQuestions":[ids], "unhideQuestions":[ids], "addLessons":[{"t":"العنوان","top":"معرّف موضوع","b":"نص الدرس بفقرات يفصلها سطر فارغ"}], "removeLessons":[ids], "addTips":[{"t":"العنوان","items":["نقطة"]}], "removeTips":[أرقام].
اكتب المحتوى التقني صحيحاً ودقيقاً حسب IEC وباللغة العربية.
أعد JSON فقط بالشكل {"summary":"ملخص عربي قصير لما ستفعله", ...المفاتيح المطلوبة فقط}.
إذا كان الطلب يحتاج تعديل كود التطبيق (مثل جهاز محاكاة جديد أو ميزة غير موجودة) فأعد {"summary":"سبب عدم الإمكان واقتراح بديل بالإعدادات","impossible":true}.
الإعدادات الحالية: ${JSON.stringify(cur)}
طلب المسؤول: ${t}`;
 try{const v=await SAMPLE.json(prompt,{modelTier:'default'});AD.prop=normProp(v)}catch(e){AD.prop={impossible:true,summary:e&&e.code==='rate_limited'?'تم الوصول للحد المؤقت، حاول بعد قليل.':'تعذّر الحصول على رد. حاول مرة أخرى.'}}AD.busy=false;if(AD.tab==='ai'&&S.view==='admin')adAI()}
function normProp(v){if(!v||typeof v!=='object')throw 0;const p={summary:String(v.summary||''),impossible:!!v.impossible};const set={};const s=v.set||{};
 ['title','subtitle','heroTitle','heroText','announce','css'].forEach(k=>{if(typeof s[k]==='string')set[k]=s[k].slice(0,k==='css'?8000:600)});['accent','accent2'].forEach(k=>{if(okColor(s[k]))set[k]=s[k]});
 if(s.tabs&&typeof s.tabs==='object'){set.tabs={};TABS.forEach(([k])=>{if(typeof s.tabs[k]==='boolean')set.tabs[k]=s.tabs[k]})}
 if(s.test&&typeof s.test==='object'){set.test={};if(+s.test.n)set.test.n=Math.max(5,Math.min(100,+s.test.n));if(+s.test.pass)set.test.pass=Math.max(10,Math.min(100,+s.test.pass));['timer','ai'].forEach(k=>{if(typeof s.test[k]==='boolean')set.test[k]=s.test[k]})}
 if(Object.keys(set).length)p.set=set;const tp=t=>TOPICS.some(x=>x[0]===t)?t:'basics';const arr=a=>Array.isArray(a)?a:[];
 p.addQuestions=arr(v.addQuestions).filter(q=>q&&q.q&&q.a&&Array.isArray(q.w)&&q.w.length>=3).slice(0,60).map((q,i)=>({id:'c'+Date.now()+i,t:tp(q.t),l:Math.min(3,Math.max(1,+q.l||2)),q:String(q.q),a:String(q.a),w:q.w.slice(0,3).map(String),e:String(q.e||'')}));
 p.removeQuestions=arr(v.removeQuestions).map(String);p.hideQuestions=arr(v.hideQuestions).map(String).filter(id=>QB.some(q=>q.id===id));p.unhideQuestions=arr(v.unhideQuestions).map(String);
 p.addLessons=arr(v.addLessons).filter(l=>l&&l.t&&l.b).slice(0,10).map((l,i)=>({id:'cl'+Date.now()+i,t:String(l.t),top:tp(l.top),b:String(l.b)}));p.removeLessons=arr(v.removeLessons).map(String);
 p.addTips=arr(v.addTips).filter(t=>t&&t.t&&Array.isArray(t.items)).slice(0,10).map(t=>({t:String(t.t),items:t.items.map(String).slice(0,20)}));p.removeTips=arr(v.removeTips).map(Number).filter(n=>n>=0);return p}
async function aiApply(){const p=AD.prop;if(!p||p.impossible)return;const n=clone(CFG);if(p.set){const s=p.set;Object.keys(s).forEach(k=>{if(k==='tabs')n.tabs=Object.assign({},n.tabs,s.tabs);else if(k==='test')n.test=Object.assign({},n.test,s.test);else n[k]=s[k]})}
 n.qs=n.qs.filter(q=>!p.removeQuestions.includes(q.id)).concat(p.addQuestions);n.hideQ=[...new Set(n.hideQ.concat(p.hideQuestions))].filter(id=>!p.unhideQuestions.includes(id));
 n.lessons=n.lessons.filter(l=>!p.removeLessons.includes(l.id)).concat(p.addLessons);n.tips=n.tips.filter((t,i)=>!p.removeTips.includes(i)).concat(p.addTips);
 if(await saveCfg(n,'المساعد الذكي: '+(p.summary||AD.req).slice(0,120))){AD.prop=null;AD.req='';adAI()}}
async function cfgUndo(){try{if(MODE==='gas'){const j=await gpost({type:'undo',key:AKEY});if(!j.ok)throw 0;const c=await gget('config');CFG=c.cfg||{};applyCfg();gtoast('تم التراجع');return admin()}if(!db)return;const s=await timeout(db.doc('config/prev').get(),10000);if(!s.exists){gtoast('لا يوجد تعديل سابق');return}const prev=JSON.parse(s.data().cfg);prev.log=CFG.log;if(await saveCfg(prev,'تراجع عن آخر تعديل'))admin()}catch(e){gtoast('تعذّر التراجع')}}
function cfgExport(){const t=JSON.stringify(Object.assign({},CFG,{log:[]}));navigator.clipboard.writeText(t).then(()=>gtoast('تم نسخ الإعدادات'),()=>{const x=$('#cfgx');if(x){x.value=t;x.select()}})}
async function cfgImport(){const x=$('#cfgx');let o;try{o=JSON.parse(x.value)}catch(e){gtoast('النص ليس JSON صحيحاً');return}if(!o||typeof o!=='object'){gtoast('غير صالح');return}const n=Object.assign(clone(DEF_CFG),o);n.log=CFG.log;if(await saveCfg(n,'استيراد إعدادات'))admin()}
function loginView(){document.body.classList.remove('lab');header();st.innerHTML=`<div class="panel" style="max-width:460px;margin:0 auto"><h2>دخول المسؤول</h2><p class="lead">أدخل كلمة مرور المسؤول المكتوبة في السطر الأول من كود Google Apps Script.</p><form id="lgf" class="row"><input class="inp" id="lgk" type="password" autocomplete="current-password" style="flex:1" required><button class="btn p" type="submit">دخول</button></form><p class="note" id="lgm"></p></div>`;
 $('#lgf').onsubmit=async e=>{e.preventDefault();const k=$('#lgk').value;$('#lgm').textContent='جارٍ التحقق…';try{const j=await gget('check',{key:k});if(j&&j.ok){AKEY=k;OWNER=true;try{localStorage.setItem('ew3_ak',k)}catch(e){}applyCfg();go('admin')}else $('#lgm').textContent='كلمة المرور غير صحيحة.'}catch(e){$('#lgm').textContent='تعذّر الاتصال بالخادم.'}}}
/* ================= events (main) ================= */
st.addEventListener('click',e=>{let b;
 if(b=e.target.closest('[data-go]'))return go(b.dataset.go);
 if(b=e.target.closest('[data-pre]'))return openPreset(b.dataset.pre);
 if(b=e.target.closest('[data-build]'))return openBuild(b.dataset.build);
 if(b=e.target.closest('[data-fault]'))return openFault(b.dataset.fault);
 if(b=e.target.closest('[data-step]')){const[u,s]=b.dataset.step.split(':').map(Number);return runStep(PATH[u].s[s])}
 if(b=e.target.closest('[data-les]')){S.done.les[b.dataset.les]=1;save();addXP(10,'درس');return lessons()}
 if(b=e.target.closest('[data-qt]'))return startQuiz({topics:[b.dataset.qt],n:10,lvl:0,tag:b.dataset.qt});
 if(b=e.target.closest('[data-dq]')){const q=home.dq,o=home.dqo.o,i=+b.dataset.dq;const ok=o[i]===q.a;$$('[data-dq]').forEach((x,j)=>{x.disabled=true;if(o[j]===q.a)x.classList.add('ok');else if(j===i)x.classList.add('no')});b.closest('.q').insertAdjacentHTML('beforeend',`<div class="fb ${ok?'ok':'no'}"><h3>${ok?'أحسنت':'ليست هذه'}</h3><p>${esc(q.e)}</p></div>`);if(S.daily!==dkey()){S.daily=dkey();save();if(ok)addXP(10,'سؤال اليوم')}return}
 if(b=e.target.closest('[data-tp]')){const t=b.dataset.tp,L=S.cfg.topics;if(!L.length){S.cfg.topics=[t]}else{const i=L.indexOf(t);if(i>=0)L.splice(i,1);else L.push(t)}save();return testPanel()}
 if(b=e.target.closest('[data-n]')){S.cfg.n=+b.dataset.n;save();return testPanel()}
 if(b=e.target.closest('[data-lvl]')){S.cfg.lvl=+b.dataset.lvl;save();return testPanel()}
 if(R&&(b=e.target.closest('[data-o]')))return answer(+b.dataset.o);
 if(b=e.target.closest('[data-at]')){AD.tab=b.dataset.at;return admin()}
 if(b=e.target.closest('[data-u]'))return openUser(b.dataset.u);
 if(b=e.target.closest('[data-sug]')){AD.req=b.dataset.sug;$('#aiT').value=AD.req;return}
 if(b=e.target.closest('[data-delq]')){const n=clone(CFG);n.qs=n.qs.filter(q=>q.id!==b.dataset.delq);saveCfg(n,'حذف سؤال').then(ok=>ok&&adQs());return}
 if(b=e.target.closest('[data-hq]')){const n=clone(CFG),id=b.dataset.hq;n.hideQ=n.hideQ.includes(id)?n.hideQ.filter(x=>x!==id):n.hideQ.concat(id);saveCfg(n,'إخفاء/إظهار سؤال').then(ok=>ok&&adQs());return}
 if(b=e.target.closest('[data-dell]')){const n=clone(CFG);n.lessons=n.lessons.filter(l=>l.id!==b.dataset.dell);saveCfg(n,'حذف درس').then(ok=>ok&&adContent());return}
 if(b=e.target.closest('[data-delt]')){const n=clone(CFG);n.tips.splice(+b.dataset.delt,1);saveCfg(n,'حذف بطاقة').then(ok=>ok&&adContent());return}
 const a=e.target.closest('[data-a]');if(!a)return;const v=a.dataset.a;
 if(v==='cont'){const n=nextStep();if(n)runStep(n.s);else go('path')}
 else if(v==='builds'){go('faults');setTimeout(()=>{const x=$('#bx');if(x)x.scrollIntoView()},60)}
 else if(v==='tall'){S.cfg.topics=[];save();testPanel()}
 else if(v==='qstart'){const c=S.cfg;c.timer=$('#ctm').checked;c.wrongOnly=$('#cwr').checked;c.auto=$('#cau').checked;save();startQuiz({topics:c.topics,n:c.n,lvl:c.lvl,wrongOnly:c.wrongOnly,tag:c.topics.length===1?c.topics[0]:null})}
 else if(v==='qnext')qnext();
 else if(v==='qquit'){if(a.dataset.c){if(R.qs.some(x=>x.c!=null))finishQuiz();else{R=null;testPanel()}}else{a.dataset.c=1;a.textContent='اضغط للتأكيد'}}
 else if(v==='qagain')testPanel();
 else if(v==='qwrong'||v==='qwrong2')startQuiz({wrongOnly:true,n:30});
 else if(v==='aiq')aiQuestions();
 else if(v==='aisave'){const qs=finishQuiz.ai||[];const n=clone(CFG);n.qs=n.qs.concat(qs.map((q,i)=>({id:'c'+Date.now()+i,t:q.t,l:q.l,q:q.q,a:q.a,w:q.w,e:q.e})));saveCfg(n,'إضافة '+qs.length+' أسئلة ذكية').then(ok=>{if(ok)a.disabled=true})}
 else if(v==='adreload')adUsers();
 else if(v==='aido')aiDo();else if(v==='aiapply')aiApply();else if(v==='aicancel'){AD.prop=null;adAI()}
 else if(v==='cfgundo')cfgUndo();else if(v==='cfgexp')cfgExport();else if(v==='cfgimp')cfgImport();else if(v==='logout'){OWNER=false;AKEY='';try{localStorage.removeItem('ew3_ak')}catch(e){}applyCfg();go('home')}
 else if(v==='cfgreset'){if(a.dataset.c){saveCfg(Object.assign(clone(DEF_CFG),{qs:CFG.qs,lessons:CFG.lessons,tips:CFG.tips,log:CFG.log}),'استعادة الإعدادات الافتراضية').then(ok=>ok&&admin())}else{a.dataset.c=1;a.textContent='اضغط للتأكيد'}}
});

/* ================= LAB ================= */
const svg=$('#svg'),gW=$('#gW'),gC=$('#gC'),gP=$('#gP'),gN=$('#gN');
const WC={br:['#8B4513','بني L1'],bk:['#1c1c1c','أسود L2'],gy:['#8f8f8f','رمادي L3'],bu:['#2f6fe0','أزرق N'],pe:['#2fa84f','أخضر/أصفر PE'],rd:['#e0394a','أحمر تحكم'],cu:['#c27a35','جسر نحاسي']};
let wcol='br',sel=null,pend=null,view={x:-100,y:-60,s:1},undo=[],redo=[],mode='wire',probe=null,LM={kind:'free'},cat='prot',labInit=false;
notify=(m,bad)=>{const t=$('#toast');const d=document.createElement('div');d.textContent=m;if(bad)d.className='bad';t.prepend(d);while(t.children.length>3)t.lastChild.remove();setTimeout(()=>d.remove(),5200)};
$('#wcs').innerHTML=Object.entries(WC).map(([k,[c,n]])=>`<button class="wc${k===wcol?' on':''}" data-wc="${k}" title="${n}" aria-label="${n}" style="background:${k==='pe'?'repeating-linear-gradient(45deg,#2fa84f 0 5px,#f1c40f 5px 10px)':c}"></button>`).join('');
$('#wcs').onclick=e=>{const b=e.target.closest('[data-wc]');if(!b)return;wcol=b.dataset.wc;$$('.wc').forEach(x=>x.classList.toggle('on',x===b));if(sel&&sel.w){pushUndo();sel.w.col=wcol;drawWires();persist()}notify('لون السلك: '+WC[wcol][1])};
function labH(){const h=$('#hdr').offsetHeight;$('#lab').style.height=(innerHeight-h)+'px'}
addEventListener('resize',()=>{if(S.view==='lab'){labH();applyView()}});
function labEnter(){labH();if(!labInit){labInit=true;drawTool();if(S.lab&&S.lab.comps&&S.lab.comps.length){restore(S.lab)}else{const r=buildPreset('dol');setCircuit(r.comps,r.wires,{kind:'preset',k:'dol'})}}requestAnimationFrame(()=>{applyView();if(!view.f){fit();view.f=1}});drawCtx()}
function restore(o){comps=(o.comps||[]).filter(c=>DEF[c.type]);wires=o.wires||[];comps.forEach(c=>{const d=makeComp(c.type);c.p=Object.assign(d.p,c.p);c.st=Object.assign(d.st,c.st);if(!c.lb)c.lb=autoLabel(c.type)});LM=o.LM||{kind:'free'};gC.innerHTML='';cache.clear();select(null);drawWires()}
function setCircuit(C,W,lm){pushUndo();comps=C;wires=W;LM=lm;pend=null;probe=null;netSet=null;hideProbe();gC.innerHTML='';cache.clear();select(null);drawComps();drawWires();drawCtx();persist();requestAnimationFrame(fit)}
function persist(){S.lab={comps,wires,LM};save()}
const snap=()=>JSON.stringify({comps,wires,LM});
function pushUndo(){undo.push(snap());if(undo.length>50)undo.shift();redo=[]}
function applyView(){const r=svg.getBoundingClientRect();if(!r.width)return;svg.setAttribute('viewBox',`${view.x} ${view.y} ${r.width/view.s} ${r.height/view.s}`)}
function toWorld(cx,cy){const r=svg.getBoundingClientRect();return{x:view.x+(cx-r.left)/view.s,y:view.y+(cy-r.top)/view.s}}
function fit(){if(!comps.length)return;let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const k of comps){const D=DEF[k.type];a=Math.min(a,k.x);b=Math.min(b,k.y-24);c=Math.max(c,k.x+D.w);d=Math.max(d,k.y+D.h+20)}const r=svg.getBoundingClientRect();if(!r.width)return;view.s=Math.min(1.6,Math.min(r.width/(c-a+60),r.height/(d-b+60)));view.x=(a+c)/2-r.width/view.s/2;view.y=(b+d)/2-r.height/view.s/2;applyView()}
function zoomAt(f,cx,cy){const r=svg.getBoundingClientRect();if(cx==null){cx=r.left+r.width/2;cy=r.top+r.height/2}const p=toWorld(cx,cy);view.s=Math.max(0.15,Math.min(3,view.s*f));view.x=p.x-(cx-r.left)/view.s;view.y=p.y-(cy-r.top)/view.s;applyView()}
$('#zi').onclick=()=>zoomAt(1.25);$('#zo').onclick=()=>zoomAt(0.8);
svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.deltaY<0?1.12:0.89,e.clientX,e.clientY)},{passive:false});

/* drawing */
const cache=new Map();let netSet=null;
function termHTML(c,D){return D.terms.map(t=>{const[n,x,y,lab,dy]=t;const L=lab===undefined?n:lab;const yy=dy!==undefined?y+dy:(y<=D.h/2?y+19:y-11);const k=c.id+':'+n;return`<g class="tm${pend===k||(probe&&probe.a===k)?' pend':''}${netSet&&netSet.has(k)?' net':''}" data-t="${n}"><circle class="th" cx="${x}" cy="${y}" r="13"/><circle class="ts" cx="${x}" cy="${y}" r="5.5"/><path class="tx" d="M${x-3} ${y}h6"/>${L?`<text class="tl" x="${x}" y="${yy}">${L}</text>`:''}</g>`}).join('')}
function drawComps(){const seen=new Set();
 for(const c of comps){seen.add(c.id);const D=DEF[c.type];let g=gC.querySelector(`[data-c="${c.id}"]`);if(!g){g=document.createElementNS('http://www.w3.org/2000/svg','g');g.dataset.c=c.id;gC.appendChild(g)}
  g.setAttribute('transform',`translate(${c.x},${c.y})`);g.setAttribute('class','cp'+(sel&&sel.c===c?' sel':''));
  const h=D.draw(c)+(c.lb?`<text class="clb" x="0" y="${D.terms.some(t=>t[2]<=0)?-16:-6}">${esc(c.lb)}</text>`:'')+termHTML(c,D);if(cache.get(c.id)!==h){g.innerHTML=h;cache.set(c.id,h)}}
 for(const g of [...gC.children])if(!seen.has(g.dataset.c)){g.remove();cache.delete(g.dataset.c)}}
function tpos(key){const[i,t]=key.split(':');const c=comps.find(x=>x.id===i);if(!c)return null;const D=DEF[c.type];const tt=D.terms.find(q=>q[0]===t);if(!tt)return null;const side=tt[2]<=0?-1:tt[2]>=D.h?1:tt[1]<=0?-2:tt[1]>=D.w?2:(tt[2]<D.h/2?-1:1);return{x:c.x+tt[1],y:c.y+tt[2],side}}
function wpath(a,b){const d=Math.hypot(b.x-a.x,b.y-a.y);const o=(s,k)=>s===-1?[0,-k]:s===1?[0,k]:s===-2?[-k,0]:[k,0];
 if(S.wire==='ortho'){const k=18;const[ax,ay]=o(a.side,k),[bx,by]=o(b.side,k);const p1={x:a.x+ax,y:a.y+ay},p2={x:b.x+bx,y:b.y+by};const vert=Math.abs(a.side)===1;const m=vert?`L${p1.x} ${(p1.y+p2.y)/2}L${p2.x} ${(p1.y+p2.y)/2}`:`L${(p1.x+p2.x)/2} ${p1.y}L${(p1.x+p2.x)/2} ${p2.y}`;return`M${a.x} ${a.y}L${p1.x} ${p1.y}${m}L${p2.x} ${p2.y}L${b.x} ${b.y}`}
 const k=Math.min(90,22+d*0.25);const[ax,ay]=o(a.side,k),[bx,by]=o(b.side,k);return`M${a.x} ${a.y}C${a.x+ax} ${a.y+ay} ${b.x+bx} ${b.y+by} ${b.x} ${b.y}`}
let netNum=null;
function drawWires(){let h='',nh='';wires=wires.filter(w=>tpos(w.a)&&tpos(w.b));
 if(S.nums){const u=netsOf(comps,wires);const m=new Map();netNum=new Map();wires.forEach(w=>{const r=u.f(w.a);if(!m.has(r))m.set(r,m.size+1);netNum.set(w.id,m.get(r))})}
 for(const w of wires){const a=tpos(w.a),b=tpos(w.b);const p=wpath(a,b);const c=WC[w.col]||WC.rd;const s=sel&&sel.w===w;const inNet=netSet&&netSet.has(w.a);
  h+=`<g data-w="${w.id}">${s?`<path class="wsel" d="${p}"/>`:''}${inNet?`<path class="wnet" d="${p}"/>`:''}<path class="wire" d="${p}" stroke="var(--halo)" stroke-width="${w.col==='cu'?8:6.5}"/><path class="wire" d="${p}" stroke="${c[0]}" stroke-width="${w.col==='cu'?6:4}"/>${w.col==='pe'?`<path class="wire" d="${p}" stroke="#f1c40f" stroke-width="4" stroke-dasharray="7 7"/>`:''}<path class="flow" data-f="${w.id}" d="${p}"/><path d="${p}" stroke="transparent" stroke-width="16" fill="none"/></g>`;
  if(S.nums&&netNum){const n=netNum.get(w.id);[a,b].forEach(q=>{const dy=q.side===-1?-16:q.side===1?16:0,dx=q.side===-2?-16:q.side===2?16:0;nh+=`<g transform="translate(${q.x+dx} ${q.y+dy})"><rect x="-9" y="-7" width="18" height="13" rx="3" fill="#fff" stroke="#9aa3c7"/><text class="wn" y="3">${n}</text></g>`})}}
 gW.innerHTML=h;gN.innerHTML='';gP.insertAdjacentHTML('beforeend','');if(nh){gN.innerHTML='';const t=document.createElementNS('http://www.w3.org/2000/svg','g');t.innerHTML=nh;t.id='nums';const old=$('#nums');if(old)old.remove();svg.appendChild(t)}else{const old=$('#nums');if(old)old.remove()}}
function updFlow(X){if(!S.flow||!X)return;for(const el of gW.querySelectorAll('[data-f]')){const i=X.wi(el.dataset.f);const c=i>20?'flow f3':i>1.5?'flow f2':i>0.03?'flow f1':'flow';if(el.getAttribute('class')!==c)el.setAttribute('class',c)}}

/* context banner */
function drawCtx(){const x=$('#ctx');x.className='';let h='';
 if(LM.kind==='preset'){const P=PR(LM.k);h=`<span class="t"><b>${esc(P.t)}:</b> ${esc(P.hint)}</span><button class="btn" data-x="info">الخطوات</button>${SCH[P.k]?'<button class="btn" data-x="schem">المخطط</button>':''}${S.done.lab[P.k]?'<span class="tag g">جرّبتها ✓</span>':'<button class="btn ok" data-x="labdone">أنهيت التجربة +20</button>'}`}
 else if(LM.kind==='build'){const P=PR(LM.k);x.className='build';h=`<span class="t"><b>ابنِ: ${esc(P.t)}</b> — الأجهزة جاهزة بدون أسلاك. وصّلها حسب المخطط ثم اضغط «تحقق». ${esc(P.goal)}</span>${SCH[P.k]?'<button class="btn" data-x="schem">المخطط</button>':''}<button class="btn p" data-x="check">تحقق</button><button class="btn ghost" data-x="solve">الحل</button>`}
 else if(LM.kind==='fault'){const C=CH(LM.id);x.className='fault';const t=Math.floor((Date.now()-LM.t0)/1000);h=`<span class="t"><b>عطل: ${esc(C.t)}</b> — ${esc(C.story)}<br><span class="note">الوقت <b id="ftm">${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}</b> · القياسات <b id="fms">${LM.meas}</b></span></span><button class="btn y" data-x="diag">قدّم التشخيص</button><button class="btn ghost" data-x="quit">إنهاء</button>`}
 else h=`<span class="t">مختبر حر: اختر أجهزة من الشريط السفلي ووصّل أطرافها. اضغط مطولاً على الأزرار لتشغيلها.</span><button class="btn" data-go2="faults">دوائر وتحديات</button>`;
 x.innerHTML=h}
$('#ctx').addEventListener('click',e=>{const b=e.target.closest('[data-x],[data-go2]');if(!b)return;if(b.dataset.go2)return go(b.dataset.go2);const v=b.dataset.x;
 if(v==='info'){const P=PR(LM.k);showSheet(`<h3>${esc(P.t)} <button class="x" data-sx>✕</button></h3><p class="desc">${esc(P.goal)}</p><ol>${P.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`)}
 else if(v==='schem')toggleSchem();
 else if(v==='labdone'){S.done.lab[LM.k]=1;save();addXP(20,'تجربة');drawCtx()}
 else if(v==='check'){const r=checkBuild(comps,LM.ref,wires);if(r.ok){if(!S.done.build[LM.k]){S.done.build[LM.k]=1;save();addXP(LM.solved?0:50,'بناء دائرة')}saveAttempt({type:'build',title:PR(LM.k).t,ok:!LM.solved});showSheet(`<h3>ممتاز! التوصيل صحيح 100% <button class="x" data-sx>✕</button></h3><p class="desc">كل الأسلاك مطابقة كهربائياً للمخطط. الآن شغّل الدائرة وجرّبها.</p>`)}
  else{LM.tries=(LM.tries||0)+1;showSheet(`<h3>التوصيل غير مكتمل <button class="x" data-sx>✕</button></h3><p class="desc">ينقص ${r.miss.length} توصيل${r.bad.length?` ويوجد ${r.bad.length} توصيل خاطئ`:''}.</p>${r.bad.length?`<b>توصيلات خاطئة (احذفها):</b><ul>${r.bad.slice(0,4).map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}${r.miss.length?`<b>تلميح: ${LM.tries>1?'توصيلات ناقصة':'أول توصيل ناقص'}:</b><ul>${r.miss.slice(0,LM.tries>1?4:1).map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}`)}}
 else if(v==='solve'){if(b.dataset.c){LM.solved=1;pushUndo();wires=LM.ref.map((w,i)=>Object.assign({},w,{id:'w'+(i+1)}));drawWires();persist();notify('تم عرض الحل (بدون نقاط خبرة)')}else{b.dataset.c=1;b.textContent='تأكيد عرض الحل'}}
 else if(v==='diag')diagSheet();
 else if(v==='quit'){LM={kind:'free'};drawCtx();cache.clear();persist()}});
function openPreset(k){S.view='lab';go('lab');const r=buildPreset(k);setCircuit(r.comps,r.wires,{kind:'preset',k})}
function openBuild(k){S.view='lab';go('lab');const r=stripForBuild(k);setCircuit(r.comps,[],{kind:'build',k,ref:r.ref})}
function openFault(id){S.view='lab';go('lab');const C=CH(id);const vi=Math.random()*C.v.length|0;const r=buildChallenge(C,vi);setCircuit(r.comps,r.wires,{kind:'fault',id,vi,ans:r.ans,t0:Date.now(),meas:0})}
function countMeas(){if(LM.kind==='fault'){LM.meas++;const e=$('#fms');if(e)e.textContent=LM.meas}}
function diagSheet(){const C=CH(LM.id);showSheet(`<h3>ما هو العطل؟ <button class="x" data-sx>✕</button></h3><p class="desc">اختر التشخيص بناءً على قياساتك (${LM.meas} قياس حتى الآن).</p><div style="display:grid;gap:8px">${C.opts.map(([k,t])=>`<button class="opt" data-dg="${k}">${esc(t)}</button>`).join('')}</div>`)}
function diagAnswer(k){const C=CH(LM.id),ok=k===LM.ans;const t=Math.round((Date.now()-LM.t0)/1000);const xp=ok?Math.max(20,40+C.lvl*15-Math.max(0,LM.meas-6)*2):0;
 saveAttempt({type:'fault',title:C.t,ok,meas:LM.meas,sec:t,ans:LM.ans,pick:k});if(ok){S.done.fault[C.id]=1;save();addXP(xp,'تشخيص صحيح')}
 const right=C.opts.find(o=>o[0]===LM.ans)[1];showSheet(`<h3>${ok?'تشخيص صحيح!':'تشخيص غير صحيح'} <button class="x" data-sx>✕</button></h3><p class="desc">${ok?`أحسنت: ${LM.meas} قياس خلال ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}.`:`العطل الحقيقي: <b>${esc(right)}</b>`}</p><div id="rd">${esc(C.ex[LM.ans]||'')}</div><div class="ab"><button class="pri" data-x2="again">عطل آخر</button><button data-x2="reveal">أصلِح العطل</button><button data-x2="list">كل التحديات</button></div>`);LM.done=1}
function showSheet(h){sel=null;const sh=$('#sheet');sh.classList.add('on');sh.innerHTML=h;drawComps();drawWires()}
$('#sheet').addEventListener('click',e=>{let b;if(e.target.closest('[data-sx]'))return select(null);if(b=e.target.closest('[data-dg]'))return diagAnswer(b.dataset.dg);
 if(b=e.target.closest('[data-x2]')){const v=b.dataset.x2;if(v==='again')openFault(LM.id);else if(v==='list')go('faults');else if(v==='reveal'){comps.forEach(c=>delete c.fault);wires.forEach(w=>delete w.broken);LM={kind:'free'};drawCtx();select(null);notify('تم إصلاح العطل. شغّل الدائرة وتأكد أنها تعمل.');persist()}return}
 if(b=e.target.closest('[data-cl]')){const c=S.circuits.find(x=>x.id===b.dataset.cl);if(c){pushUndo();restore(JSON.parse(c.data));drawComps();drawCtx();select(null);persist();requestAnimationFrame(fit)}return}
 if(b=e.target.closest('[data-cd]')){S.circuits=S.circuits.filter(x=>x.id!==b.dataset.cd);save();if(MODE==='claude'&&db)db.doc(`circuits/${uid}/items/${b.dataset.cd}`).delete().catch(()=>{});return labMine()}
 if(b=e.target.closest('[data-op]')){const k=b.dataset.op;if(k==='wire')S.wire=S.wire==='ortho'?'curve':'ortho';else S[k]=!S[k];save();drawWires();if(k==='flow'&&!S.flow)gW.querySelectorAll('[data-f]').forEach(x=>x.setAttribute('class','flow'));return labOpts()}});

/* schematic */
function toggleSchem(){const s=$('#schem');if(s.classList.contains('on')){s.classList.remove('on');return}const k=LM.k||(LM.id&&CH(LM.id).base);s.innerHTML=`<div class="row" style="justify-content:space-between"><b style="font-size:17px">المخطط الكهربائي${k&&PR(k)?' — '+esc(PR(k).t):''}</b><button class="btn" data-sc>إغلاق</button></div>`+(SCH[k]?schemHTML(SCH[k]):'<p class="note">لا يوجد مخطط لهذه الدائرة. المخططات متاحة للدوائر الجاهزة الأساسية.</p>');s.classList.add('on')}
$('#schem').addEventListener('click',e=>{if(e.target.closest('[data-sc]'))$('#schem').classList.remove('on')});
const EW=74,RH=74;
function sym(t,lb,x,y){const L=(a,b,c,d,w=2)=>`<path d="M${a} ${b}L${c} ${d}" stroke="#252b4a" stroke-width="${w}" fill="none"/>`;const lead=L(x,y,x+20,y)+L(x+54,y,x+EW,y);const no=lead+L(x+20,y,x+50,y-12)+L(x+54,y,x+54,y-4);const nc=lead+L(x+20,y,x+56,y-6)+L(x+52,y,x+52,y-10);
 const act=(k)=>`<path d="M${x+36} ${y-7}V${y-24}" stroke="#252b4a" stroke-dasharray="3 3" fill="none"/>`+(k==='pb'?L(x+28,y-24,x+44,y-24):k==='th'?`<rect x="${x+28}" y="${y-34}" width="16" height="12" fill="#fff" stroke="#252b4a"/><path d="M${x+30} ${y-28}h4v-3h4v6h4" stroke="#252b4a" fill="none"/>`:k==='t'?`<path d="M${x+26} ${y-22}a10 8 0 0 1 20 0" stroke="#252b4a" fill="none" stroke-width="2"/>`:k==='fl'?`<circle cx="${x+36}" cy="${y-28}" r="5" fill="#fff" stroke="#252b4a"/>`:k==='sel'?`<path d="M${x+28} ${y-28}l8 4 8-4" stroke="#252b4a" fill="none" stroke-width="2"/>`:'');
 let s='';switch(t){case'no':case'sw':s=no;break;case'nc':s=nc;break;case'pbno':s=no+act('pb');break;case'pbnc':s=nc+act('pb');break;case'olnc':s=nc+act('th');break;case'olno':s=no+act('th');break;case'tno':s=no+act('t');break;case'tnc':s=nc+act('t');break;case'float':s=no+act('fl');break;case'sel':s=no+act('sel');break;
  case'mcb':case'rcd':s=no+`<path d="M${x+50} ${y-4}l8 8M${x+58} ${y-4}l-8 8" stroke="#252b4a" stroke-width="1.6"/>`+act('pb');break;
  case'fuse':s=lead+`<rect x="${x+20}" y="${y-7}" width="34" height="14" fill="#fff" stroke="#252b4a" stroke-width="2"/>`+L(x+20,y,x+54,y,1.4);break;
  case'coil':s=lead+`<rect x="${x+20}" y="${y-13}" width="34" height="26" fill="#eef1ff" stroke="#252b4a" stroke-width="2"/>`;break;
  case'lamp':s=lead+`<circle cx="${x+37}" cy="${y}" r="13" fill="#fff8d6" stroke="#252b4a" stroke-width="2"/><path d="M${x+28} ${y-9}l18 18M${x+46} ${y-9}l-18 18" stroke="#252b4a" stroke-width="1.6"/>`;break;
  case'gen':s=lead+`<circle cx="${x+37}" cy="${y}" r="13" fill="#fff" stroke="#252b4a" stroke-width="2"/><text x="${x+37}" y="${y+5}" style="font-size:13px;text-anchor:middle;font-weight:700">RS</text>`;break;
  case'body':s=lead+`<circle cx="${x+37}" cy="${y-6}" r="5" fill="#e0596a"/><path d="M${x+37} ${y-1}v12M${x+30} ${y+4}h14" stroke="#e0596a" stroke-width="2"/>`;break;
  default:s=no}
 return s+`<text x="${x+37}" y="${y+28}" style="font-size:11px;text-anchor:middle;font-weight:700;fill:#5b74f0">${esc(lb)}</text>`}
const sW=q=>q.reduce((w,e)=>w+(e.p?Math.max(...e.p.map(sW))+20:EW),0);
const sH=q=>Math.max(1,...q.map(e=>e.p?e.p.reduce((h,b)=>h+sH(b),0):1));
function dSeq(q,x,y){let s='';for(const e of q){if(e.p){const w=Math.max(...e.p.map(sW))+20;let yy=y;const ys=[];for(const br of e.p){s+=dSeq(br,x+10,yy)+`<path d="M${x} ${yy}h10M${x+10+sW(br)} ${yy}H${x+w}" stroke="#252b4a" stroke-width="2"/>`;ys.push(yy);yy+=sH(br)*RH}s+=`<path d="M${x} ${ys[0]}V${ys.at(-1)}M${x+w} ${ys[0]}V${ys.at(-1)}" stroke="#252b4a" stroke-width="2"/>`;x+=w}else{s+=sym(e[0],e[1],x,y);x+=EW}}return s}
function ladder(rungs,src){const W=Math.max(...rungs.map(sW))+80;let y=40,s='';rungs.forEach((r,i)=>{s+=`<circle cx="30" cy="${y}" r="3"/>`+dSeq(r,30,y)+`<path d="M${30+sW(r)} ${y}H${W}" stroke="#252b4a" stroke-width="2"/><text x="14" y="${y+4}" style="font-size:10px;fill:#6b7396">${i+1}</text>`;y+=sH(r)*RH+10});const H=y;
 return`<svg width="${W+40}" height="${H}" viewBox="0 0 ${W+40} ${H}" style="direction:ltr"><path d="M30 18V${H-12}M${W} 18V${H-12}" stroke="#e0394a" stroke-width="3"/><text x="30" y="13" style="font-size:12px;font-weight:700;text-anchor:middle">${src==='24V'?'24V':'L'}</text><text x="${W}" y="13" style="font-size:12px;font-weight:700;text-anchor:middle">${src==='24V'?'0V':'N'}</text>${s}</svg>`}
function pw3(list){const X=[70,110,150];let y=30,s=X.map((x,i)=>`<text x="${x}" y="18" style="font-size:11px;font-weight:700;text-anchor:middle">L${i+1}</text>`).join('');
 for(const[t,lb]of list){const H=t==='mot'?80:60;if(t==='mot'){s+=X.map(x=>`<path d="M${x} ${y}V${y+20}L110 ${y+34}" stroke="#252b4a" stroke-width="2" fill="none"/>`).join('')+`<circle cx="110" cy="${y+56}" r="24" fill="#eef1ff" stroke="#252b4a" stroke-width="2"/><text x="110" y="${y+55}" style="font-size:14px;font-weight:800;text-anchor:middle">M</text><text x="110" y="${y+70}" style="font-size:10px;text-anchor:middle">3~</text>`}
  else if(['soft','vfd','pa'].includes(t)){s+=X.map(x=>`<path d="M${x} ${y}V${y+12}M${x} ${y+48}V${y+60}" stroke="#252b4a" stroke-width="2"/>`).join('')+`<rect x="54" y="${y+12}" width="112" height="36" rx="6" fill="#eef1ff" stroke="#252b4a" stroke-width="2"/><text x="110" y="${y+35}" style="font-size:12px;font-weight:700;text-anchor:middle">${t==='soft'?'Soft starter':t==='vfd'?'VFD  ~/=/~':'Power analyzer'}</text>`}
  else{s+=X.map(x=>t==='ol'?`<path d="M${x} ${y}V${y+18}h-5v8h10v8h-5V${y+60}" stroke="#252b4a" stroke-width="2" fill="none"/>`:`<path d="M${x} ${y}V${y+18}M${x} ${y+18}L${x-10} ${y+40}M${x} ${y+42}V${y+60}" stroke="#252b4a" stroke-width="2" fill="none"/>${t==='brk'?`<path d="M${x-4} ${y+15}l8 6M${x+4} ${y+15}l-8 6" stroke="#252b4a" stroke-width="1.5"/>`:''}`).join('')+`<path d="M${X[0]-6} ${y+30}H${X[2]-6}" stroke="#252b4a" stroke-dasharray="3 3"/>`}
  if(t!=='mot')s+=`<text x="178" y="${y+35}" style="font-size:12px;font-weight:700;fill:#5b74f0">${esc(lb)}</text>`;else s+=`<text x="142" y="${y+60}" style="font-size:12px;font-weight:700;fill:#5b74f0">${esc(lb)}</text>`;y+=H}
 return`<svg width="240" height="${y+20}" viewBox="0 0 240 ${y+20}" style="direction:ltr">${s}</svg>`}
function pwRev(){let s=pw3([['brk','Q1']]).replace(/<\/?svg[^>]*>/g,'');const X=[70,110,150],X2=[230,270,310];let y=90;s+=X.map((x,i)=>`<path d="M${x} ${y}V${y+10}H${X2[i]}V${y+20}" stroke="#252b4a" stroke-width="2" fill="none"/>`).join('');y+=20;
 const k=(xs,lb)=>xs.map(x=>`<path d="M${x} ${y}V${y+14}L${x-10} ${y+36}M${x} ${y+38}V${y+52}" stroke="#252b4a" stroke-width="2" fill="none"/>`).join('')+`<text x="${xs[2]+12}" y="${y+32}" style="font-size:12px;font-weight:700;fill:#5b74f0">${lb}</text>`;s+=k(X,'KF')+k(X2,'KR');
 y+=52;s+=`<path d="M${X2[0]} ${y}V${y+14}H${X[2]}M${X2[1]} ${y}V${y+20}H${X[1]}M${X2[2]} ${y}V${y+26}H${X[0]}" stroke="#e0394a" stroke-width="2" fill="none"/>`+X.map(x=>`<path d="M${x} ${y}V${y+36}" stroke="#252b4a" stroke-width="2"/>`).join('')+`<text x="250" y="${y+44}" style="font-size:11px;fill:#e0394a">تبديل L1 ↔ L3</text>`;y+=36;
 s+=pw3([['ol','F1'],['mot','M1']]).replace(/<\/?svg[^>]*>/g,'').replace(/<text x="(70|110|150)" y="18"[^>]*>L\d<\/text>/g,'').replace(/y="(\d+(\.\d+)?)"/g,(m,v)=>`y="${+v+y-30}"`).replace(/(M|V|L)(\d+) (\d+(\.\d+)?)/g,(m,c,a,b)=>`${c}${a} ${+b+y-30}`).replace(/V(\d+(\.\d+)?)/g,(m,v)=>`V${+v+y-30}`).replace(/cy="(\d+)"/g,(m,v)=>`cy="${+v+y-30}"`);
 return`<svg width="360" height="${y+150}" viewBox="0 0 360 ${y+150}" style="direction:ltr">${s}</svg>`}
function pwSD(){const X=[60,100,140];let s=X.map((x,i)=>`<text x="${x}" y="18" style="font-size:11px;font-weight:700;text-anchor:middle">L${i+1}</text>`).join('');let y=30;
 const blk=(xs,lb,yy,t)=>xs.map(x=>t==='ol'?`<path d="M${x} ${yy}V${yy+18}h-5v8h10v8h-5V${yy+60}" stroke="#252b4a" stroke-width="2" fill="none"/>`:`<path d="M${x} ${yy}V${yy+18}L${x-10} ${yy+40}M${x} ${yy+42}V${yy+60}" stroke="#252b4a" stroke-width="2" fill="none"/>${t==='brk'?`<path d="M${x-4} ${yy+15}l8 6M${x+4} ${yy+15}l-8 6" stroke="#252b4a" stroke-width="1.5"/>`:''}`).join('')+`<text x="${xs[2]+14}" y="${yy+35}" style="font-size:12px;font-weight:700;fill:#5b74f0">${lb}</text>`;
 s+=blk(X,'Q1',y,'brk');y+=60;s+=blk(X,'KM',y);y+=60;const yb=y;s+=blk(X,'F1',y,'ol');y+=60;
 s+=X.map((x,i)=>`<path d="M${x} ${y}V${y+20}" stroke="#252b4a" stroke-width="2"/><rect x="${x-12}" y="${y+20}" width="24" height="44" fill="#eef1ff" stroke="#252b4a" stroke-width="2"/><text x="${x}" y="${y+16}" style="font-size:9px;text-anchor:middle">${['U1','V1','W1'][i]}</text><text x="${x}" y="${y+78}" style="font-size:9px;text-anchor:middle">${['U2','V2','W2'][i]}</text>`).join('');const ym=y+64;
 const KD=[230,270,310];s+=KD.map((x,i)=>`<path d="M${X[i]} ${yb-4}H${x}V${yb+10}" stroke="#252b4a" stroke-width="2" fill="none"/>`).join('')+blk(KD,'KD',yb+10);
 s+=`<path d="M${KD[0]} ${yb+70}V${ym+30}H${X[2]}V${ym}M${KD[1]} ${yb+70}V${ym+40}H${X[0]+0}V${ym}M${KD[2]} ${yb+70}V${ym+50}H${X[1]}V${ym}" stroke="#e0394a" stroke-width="2" fill="none"/>`;
 s+=X.map(x=>`<path d="M${x} ${ym}V${ym+70}" stroke="#252b4a" stroke-width="2"/>`).join('')+blk(X,'KS',ym+70)+`<path d="M${X[0]} ${ym+130}H${X[2]}" stroke="#252b4a" stroke-width="3"/><text x="100" y="${ym+150}" style="font-size:11px;text-anchor:middle">نقطة النجمة</text><text x="330" y="${ym+44}" style="font-size:11px;fill:#e0394a;text-anchor:end">دلتا: W2←L1، U2←L2، V2←L3</text>`;
 return`<svg width="360" height="${ym+170}" viewBox="0 0 360 ${ym+170}" style="direction:ltr">${s}</svg>`}
function schemHTML(d){let h='';if(d.pw){h+=`<h3 style="margin-top:10px">دائرة القدرة</h3><div class="scroll">${d.pw==='dol'?pw3([['brk','Q1'],['k','K1'],['ol','F1'],['mot','M1']]):d.pw==='rev'?pwRev():d.pw==='sd'?pwSD():pw3(d.chain)}</div>`}if(d.ctrl)h+=`<h3 style="margin-top:10px">دائرة التحكم (السلم)</h3><div class="scroll">${ladder(d.ctrl,d.src)}</div><p class="note">التلامسات مرسومة في الحالة الطبيعية (الملفات غير مغذاة). الأرقام على يسار كل درجة.</p>`;return h}

/* sheet / selection */
function select(o){sel=o;const sh=$('#sheet');if(!o){sh.classList.remove('on');sh.innerHTML='';netSet=null;cache.clear();drawComps();drawWires();return}
 sh.classList.add('on');
 if(o.w){const I=LASTX?LASTX.wi(o.w.id):0;sh.innerHTML=`<h3>سلك ${WC[o.w.col][1]} <button class="x" data-sx>✕</button></h3><p class="desc">اختر لوناً من شريط الألوان بالأعلى لتغييره. الألوان حسب IEC 60445.${LM.kind==='fault'?'':' التيار المار الآن: <b>'+fmtA(I)+'</b>'}</p><div class="ab"><button class="del" id="sdel">حذف السلك</button></div>`;
  $('#sdel').onclick=()=>{pushUndo();wires=wires.filter(w=>w!==o.w);select(null);persist()}}
 else{const c=o.c,D=DEF[c.type];const hide=LM.kind==='fault'&&!D.meter;
  sh.innerHTML=`<h3><span><span class="tag">${esc(c.lb||'')}</span> ${D.n}</span> <button class="x" data-sx>✕</button></h3><p class="desc">${D.desc}</p><div id="rd">${hide?'وضع التشخيص: القراءات الداخلية مخفية. استخدم أجهزة القياس أو فاحص الجهد.':''}</div>
  <div class="ab">${(D.acts||[]).map(([a,l,m],i)=>`<button class="${i?'':'pri'}" data-a="${a}" ${m?'data-mom="1"':''}>${l}</button>`).join('')}</div>
  <div class="pr"><label>رمز الجهاز<input id="slb" value="${esc(c.lb||'')}" maxlength="8"></label>${D.props?Object.entries(D.props).map(([k,p])=>`<label>${p.l}<select data-p="${k}">${p.o.map(v=>`<option${v===String(c.p[k])?' selected':''}>${v}</option>`).join('')}</select></label>`).join(''):''}</div>
  <div class="ab"><button id="sdup">نسخ الجهاز</button><button class="del" id="sdel">حذف الجهاز</button></div>`;
  sh.querySelectorAll('[data-a]').forEach(b=>{const a=b.dataset.a;if(b.dataset.mom){b.onpointerdown=e=>{e.preventDefault();D.act(c,a,1)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>setTimeout(()=>D.act(c,a,0),220)}else b.onclick=()=>{D.act(c,a);persist()}});
  sh.querySelectorAll('[data-p]').forEach(s=>s.onchange=()=>{pushUndo();c.p[s.dataset.p]=s.value;persist()});
  $('#slb').onchange=e=>{c.lb=e.target.value.trim().slice(0,8);persist()};
  $('#sdel').onclick=()=>{pushUndo();comps=comps.filter(x=>x!==c);wires=wires.filter(w=>!w.a.startsWith(c.id+':')&&!w.b.startsWith(c.id+':'));select(null);drawComps();persist()};
  $('#sdup').onclick=()=>{pushUndo();const n=JSON.parse(JSON.stringify(c));n.id=newId();n.x+=40;n.y+=40;n.st=makeComp(c.type,n.p).st;n.lb=autoLabel(c.type);delete n.fault;comps.push(n);select({c:n});persist()}}
 $('[data-sx]').onclick=()=>select(null);drawComps();drawWires();updRd()}
function updRd(){const r=$('#rd');if(r&&sel&&sel.c){const D=DEF[sel.c.type];if(LM.kind==='fault'&&!D.meter)return;r.textContent=D.info?D.info(sel.c):''}}
function newId(){let m=0;for(const c of comps){const n=+String(c.id).replace(/\D/g,'');if(n>m)m=n}return'c'+(m+1)}

/* toolbar */
function drawTool(){$('#cats').innerHTML=CATS.map(([k,n])=>`<button data-k="${k}" class="${k===cat?'on':''}">${n}</button>`).join('');
 $('#items').innerHTML=Object.values(DEF).filter(D=>D.cat===cat).map(D=>{const c=makeComp(D.k);c.id='x';return`<button data-add="${D.k}"><svg viewBox="-16 -14 ${D.w+32} ${D.h+28}" style="direction:ltr">${D.draw(c)}${D.terms.map(t=>`<circle cx="${t[1]}" cy="${t[2]}" r="5" fill="#d6b25e"/>`).join('')}</svg><span>${D.n}</span></button>`}).join('')}
$('#cats').onclick=e=>{const b=e.target.closest('[data-k]');if(b){cat=b.dataset.k;drawTool()}};
$('#items').onclick=e=>{const b=e.target.closest('[data-add]');if(!b)return;pushUndo();const D=DEF[b.dataset.add];const c=makeComp(D.k);c.id=newId();c.lb=autoLabel(D.k);const r=svg.getBoundingClientRect();const p=toWorld(r.left+r.width/2,r.top+r.height/2.4);c.x=Math.round((p.x-D.w/2)/10)*10;c.y=Math.round((p.y-D.h/2)/10)*10;while(comps.some(o=>Math.abs(o.x-c.x)<12&&Math.abs(o.y-c.y)<12)){c.x+=30;c.y+=30}comps.push(c);select({c});persist();notify('أُضيف '+c.lb+': '+D.n+'. اسحبه لمكانه ثم وصّل أطرافه.')};

/* lab bar */
$('#lbar').addEventListener('click',e=>{const m=e.target.closest('[data-m]');if(m){mode=m.dataset.m;$$('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x===m));pend=null;probe=null;netSet=null;$('#probe').style.display='none';cache.clear();drawComps();drawWires();notify(mode==='probe'?'فاحص الجهد: اضغط على طرفين لقياس الجهد بينهما':mode==='clamp'?'الكلامب: اضغط على أي سلك لقراءة تياره':'وضع التوصيل');return}
 const b=e.target.closest('[data-l]');if(!b)return;const v=b.dataset.l;
 if(v==='undo'){if(!undo.length)return notify('لا يوجد ما يمكن التراجع عنه');redo.push(snap());restore(JSON.parse(undo.pop()));drawComps();drawCtx();persist()}
 else if(v==='redo'){if(!redo.length)return;undo.push(snap());restore(JSON.parse(redo.pop()));drawComps();drawCtx();persist()}
 else if(v==='schem')toggleSchem();else if(v==='fit')fit();
 else if(v==='clear'){if(!comps.length)return;pushUndo();comps=[];wires=[];LM={kind:'free'};gC.innerHTML='';cache.clear();select(null);drawWires();drawCtx();persist();notify('اللوحة فارغة. «تراجع» يعيد ما مسحته.')}
 else if(v==='save')showSheet(`<h3>حفظ الدائرة <button class="x" data-sx>✕</button></h3><form id="svf" class="row"><input class="inp" id="svn" placeholder="اسم الدائرة" maxlength="40" style="flex:1" required><button class="btn p" type="submit">حفظ</button></form><p class="note">تُحفظ في «دوائري»${MODE==='claude'?' وفي حسابك':' على هذا الجهاز'}.</p>`)
 else if(v==='mine')labMine();else if(v==='opts')labOpts();
 else if(v==='help')showSheet(`<h3>طريقة استخدام المختبر <button class="x" data-sx>✕</button></h3><div class="desc" style="color:var(--ink)">• <b>إضافة جهاز:</b> اختر الفئة من الشريط السفلي ثم اضغط على الجهاز.<br>• <b>توصيل:</b> اختر لون السلك، اضغط على برغي الطرف الأول ثم الثاني (أو اسحب بينهما). عند اختيار طرف تتلون كل النقاط الموصولة به كهربائياً.<br>• <b>فاحص الجهد:</b> اضغط طرفين لقراءة الجهد بينهما مباشرة، مثل فاحص الجهد ثنائي القطب.<br>• <b>الكلامب:</b> اضغط على أي سلك لقراءة تياره.<br>• <b>تحريك:</b> اسحب الجهاز من جسمه، واسحب الخلفية لتحريك اللوحة، وقرّب بإصبعين.<br>• <b>تشغيل:</b> اضغط على ذراع القاطع أو المفتاح أو الزر. أزرار التشغيل والإيقاف تعمل طالما إصبعك عليها.<br>• <b>المخطط:</b> رسم دائرة القدرة والتحكم القياسي للدوائر الجاهزة.<br>• <b>الإعدادات:</b> أسلاك بزوايا قائمة، ترقيم الأسلاك، وحركة التيار.<br>• المحاكاة تحسب الجهد والتيار وزاوية الطور، فالقصر وفقد الفاز والتسريب وتيار البدء وانعكاس الدوران تظهر كما في الواقع. أزمنة الفصل الحراري مسرّعة.</div>`)});
document.addEventListener('submit',async e=>{if(e.target.id!=='svf')return;e.preventDefault();const n=$('#svn').value.trim();if(!n)return;const c={id:'k'+Date.now(),name:n,at:Date.now(),data:JSON.stringify({comps,wires,LM:{kind:'free'}})};S.circuits.unshift(c);S.circuits=S.circuits.slice(0,40);save();if(MODE==='claude'&&db)try{await db.doc(`circuits/${uid}/items/${c.id}`).set(c)}catch(err){}select(null);notify('تم حفظ «'+n+'»')});
async function labMine(){if(MODE==='claude'&&db&&!labMine.synced){labMine.synced=1;try{const q=await timeout(db.collection(`circuits/${uid}/items`).get(),8000);q.docs.forEach(d=>{const x=clone(d.data());if(!S.circuits.some(c=>c.id===x.id))S.circuits.push(x)});S.circuits.sort((a,b)=>b.at-a.at);save()}catch(e){}}
 showSheet(`<h3>دوائري المحفوظة <button class="x" data-sx>✕</button></h3>${S.circuits.length?`<ul class="wl">${S.circuits.map(c=>`<li class="row" style="justify-content:space-between"><span><b>${esc(c.name)}</b> <span class="note">${fmtD(c.at)}</span></span><span class="row"><button class="btn p" data-cl="${c.id}">فتح</button><button class="btn" style="color:var(--bad)" data-cd="${c.id}">حذف</button></span></li>`).join('')}</ul>`:'<p class="desc">لا توجد دوائر محفوظة. استخدم «حفظ» من شريط المختبر.</p>'}`)}
function labOpts(){showSheet(`<h3>إعدادات المختبر <button class="x" data-sx>✕</button></h3><div class="ab"><button data-op="wire">${S.wire==='ortho'?'✓ ':''}أسلاك بزوايا قائمة (مثل اللوحات)</button><button data-op="nums">${S.nums?'✓ ':''}ترقيم الأسلاك</button><button data-op="flow">${S.flow?'✓ ':''}عرض حركة التيار</button></div>`)}

/* pointer interaction */
const ptrs=new Map();let drag=null,pinch=null,mom=null;
function rubber(p){if(!pend){gP.innerHTML='';return}const a=tpos(pend);if(!a)return;gP.innerHTML=`<path d="M${a.x} ${a.y}L${p.x} ${p.y}" stroke="${WC[wcol][0]}" stroke-width="4" stroke-dasharray="8 6" fill="none" stroke-linecap="round"/>`}
function setNet(k){if(!k){netSet=null;return}const u=netsOf(comps,wires);const r=u.f(k);netSet=new Set();for(const c of comps)for(const t of DEF[c.type].terms){const kk=c.id+':'+t[0];if(u.f(kk)===r)netSet.add(kk)}}
function wireTo(k){const a=pend;if(k===a){pend=null;setNet(null);cache.clear();drawComps();drawWires();gP.innerHTML='';hideProbe();return}
 if(!wires.some(w=>(w.a===a&&w.b===k)||(w.a===k&&w.b===a))){pushUndo();let n=1;while(wires.some(w=>w.id==='w'+n))n++;wires.push({id:'w'+n,a,b:k,col:wcol});persist();const ca=comps.find(c=>a.startsWith(c.id+':')),cb=comps.find(c=>k.startsWith(c.id+':'));if((ca&&DEF[ca.type].meter)||(cb&&DEF[cb.type].meter))countMeas()}
 pend=null;setNet(null);cache.clear();gP.innerHTML='';hideProbe();drawComps();drawWires()}
function showProbe(txt,cx,cy){const p=$('#probe'),r=$('#stage').getBoundingClientRect();p.textContent=txt;p.style.display='block';p.style.left=Math.max(6,Math.min(r.width-170,cx-r.left-60))+'px';p.style.top=Math.max(6,cy-r.top-70)+'px'}
function hideProbe(){$('#probe').style.display='none'}
function tName(k){const[i,t]=k.split(':');const c=comps.find(x=>x.id===i);if(!c)return t;const tt=DEF[c.type].terms.find(q=>q[0]===t);return (c.lb||'')+' '+(tt&&tt[3]?tt[3]:t)}
function termKey(el){const t=el.closest('[data-t]'),c=el.closest('[data-c]');return t&&c?c.dataset.c+':'+t.dataset.t:null}
svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s:view.s};drag=null;return}
 const tk=termKey(e.target),aEl=e.target.closest('[data-act]'),cEl=e.target.closest('[data-c]'),wEl=e.target.closest('[data-w]');const p=toWorld(e.clientX,e.clientY);
 if(mode==='probe'&&tk){if(!probe||probe.b){probe={a:tk,x:e.clientX,y:e.clientY};showProbe('اختر الطرف الثاني',e.clientX,e.clientY)}else{probe.b=tk;probe.x=e.clientX;probe.y=e.clientY;countMeas()}cache.clear();drawComps();drag={k:'none'};return}
 if(mode==='clamp'&&wEl){probe={w:wEl.dataset.w,x:e.clientX,y:e.clientY};countMeas();drag={k:'none'};return}
 if(tk&&mode==='wire'){if(pend)wireTo(tk);else{pend=tk;setNet(tk);cache.clear();drawComps();drawWires();rubber(p);if(LM.kind!=='fault'&&LASTX){const v=cabs(LASTX.vk(tk));showProbe(`${tName(tk)}: ${fmtV(v)} إلى الأرضي`,e.clientX,e.clientY)}}drag={k:'term',sx:e.clientX,sy:e.clientY};return}
 if(aEl&&cEl){const c=comps.find(x=>x.id===cEl.dataset.c);const D=DEF[c.type];const a=aEl.dataset.act;if(aEl.dataset.mom){D.act(c,a,1);mom={c,a,t:Date.now()}}else{D.act(c,a);persist()}drag={k:'act'};if(!sel||sel.c!==c)select({c});return}
 if(cEl){const c=comps.find(x=>x.id===cEl.dataset.c);drag={k:'comp',c,ox:p.x-c.x,oy:p.y-c.y,sx:e.clientX,sy:e.clientY,moved:false};return}
 if(wEl){drag={k:'wire',w:wires.find(w=>w.id===wEl.dataset.w),sx:e.clientX,sy:e.clientY};return}
 drag={k:'pan',sx:e.clientX,sy:e.clientY,vx:view.x,vy:view.y,moved:false}});
svg.addEventListener('pointermove',e=>{if(ptrs.has(e.pointerId))ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch&&ptrs.size===2){const[a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);zoomAt(pinch.s*d/pinch.d/view.s,(a.x+b.x)/2,(a.y+b.y)/2);return}
 const p=toWorld(e.clientX,e.clientY);if(pend)rubber(p);if(!drag)return;
 if(drag.k==='comp'){if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6)return;if(!drag.moved){pushUndo();drag.moved=true}drag.c.x=Math.round((p.x-drag.ox)/10)*10;drag.c.y=Math.round((p.y-drag.oy)/10)*10;drawComps();drawWires()}
 else if(drag.k==='pan'){const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(Math.hypot(dx,dy)>5)drag.moved=true;view.x=drag.vx-dx/view.s;view.y=drag.vy-dy/view.s;applyView()}});
function up(e){ptrs.delete(e.pointerId);if(pinch){if(ptrs.size<2)pinch=null;drag=null;return}
 if(mom){const m=mom;mom=null;setTimeout(()=>{DEF[m.c.type].act(m.c,m.a,0)},Math.max(0,260-(Date.now()-m.t)))}
 if(!drag)return;const d=drag;drag=null;
 if(d.k==='term'&&pend&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>10){const el=document.elementFromPoint(e.clientX,e.clientY);const k=el&&termKey(el);if(k)wireTo(k)}
 else if(d.k==='comp'){if(d.moved)persist();else select({c:d.c})}
 else if(d.k==='wire'){if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<8)select({w:d.w})}
 else if(d.k==='pan'&&!d.moved){if(pend){pend=null;setNet(null);gP.innerHTML='';hideProbe();cache.clear();drawComps();drawWires()}else if(probe){probe=null;hideProbe();cache.clear();drawComps()}else select(null)}}
svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);

/* sim loop */
let last=performance.now(),flashT=0,ctxT=0;
function loop(){const now=performance.now();const dt=Math.min(0.15,(now-last)/1000);last=now;
 if(S.view==='lab'&&comps.length){let X;try{X=step(dt)}catch(err){console.error(err)}
  if(X&&X.short){flashT=now;$('#flash').classList.add('on')}else if(now-flashT>180)$('#flash').classList.remove('on');
  drawComps();updRd();updFlow(X);
  if(probe&&X){if(probe.b)showProbe(`${tName(probe.a)} ↔ ${tName(probe.b)}:  ${fmtV(cabs(csub(X.vk(probe.a),X.vk(probe.b))))}`,probe.x,probe.y);else if(probe.w)showProbe(`كلامب: ${fmtA(X.wi(probe.w))}`,probe.x,probe.y)}
  if(LM.kind==='fault'&&!LM.done&&now-ctxT>1000){ctxT=now;const t=Math.floor((Date.now()-LM.t0)/1000);const el=$('#ftm');if(el)el.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
  if(now-(loop.sv||0)>4000){loop.sv=now;persist()}}
 setTimeout(loop,70)}

/* ---------- boot ---------- */
applyCfg();header();
const hv=location.hash.slice(1);if(VIEWS.includes(hv))S.view=hv;
connect().finally(()=>{applyCfg();header();if(!S.name)return regView();go(S.view||'home')});
setTimeout(()=>{if(!S.name&&!$('#rf'))regView()},2500);
loop();
}
