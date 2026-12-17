const fs=require('fs');const vm=require('vm');
const sheets={};let props={},cache={};
function Sheet(n){this.n=n;this.d=[];}
Sheet.prototype={appendRow(r){this.d.push(r.slice())},getLastRow(){return this.d.length},setFrozenRows(){},
 getDataRange(){const s=this;return{getValues:()=>s.d.map(r=>r.slice())}},
 getRange(r,c,nr,nc){const s=this;return{getValues:()=>s.d.slice(r-1,r-1+nr).map(x=>x.slice(c-1,c-1+nc)),setValues:v=>{v.forEach((row,i)=>row.forEach((x,j)=>{s.d[r-1+i][c-1+j]=x}))},setValue:x=>{s.d[r-1][c-1]=x}}},
 deleteRow(i){this.d.splice(i-1,1)}};
const ss={getSheetByName:n=>sheets[n],insertSheet:n=>(sheets[n]=new Sheet(n)),getUrl:()=>'url',getName:()=>'book',getId:()=>'ID1'};
const ctx={SpreadsheetApp:{openById:()=>ss,create:()=>ss},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})},
 CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>cache[k]=v,remove:k=>delete cache[k]})},
 LockService:{getScriptLock:()=>({tryLock:()=>true,waitLock:()=>{},releaseLock:()=>{}})},
 ContentService:{createTextOutput:t=>({t,setMimeType(){return this}}),MimeType:{JSON:1}},
 Utilities:{sleep:()=>{},formatDate:()=>'2026-12-14'},Session:{getScriptTimeZone:()=>'UTC'},Logger:{log:()=>{}},console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8').replace("const ADMIN_KEY = 'CHANGE-ME-123'","const ADMIN_KEY = 'k1'"),ctx);
const P=o=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(o)}}).t),G=p=>JSON.parse(ctx.doGet({parameter:p}).t);
const now=Date.now();let t0=Date.now();
for(let i=0;i<300;i++)P({type:'attempt',uid:'u'+(i%40),name:'n'+(i%40),pct:80,correct:8,total:10,at:now+i});const before=sheets['النتائج'].d.length;P({type:'attempt',uid:'u1',name:'n1',pct:80,correct:8,total:10,at:now+1});console.log('dup ignored',sheets['النتائج'].d.length==before);
console.log('300 attempts ms',Date.now()-t0);
console.log('bad attempt',P({type:'attempt',uid:'x',pct:500}).ok,P({type:'hack',uid:'x'}).ok);
t0=Date.now();const b1=G({action:'board',uid:'u3'});const t1=Date.now()-t0;t0=Date.now();const b2=G({action:'board',uid:'u5'});
console.log('board',b1.ok,b1.top.length,b1.me,'first ms',t1,'cached ms',Date.now()-t0,b2.me);
P({type:'sync',uid:'u3',name:'أحمد',data:JSON.stringify({k:{1:1},h:[{}],gender:'m'})});
console.log('find',JSON.stringify(G({action:'find',name:'احمد'}).items));
console.log('cfg save',P({type:'config',key:'k1',cfg:{title:'T'}}).ok,'get',G({action:'config'}).cfg.title,'cached',G({action:'config'}).cfg.title);
P({type:'config',key:'k1',cfg:{title:'T2'}});console.log('after change',G({action:'config'}).cfg.title);
for(let i=0;i<10;i++)G({action:'list',key:'wrong'});
console.log('locked after 10 wrong:',G({action:'list',key:'k1'}).error,'| cache',cache.badkey);
cache={};console.log('after unlock list ok',G({action:'list',key:'k1'}).ok,G({action:'list',key:'k1'}).rows.length);
console.log('restore',G({action:'restore',uid:'u3'}).ok,'ver',G({action:'ver'}).ok);
