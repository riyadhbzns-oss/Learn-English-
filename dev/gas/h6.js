const fs=require('fs');const vm=require('vm');
function Sheet(n){this.d=[];}Sheet.prototype={appendRow(r){this.d.push(r.slice())},getLastRow(){return this.d.length},setFrozenRows(){},clearContents(){this.d=[]},getDataRange(){const s=this;return{getValues:()=>s.d.map(r=>r.slice())}},getRange(r,c,nr,nc){const s=this;return{getValues:()=>s.d.slice(r-1,r-1+nr).map(x=>x.slice(c-1,c-1+nc)),setValues:v=>{v.forEach((row,i)=>{s.d[r-1+i]=s.d[r-1+i]||[];row.forEach((x,j)=>{s.d[r-1+i][c-1+j]=x})})},setValue:x=>{s.d[r-1][c-1]=x}}},deleteRow(i){this.d.splice(i-1,1)}};
const sh={};const mkss=n=>({sh:{},getSheetByName(n){return this.sh[n]},insertSheet(n){return this.sh[n]=new Sheet(n)},getSheets(){return [this.sh.S||(this.sh.S=new Sheet())]},getUrl:()=>'u',getName:()=>'b',getId:()=>'I'});
const ss=mkss();let props={SID:'I'},cache={},trash=0;const files=[];
const folder={getFiles(){let i=0;return{hasNext:()=>i<files.length,next:()=>files[i++]}}};
const ctx={SpreadsheetApp:{openById:()=>ss,create:()=>mkss(),open:()=>mkss()},DriveApp:{getFoldersByName:()=>({hasNext:()=>false}),createFolder:()=>folder,getFilesByName:()=>({hasNext:()=>false}),getFileById:()=>({makeCopy:(n)=>{const f={getUrl:()=>'copy/'+n,getDateCreated:()=>new Date(Date.now()+files.length),setTrashed:()=>trash++};files.push(f);return f}})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})},CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>cache[k]=v,remove:k=>delete cache[k],removeAll:ks=>ks.forEach(k=>delete cache[k])})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},ContentService:{createTextOutput:t=>({t,setMimeType(){return this}}),MimeType:{JSON:1}},Utilities:{sleep:()=>{},formatDate:()=>'2026-12-16'},Session:{getScriptTimeZone:()=>'UTC'},Logger:{log:x=>console.log(x)},
 ScriptApp:{getProjectTriggers:()=>[],newTrigger:()=>{const o={timeBased:()=>o,everyWeeks:()=>o,onWeekDay:()=>o,atHour:()=>o,create:()=>1};return o},WeekDay:{FRIDAY:5}},console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8').replace("const ADMIN_KEY = 'CHANGE-ME-123'","const ADMIN_KEY = 'k'"),ctx);
const P=o=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(o)}}).t),G=p=>JSON.parse(ctx.doGet({parameter:p}).t);const now=Date.now();
const ok=(n,c)=>{if(!c){console.log('FAIL',n);process.exitCode=1}};const day=864e5,top=()=>{cache={};return G({action:'board',uid:'a',wk:1})};
P({type:'attempt',uid:'a',name:'ENG',pct:80,correct:8,total:10,at:now});
P({type:'attempt',uid:'a',name:'ENG',pct:80,correct:20,total:25,at:now-60*day});
P({type:'game',uid:'a',name:'ENG',g:'mem',lv:'easy',c:900,pts:9,at:now-40*day});
P({type:'attempt',uid:'b',name:'B',pct:80,correct:15,total:20,at:now-1000});
P({type:'attempt',uid:'c',name:'C',pct:80,correct:30,total:40,at:now-400*day});
P({type:'game',uid:'c',name:'C',g:'mem',lv:'easy',c:900,pts:5,at:now-390*day});
P({type:'pub',uid:'c',name:'C',nick:'صقر',pub:1,at:now-380*day});
const want='ENG:37,صقر:35,B:15',str=b=>b.top.map(x=>x.name+':'+x.pts).join(',');
let b=top();ok('all-time order '+str(b),str(b)==want);ok('total flag',b.total===1);ok('split',b.top[0].t==28&&b.top[0].g==9);
ok('archive count',ctx.archiveOld_()==2);ok('after archive '+str(top()),str(top())==want);
ok('archive again',ctx.archiveOld_()==0&&str(top())==want);
P({type:'attempt',uid:'c',name:'C',pct:80,correct:10,total:10,at:now+5});ok('adds to balance '+str(top()),str(top())=='صقر:45,ENG:37,B:15');
P({type:'deluser',key:'k',uid:'c',mode:'reset'});ok('reset clears test points '+str(top()),str(top())=='ENG:37,B:15,صقر:5');
P({type:'deluser',key:'k',uid:'c',mode:'delete'});ok('delete removes '+str(top()),str(top())=='ENG:37,B:15');
const rs=ss.sh['النتائج'],ap=rs.appendRow;rs.appendRow=()=>{throw new Error('x')};const g={type:'game',uid:'b',name:'B',g:'mem',lv:'easy',c:100,pts:3,at:now+9};
try{P(g)}catch(e){}rs.appendRow=ap;P(g);P(g);ok('resend after failure counted once '+str(top()),str(top())=='ENG:37,B:18');
console.log(process.exitCode?'h6 failed':'h6 ok');
