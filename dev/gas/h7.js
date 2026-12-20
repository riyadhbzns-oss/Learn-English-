const fs=require('fs');const vm=require('vm');
function Sheet(n){this.d=[];}Sheet.prototype={appendRow(r){this.d.push(r.slice())},getLastRow(){return this.d.length},setFrozenRows(){},clearContents(){this.d=[]},getDataRange(){const s=this;return{getValues:()=>s.d.map(r=>r.slice())}},getRange(r,c,nr,nc){const s=this;return{getValues:()=>s.d.slice(r-1,r-1+nr).map(x=>x.slice(c-1,c-1+nc)),setValues:v=>{v.forEach((row,i)=>{s.d[r-1+i]=s.d[r-1+i]||[];row.forEach((x,j)=>{s.d[r-1+i][c-1+j]=x})})},setValue:x=>{s.d[r-1][c-1]=x}}},deleteRow(i){this.d.splice(i-1,1)}};
const sh={};const mkss=n=>({sh:{},getSheetByName(n){return this.sh[n]},insertSheet(n){return this.sh[n]=new Sheet(n)},getSheets(){return [this.sh.S||(this.sh.S=new Sheet())]},getUrl:()=>'u',getName:()=>'b',getId:()=>'I'});
const ss=mkss();let props={SID:'I'},cache={},trash=0;const files=[];
const folder={getFiles(){let i=0;return{hasNext:()=>i<files.length,next:()=>files[i++]}}};
const ctx={SpreadsheetApp:{openById:()=>ss,create:()=>mkss(),open:()=>mkss()},DriveApp:{getFoldersByName:()=>({hasNext:()=>false}),createFolder:()=>folder,getFilesByName:()=>({hasNext:()=>false}),getFileById:()=>({makeCopy:(n)=>{const f={getUrl:()=>'copy/'+n,getDateCreated:()=>new Date(Date.now()+files.length),setTrashed:()=>trash++};files.push(f);return f}})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})},CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>cache[k]=v,remove:k=>delete cache[k],removeAll:ks=>ks.forEach(k=>delete cache[k])})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},ContentService:{createTextOutput:t=>({t,setMimeType(){return this}}),MimeType:{JSON:1}},Utilities:{sleep:()=>{},formatDate:()=>'2026-12-16',getUuid:()=>Math.random().toString(36).slice(2)+'xxxxxxxxxxxx'},Session:{getScriptTimeZone:()=>'UTC'},Logger:{log:x=>console.log(x)},
 ScriptApp:{getProjectTriggers:()=>[],newTrigger:()=>{const o={timeBased:()=>o,everyWeeks:()=>o,onWeekDay:()=>o,atHour:()=>o,create:()=>1};return o},WeekDay:{FRIDAY:5}},console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8').replace("const ADMIN_KEY = 'CHANGE-ME-123'","const ADMIN_KEY = 'k'"),ctx);
const P=o=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(o)}}).t),G=p=>JSON.parse(ctx.doGet({parameter:p}).t);const now=Date.now();
const ok=(n,c)=>{if(!c){console.log('FAIL',n);process.exitCode=1}};
const o={g:'mem',lv:'easy',s:5,n:'أحمد',c:300,t:40};
ok('send',P({type:'inv',uid:'a',from:'أحمد',to:'مريم  سالم',o,at:now}).ok);
ok('dup',P({type:'inv',uid:'a',from:'أحمد',to:'مريم سالم',o,at:now}).dup==1);
ok('bad to',!P({type:'inv',uid:'a',from:'أحمد',to:'x',o,at:now+1}).ok);
cache={};let L=G({action:'inv',name:'مريم سالم'}).inv;ok('get '+JSON.stringify(L),L.length==1&&L[0].from=='أحمد'&&L[0].o.c==300&&L[0].id);
ok('other name',G({action:'inv',name:'سارة'}).inv.length==0);
P({type:'inv',uid:'b',from:'سارة',to:'مريم سالم',o,at:now-8*864e5});cache={};ok('old hidden',G({action:'inv',name:'مريم سالم'}).inv.length==1);
ok('ver',G({action:'ver'}).ver==5);
console.log(process.exitCode?'h7 failed':'h7 ok');
