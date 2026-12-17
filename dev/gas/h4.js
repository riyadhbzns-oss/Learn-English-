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
console.log('add word',P({type:'content',key:'k',op:'add',t:'word',d:{w:'Laptop',m:'حاسوب محمول',e:'I use my laptop at school.',p:'💻'}}).items.length);
P({type:'content',key:'k',op:'add',t:'sent',d:{en:'This is a teacher sentence for practice.',ar:'جملة',lv:'easy'}});
P({type:'content',key:'k',op:'edit',id:1,d:{w:'Laptop',m:'لابتوب',e:'I use my laptop at school.',p:'💻'}});
P({type:'content',key:'k',op:'hide',id:2,h:1});
console.log('content',JSON.stringify(G({action:'content'}).items));
console.log('no key',P({type:'content',op:'add',t:'word',d:{}}).ok);
P({type:'attempt',uid:'a',name:'أحمد',pct:80,correct:8,total:10,at:now});P({type:'pub',uid:'a',name:'أحمد',nick:'الصقر',pub:1,at:now+1});
console.log('board nick',JSON.stringify(G({action:'board',uid:'a',wk:1}).top));
P({type:'pub',uid:'a',name:'أحمد',nick:'-',pub:1,at:now+2});cache={};console.log('nick cleared',G({action:'board',uid:'a',wk:1}).top[0].name);
console.log('backup',P({type:'backup',key:'k'}).url);for(let i=0;i<9;i++)ctx.backup_();console.log('trashed old',trash);
ctx.setupBackup();
const rs=ss.sh['النتائج'];rs.appendRow([new Date(),'attempt','old','قديم',50,5,10,'','','','','',now-400*864e5,'','','']);
console.log('archived',ctx.archiveOld_(),'remaining rows',rs.d.length-1);
