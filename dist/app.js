const $ = id => document.getElementById(id);
const icons = {
 laundry:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 8h16m-12-2h1"/><circle cx="12" cy="14" r="4"/>',
 more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 review:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 15v-3m4 3V8m4 7v-5"/>',
 todos:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
 trips:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
 notes:'<path d="M4 5h6a3 3 0 0 1 2 2 3 3 0 0 1 2-2h6v14h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4zM12 7v13M7 9h2m6 0h2M7 13h2m6 0h2"/>',
 exams:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 8h6M9 12h6m-6 4 2 2 4-4"/>',
 home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 classes:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
 work:'<path d="M7 3h7l4 4v14H6V3h1zm7 0v5h4M9 12h6m-6 4h6"/>',
 career:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12c5 4 13 4 18 0m-9 1v3"/>',
 money:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M21 10h-7a3 3 0 0 0 0 6h7m-6-3h1"/>',
 food:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 10h14M8 6v1m0 6v3"/>'
};
const icon = key => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg>';
const labels = {home:'总览',classes:'我的课表',notes:'课程',work:'作业与 DDL',exams:'考试',todos:'待办事项',career:'职业规划',money:'财务管理',food:'厨房库存',laundry:'洗衣房',trips:'旅行足迹',review:'本月回顾'};
const singular = {todos:'待办事项',trips:'旅行记录',classes:'课程',notes:'课程资料夹','note-category':'分类',work:'作业',career:'职业准备任务',money:'收支记录',food:'食材',exams:'考试',goal:'职业目标',budget:'月预算',balance:'余额基准',tabula:'导入课程',profile:'个人设置','timetable-subscription':'课表订阅'};
const days=['周一','周二','周三','周四','周五','周六','周日'];
const defaultTimeZone='Europe/London';
const preferredZones=[
 ['Europe/London','英国 · London'],['Europe/Paris','中欧 · Paris'],['Asia/Shanghai','中国 · Shanghai'],
 ['Asia/Hong_Kong','香港 · Hong Kong'],['Asia/Singapore','新加坡 · Singapore'],['Asia/Tokyo','日本 · Tokyo'],
 ['Asia/Seoul','韩国 · Seoul'],['Asia/Kolkata','印度 · Kolkata'],['Australia/Sydney','澳大利亚 · Sydney'],
 ['Pacific/Auckland','新西兰 · Auckland'],['America/New_York','北美东部 · New York'],
 ['America/Chicago','北美中部 · Chicago'],['America/Denver','北美山地 · Denver'],
 ['America/Los_Angeles','北美太平洋 · Los Angeles'],['America/Toronto','加拿大东部 · Toronto'],['UTC','UTC']
];
const zoneLabels=new Map(preferredZones);
const dateFormatters=new Map();
function formatterFor(zone){
 if(!dateFormatters.has(zone))dateFormatters.set(zone,new Intl.DateTimeFormat('en-GB',{
  timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
 }));
 return dateFormatters.get(zone);
}
function zonedParts(instant,zone){
 const parts=Object.fromEntries(formatterFor(zone).formatToParts(instant).map(({type,value})=>[type,value]));
 return {due:parts.year+'-'+parts.month+'-'+parts.day,dueTime:parts.hour+':'+parts.minute,seconds:parts.second};
}
function validTimeZone(zone){
 if(typeof zone!=='string'||!zone||zone.length>100)return false;
 try{formatterFor(zone);return true;}catch{return false;}
}
function timeZoneChoices(){
 const device=Intl.DateTimeFormat().resolvedOptions().timeZone;
 const list=new Map(preferredZones);
 if(device&&!list.has(device))list.set(device,'设备时区 · '+device);
 const current=data.profile?.timeZone;
 if(validTimeZone(current)&&!list.has(current))list.set(current,current);
 for(const zone of Intl.supportedValuesOf?.('timeZone')??[])if(!list.has(zone))list.set(zone,zone.replaceAll('_',' '));
 return [...list];
}
const journalTimeZone=()=>validTimeZone(data.profile?.timeZone)?data.profile.timeZone:defaultTimeZone;
const timeZoneLabel=()=>zoneLabels.get(journalTimeZone())??journalTimeZone();
let today=new Date();
let date=zonedParts(today,defaultTimeZone).due;
const shiftDate=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const shift=n=>shiftDate(date,n);
let weekday=(todayDay(date)+6)%7;
function todayDay(day){return new Date(day+'T12:00:00Z').getUTCDay();}
const seed = {
 classes:[
 {id:'c1',name:'概率论',code:'示例课程',day:weekday,start:'09:00',end:'10:00',place:'数学楼 · 讲座'},
 {id:'c2',name:'线性代数',code:'示例课程',day:weekday,start:'11:00',end:'12:00',place:'数学楼 · 习题课'},
 {id:'c3',name:'统计学导论',code:'示例课程',day:weekday,start:'14:00',end:'15:00',place:'机房 · 实践课'}
 ],
 work:[
 {id:'w1',name:'概率论习题集',course:'c1',due:shift(2),progress:65},
 {id:'w2',name:'线性代数周作业',course:'c2',due:shift(4),progress:30},
 {id:'w3',name:'统计实践报告',course:'c3',due:shift(8),progress:15}
 ],
 goal:'探索数据分析与精算方向',
 career:[
 {id:'p1',name:'更新英文简历',due:shift(10),progress:75},
 {id:'p2',name:'完成 Python 数据分析项目',due:shift(20),progress:45},
 {id:'p3',name:'整理春季实习申请清单',due:shift(25),progress:30}
 ],
 budget:500,
 money:[
 {id:'m1',name:'超市采购',amount:48.5,kind:'支出',category:'食品',due:date},
 {id:'m2',name:'本月交通',amount:35,kind:'支出',category:'交通',due:date},
 {id:'m3',name:'生活费',amount:500,kind:'收入',category:'生活费',due:date}
 ],
 food:[
 {id:'f1',name:'燕麦奶',amount:1,unit:'盒',place:'冷藏',due:shift(1)},
 {id:'f2',name:'菠菜',amount:1,unit:'袋',place:'冷藏',due:shift(3)},
 {id:'f3',name:'意大利面',amount:2,unit:'包',place:'橱柜',due:shift(90)}
 ],
 exams:[],
 notes:[],
 trips:[],
 todos:[],
 demo:true
};
const emptyJournal=()=>({classes:[],work:[],career:[],money:[],food:[],exams:[],notes:[],trips:[],todos:[],goal:'',budget:0,demo:false});
const scope=document.querySelector('meta[name="journal-account"]').content;
const canMigrate=document.querySelector('meta[name="journal-legacy-owner"]').content==='true';
const legacyKey='warwick-journal-v1';
const key=legacyKey+':'+scope;
let data=emptyJournal();
let revision=0;
let ready=false;
let saving=false;
let reading=false;
let accountRemovalState=null;
const journalHeaders={'X-Journal-Scope':scope};
function localJournal(){
 try{return JSON.parse(localStorage.getItem(key) || (canMigrate?localStorage.getItem(legacyKey):null));}
 catch{return null;}
}
function syncStatus(message){$('syncStatus').textContent=t(message);}
function markSynced(){
 delete $('syncStatus').dataset.readFailed;
 const time=new Intl.DateTimeFormat(appLanguage(),{timeZone:journalTimeZone(),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format();
 syncStatus(t('已同步')+' · '+time);
}
function normalizeJournal(record){
 if(!record)return emptyJournal();
 return {...record,exams:record.exams??[],notes:record.notes??[],trips:record.trips??[],todos:record.todos??[]};
}
async function readJournal(){
 if(reading || saving || $('dialog').open)return;
 reading=true;
 try{
  const response=await fetch('/api/journal',{headers:journalHeaders,cache:'no-store'});
  if(response.status===401||response.status===403){location.reload();return;}
  if(response.status===410){
   const result=await response.json();
   renderAccountRemoval(result.error==='cleanup_pending'?'pending':'completed');
   return;
  }
  if(!response.ok)throw Error('unavailable');
  const remote=await response.json();
  if(!ready && !remote.revision){
   const existing=localJournal();
   if(existing){
    const result=await writeJournal(existing,0);
    if(result.status===409)return;
    if(!result.ok)throw Error('migration failed');
    remote.revision=(await result.json()).revision;
    remote.data=existing;
   }
  }
  if(!saving && ! $('dialog').open && (!ready || remote.revision>revision)){
   data=normalizeJournal(remote.data);
   revision=remote.revision;
   ready=true;
   $('add').disabled=false;
   $('settings').disabled=false;
   try{if(canMigrate && data && remote.data && localStorage.getItem(legacyKey)===JSON.stringify(remote.data))localStorage.removeItem(legacyKey);}catch{}
   render();
   markSynced();
  }else if(!saving&&!$('dialog').open&&$('syncStatus').dataset.readFailed==='true'){
   markSynced();
  }
  if(page==='money'&&!bankStatus)loadBankPanel({auto:true});
  const next=withCourseFolders(data);
  if(ready && next!==data && !saving && !$('dialog').open)await persist(next);
  if(document.visibilityState==='visible')refreshTimetable({automatic:true});
 }catch{
  if(!saving){
   $('syncStatus').dataset.readFailed='true';
   syncStatus('暂时无法同步，连接恢复后会重试');
  }
  if(!ready)$('content').textContent='暂时无法读取云端记录，正在等待重试。';
 }finally{reading=false;}
}
function writeJournal(next,expectedRevision,subscriptionUrl){
 return fetch('/api/journal',{
  method:'PUT',headers:{...journalHeaders,'Content-Type':'application/json'},
  body:JSON.stringify({revision:expectedRevision,data:next,subscriptionUrl})
 });
}
window.addEventListener('pageshow',event=>{if(event.persisted)readJournal();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')readJournal();});
setInterval(()=>{if(document.visibilityState==='visible')readJournal();},15000);
const params=()=>location.hash.slice(1);
let page=Object.hasOwn(labels,params()) ? params() : 'home';
let editing;
let weekOffset=0;
const legacyTabulaId=x=>JSON.stringify([x.date,x.start,x.end,x.name,x.place]);
const tabulaId=x=>x.id??legacyTabulaId(x);
function tabulaCourses(){
 const changes=data.tabulaChanges??{};
 return (data.tabula??[]).flatMap(x=>{
  const id=tabulaId(x);
  const change=Object.hasOwn(changes,id)?changes[id]:changes[legacyTabulaId(x)];
  return change===null?[]:[{...x,...change,id}];
 });
}
function calendarEvents(text){
 const unfolded=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'');
 if(!/^BEGIN:VCALENDAR$/m.test(unfolded) || !/^END:VCALENDAR$/m.test(unfolded))throw Error('这不是有效的 .ics 日历文件。');
 return Array.from(unfolded.matchAll(/^BEGIN:VEVENT\n([\s\S]*?)^END:VEVENT$/gm),match=>{
  const props=Object.create(null);
  for(const line of match[1].split('\n')){
   const colon=line.indexOf(':');
   if(colon<0)continue;
   const [key,...parameters]=line.slice(0,colon).split(';');
   props[key.toUpperCase()]={value:line.slice(colon+1),parameters};
  }
  return props;
 });
}
const decodeCalendar=value=>(value??'').replace(/\\([nN,;\\])/g,(_,c)=>c.toLowerCase()==='n'?' ':c);
function importTimetable(text,mode='import'){
 const source=/^PRODID[^:]*:.*Tabula/im.test(text)?'Tabula':'calendar';
 const events=new Map();
 const skippedEvents=[];
 for(const event of calendarEvents(text)){
  const name=decodeCalendar(event.SUMMARY?.value).trim();
  const start=calendarDateTime(event.DTSTART);
  const end=calendarDateTime(event.DTEND);
  let reason='';
  if(event.STATUS?.value==='CANCELLED')reason='日历已取消此事件';
  else if(event.RRULE||event.RDATE||event['RECURRENCE-ID'])reason='含重复规则或重复事件例外';
  else if(!name)reason='缺少课程名称';
  else if(!start?.dueTime||!end?.dueTime)reason='缺少可识别的开始或结束时间';
  else if(end.instant<=start.instant||
   (start.due!==end.due&&!(shiftDate(start.due,1)===end.due&&end.dueTime<start.dueTime)))reason='开始或结束时间范围无效';
  const place=decodeCalendar(event.LOCATION?.value);
  const id=event.UID?.value?'uid:'+event.UID.value:undefined;
  if(!reason){
   const entry={id,date:start.due,start:start.dueTime,end:end.dueTime,name,place,code:source==='Tabula'?'Tabula':'日历',source,imported:true};
   const key=tabulaId(entry);
   if(events.has(key))reason='文件内有相同的事件标识';
   else events.set(key,entry);
  }
  if(reason)skippedEvents.push({id,name:name||'未命名事件',when:start?[start.due,start.dueTime].filter(Boolean).join(' '):event.DTSTART?.value?.match(/^([0-9]{4})([0-9]{2})([0-9]{2})(?:T|$)/)?.slice(1).join('-')||'日期无法识别',reason});
 }
 if(!events.size&&mode!=='preview'&&(mode!=='refresh'||skippedEvents.some(item=>item.reason!=='日历已取消此事件'))){
  throw Error('没有可导入的课程。请选择含开始和结束时间的单次日历事件。');
 }
 return {events:[...events.values()],skipped:skippedEvents.length,skippedEvents};
}
function calendarDateTime(start){
 const stamp=/^([0-9]{4})([0-9]{2})([0-9]{2})(?:T([0-9]{2})([0-9]{2})([0-9]{2})(Z)?)?$/.exec(start?.value??'');
 if(!stamp)return null;
 const [,y,m,d,h,min,sec,z]=stamp;
 const due=y+'-'+m+'-'+d;
 const dueTime=h?h+':'+min:'';
 const wall=due+'T'+(h?dueTime+':'+sec:'00:00:00');
 const value=Date.parse(wall+'Z');
 if(!Number.isFinite(value)||new Date(value).toISOString().slice(0,19)!==wall)return null;
 if(!h)return {due,dueTime};
 const zone=start.parameters.find(part=>/^TZID=/i.test(part))?.slice(5).replace(/^"|"$/g,'');
 const target=journalTimeZone();
 if(!zone&&!z)return {due,dueTime,instant:value};
 if(z||['UTC','Etc/UTC','GMT'].includes(zone))return {...zonedParts(value,target),instant:value};
 if(!validTimeZone(zone))return null;
 // Sample both sides of possible daylight-saving transitions, then match the exact wall time.
 const candidates=[value-86400000,value+86400000].map(probe=>{
  const part=zonedParts(probe,zone);
  return value-(Date.parse(part.due+'T'+part.dueTime+':'+part.seconds+'Z')-probe);
 }).sort((a,b)=>a-b);
 const instant=candidates.find(candidate=>{
  const part=zonedParts(candidate,zone);
  return part.due+'T'+part.dueTime+':'+part.seconds===wall;
 });
 if(instant===undefined)return null;
 return {...zonedParts(instant,target),instant};
}
function moodleAssignments(text){
 const assignments=new Map();
 let skipped=0;
 for(const event of calendarEvents(text)){
  if(event.STATUS?.value==='CANCELLED')continue;
  const uid=event.UID?.value;
  const name=decodeCalendar(event.SUMMARY?.value).trim();
  const start=calendarDateTime(event.DTSTART);
  if(!uid || !name || !start || event.RRULE){skipped++;continue;}
  const {due,dueTime}=start;
  const courseName=decodeCalendar(event['X-MOODLE-COURSE']?.value || event.CATEGORIES?.value);
  const type=event['X-MOODLE-EVENTTYPE']?.value?.toLowerCase();
  const module=event['X-MOODLE-MODULENAME']?.value?.toLowerCase();
  const likelyDue=(module==='assign' && (type==='due'||!type)) || /\bis due\b|\bdue date\b|\bdeadline\b|截止/i.test(name);
  assignments.set(uid,{moodleUid:uid,name,due,dueTime,courseName,likelyDue});
 }
 return {items:[...assignments.values()].sort((a,b)=>workKey(a).localeCompare(workKey(b))),skipped};
}
function csvRows(text){
 const rows=[];
 let row=[], field='', quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){
   if(quoted && text[i+1]==='"'){field+='"';i++;}
   else if(quoted || !field)quoted=!quoted;
   else throw Error('CSV 引号格式有误');
  }else if(!quoted && (c===',' || c==='\n' || c==='\r')){
   row.push(field.trim());
   field='';
   if(c!==','){
    if(c==='\r' && text[i+1]==='\n')i++;
    if(row.some(Boolean))rows.push(row);
    row=[];
   }
  }else field+=c;
 }
 if(quoted)throw Error('CSV 引号未闭合');
 row.push(field.trim());
 if(row.some(Boolean))rows.push(row);
 return rows;
}
function bankDate(value){
 const uk=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(value);
 const iso=/^\d{4}-\d{2}-\d{2}$/.test(value)?value:uk?
  (uk[3].length===2?'20':'')+uk[3]+'-'+uk[2].padStart(2,'0')+'-'+uk[1].padStart(2,'0'):'';
 const time=new Date(iso+'T00:00:00Z');
 return Number.isFinite(+time) && time.toISOString().slice(0,10)===iso?iso:'';
}
function bankPence(value){
 const raw=value.replace(/^(?:GBP\s*|£)/i,'').trim().replace(/^\((.*)\)$/,'-$1');
 const match=/^([+-]?)(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?\s*(CR|DR)?$/i.exec(raw);
 if(!match)return NaN;
 const pence=Number(match[2].replaceAll(',',''))*100+Number((match[3]??'').padEnd(2,'0'));
 return Number.isSafeInteger(pence)?pence*(match[4]?.toUpperCase()==='DR'||match[1]==='-'?-1:1):NaN;
}
function bankTransactions(text){
 const rows=csvRows(text.replace(/^\uFEFF/,''));
 if(!rows.length)throw Error('CSV 文件为空');
 const aliases=[
  ['date','transactiondate','bookingdate','postingdate'],
  ['description','transactiondescription','transactiondetails','details','narrative','payee','merchant','name'],
  ['amount','transactionamount','amountgbp','value'],
  ['debit','debitamount','paidout','paidoutgbp','moneyout','withdrawal'],
  ['credit','creditamount','paidin','paidingbp','moneyin','deposit'],
  ['currency','currencycode']
 ];
 const header=rows[0].map(value=>value.toLowerCase().replace(/[^a-z]/g,''));
 const hasHeader=!bankDate(rows[0][0]);
 const [dateCol,nameCol,amount,debit,credit,currency]=hasHeader?
  aliases.map(names=>header.findIndex(value=>names.includes(value))):[0,1,2,-1,-1,-1];
 if(dateCol<0 || nameCol<0 || (amount<0 && debit<0 && credit<0))throw Error('未识别 CSV 列，请选用汇丰交易列表下载的 CSV');
 const counts=new Map();
 const known=new Set(data.money.map(x=>x.bankKey));
 const items=[];
 let skipped=0,duplicates=0;
 for(const row of rows.slice(hasHeader?1:0)){
  const due=bankDate(row[dateCol]??'');
  const name=row[nameCol];
  const out=row[debit]?bankPence(row[debit]):0;
  const incoming=row[credit]?bankPence(row[credit]):0;
  const pence=amount>=0?bankPence(row[amount]??''):Math.abs(incoming)-Math.abs(out);
  if(!due || !name || !Number.isSafeInteger(pence) || !pence ||
   (!hasHeader && row.length!==3) || (row[currency] && row[currency].toUpperCase()!=='GBP')){
   skipped++;
   continue;
  }
  const fingerprint=JSON.stringify([due,name,pence]);
  const ordinal=(counts.get(fingerprint)??0)+1;
  counts.set(fingerprint,ordinal);
  const bankKey=JSON.stringify([fingerprint,ordinal]);
  if(known.has(bankKey)){duplicates++;continue;}
  items.push({name,due,amount:Math.abs(pence)/100,kind:pence<0?'支出':'收入',category:'其他',bankKey});
 }
 return {items,skipped,duplicates};
}
function examImport(text,isCsv){
 let rows;
 if(isCsv){
  const [header,...records]=csvRows(text.replace(/^\uFEFF/,''));
  const names=header?.map(name=>name.toLowerCase().replace(/[\s_-]/g,''))??[];
  const find=(...options)=>names.findIndex(name=>options.includes(name));
  const title=find('name','title','exam','examname','course','考试','考试名称','科目');
  const day=find('date','examdate','日期','考试日期');
  const time=find('time','start','starttime','examtime','时间','考试时间','开始时间');
  const location=find('location','venue','room','地点','考场');
  if([title,day,time].includes(-1))throw Error('CSV 需要考试名称、日期和开始时间三列');
  rows=records.map(row=>{
   const due=bankDate(row[day]??'');
   const clock=/^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(row[time]??'');
   return {name:row[title],due,dueTime:clock?clock[1].padStart(2,'0')+':'+clock[2]:'',place:row[location]??''};
  });
 }else{
  rows=calendarEvents(text).filter(event=>event.STATUS?.value!=='CANCELLED').map(event=>({
   ...(event.RRULE?null:calendarDateTime(event.DTSTART)),name:decodeCalendar(event.SUMMARY?.value).trim(),
   place:decodeCalendar(event.LOCATION?.value),examUid:event.UID?.value
  }));
 }
 const known=new Set(data.exams.map(examKey));
 let skipped=0,duplicates=0;
 const items=[];
 for(const row of rows){
  if(!row.name||!row.due||!row.dueTime){skipped++;continue;}
  const key=examKey(row);
  if(known.has(key)){duplicates++;continue;}
  known.add(key);
  items.push(row);
 }
 return {items:sortWork(items),skipped,duplicates};
}
const examKey=x=>x.examUid?'uid:'+x.examUid:JSON.stringify([x.name,x.due,x.dueTime]);
const workKey=x=>x.due+'T'+(x.dueTime||'23:59');
const sortWork=items=>[...items].sort((a,b)=>workKey(a).localeCompare(workKey(b)));
const shownDue=x=>x.due+(x.dueTime?' '+x.dueTime+' · '+timeZoneLabel():'');
const categoryKey=name=>name.trim().toLowerCase();
function legacyNotePath(file){
 const group=file.group||'其他';
 const key=categoryKey(group);
 if(key==='lecture'||key==='chapter')return ['Notes',key==='lecture'?'Lecture':'Chapter'];
 if(key==='notes')return ['Notes',file.subgroup==='Chapter'?'Chapter':'Lecture'];
 return [group];
}
function courseCategoryTree(course,sourceFiles=noteFiles){
 const categories=new Map((course.categoryTree??[]).map(node=>[node.id,node]));
 const hidden=new Set((course.hiddenCategories??[]).map(categoryKey));
 const files=new Map();
 function includeLegacy(path){
  let parentId=null;
  for(const [index,name] of path.entries()){
   const id='legacy:'+JSON.stringify(path.slice(0,index+1).map(categoryKey));
   if(!categories.has(id))categories.set(id,{id,parentId,name,archived:index===0&&hidden.has(categoryKey(name))});
   parentId=id;
  }
  return parentId;
 }
 for(const name of [...(course.categories??[]),...(course.hiddenCategories??[])])includeLegacy([name]);
 for(const file of sourceFiles??[]){
  const id=file.categoryId&&categories.has(file.categoryId)?file.categoryId:includeLegacy(legacyNotePath(file));
  if(!files.has(id))files.set(id,[]);
  files.get(id).push(file);
 }
 return {categories:[...categories.values()],files};
}
const normalizedCourseName=name=>String(name??'').trim().replace(/\s+/g,' ').toLowerCase();
const normalizedCourseCode=code=>String(code??'').trim().toUpperCase();
function timetableModules(journal){
 const modules=[];
 for(const event of journal.tabula??[]){
  const match=/^([A-Z]{2,5}\d{3,}[A-Z]?)\s+(.+)$/i.exec(event.name??'');
  if(!match){
   if(event.source==='calendar'&&event.name?.trim())modules.push({name:event.name.trim(),code:''});
   continue;
  }
  const code=match[1].toUpperCase();
  const activity=new RegExp('\\s+'+code+'[A-Z0-9]*(?=\\s|$)','i');
  const name=match[2].split(activity)[0].replace(/\s+/g,' ').trim();
  if(name)modules.push({name,code});
 }
 for(const course of journal.classes){
  if(course.code==='示例课程'&&!course.kept)continue;
  const name=String(course.name??'').trim();
  const code=course.code==='示例课程'?'':normalizedCourseCode(course.code);
  if(name)modules.push({name,code});
 }
 return modules;
}
const courseTermKey=term=>String(term??'').normalize('NFKC').trim().toLowerCase();
function isPastCourse(course,current=data.currentCourseTerm){
 return Boolean(course.pastTerm||current&&course.term&&courseTermKey(course.term)!==courseTermKey(current));
}
function withCourseFolders(journal){
 const folders=[...journal.notes];
 let changed=false;
 for(const module of timetableModules(journal)){
  const name=normalizedCourseName(module.name);
  const source=module.code?'code:'+module.code:'name:'+name;
  const matchesModule=folder=>{
   const code=normalizedCourseCode(folder.code);
   return folder.timetableKey===source||(module.code&&module.code===code)||
    ((!module.code||!code)&&normalizedCourseName(folder.name)===name);
  };
  const current=folders.findIndex(folder=>matchesModule(folder)&&!folder.archived&&!isPastCourse(folder,journal.currentCourseTerm??""));
  const match=current<0?folders.findIndex(matchesModule):current;
  if(match<0){
   folders.push({...module,id:crypto.randomUUID(),timetableKey:source,term:journal.currentCourseTerm??'',kept:true});
   changed=true;
  }else if(!folders[match].timetableKey||(!folders[match].timetableKey.startsWith('code:')&&module.code)){
   folders[match]={...folders[match],timetableKey:source};
   changed=true;
  }
 }
 return changed?{...journal,notes:folders}:journal;
}
let selectedCourse='';
let noteFiles=null;
let noteSearch='';
const noteFileCache=new Map();
let notesNeedRender=false;
let notesError='';
let notesRequest=0;
let uploadingNote=false;
const notePath=(course,id='')=>'/api/notes/'+encodeURIComponent(course)+(id?'/'+encodeURIComponent(id):'');
const courseForNotes=()=>data.notes.find(course=>course.id===selectedCourse&&!course.archived);
const expandedNoteGroups=new Set();
const noteGroupKey=(course,category)=>JSON.stringify([course,category]);
function noteDisclosure(course,category,files,children,content){
 const key=noteGroupKey(course,category.id);
 const label=[noteFiles?files.length+' 份文件':'',children.length?children.length+' 个子分类':''].filter(Boolean).join(' · ');
 return '<details class="note-group note-disclosure" data-note-disclosure="'+esc(key)+'"'+(expandedNoteGroups.has(key)?' open':'')+'><summary><h3>'+esc(category.name)+'</h3><span>'+label+'</span></summary>'+content+'</details>';
}
document.addEventListener('toggle',event=>{
 const details=event.target;
 const key=details.dataset?.noteDisclosure;
 if(!key||!details.isConnected)return;
 if(details.open){
  expandedNoteGroups.add(key);
  if(details.children.length===1){
   const course=courseForNotes();
   const [courseId,nodeId]=JSON.parse(key);
   if(course?.id===courseId)details.insertAdjacentHTML('beforeend',courseCategoryMarkup(course,nodeId));
  }
 }else expandedNoteGroups.delete(key);
},true);
function visibleCategoryPaths(categories){
 const children=new Map();
 for(const category of categories){
  if(category.archived)continue;
  if(!children.has(category.parentId))children.set(category.parentId,[]);
  children.get(category.parentId).push(category);
 }
 const paths=new Map();
 function walk(parent,names){
  for(const child of children.get(parent)??[]){
   const path=[...names,child.name];
   paths.set(child.id,path.join(' / '));
   walk(child.id,path);
  }
 }
 walk(null,[]);
 return paths;
}
const normalizeFilename=value=>value.normalize('NFKC').toLocaleLowerCase();
function noteSearchMarkup(course,categories,files){
 const needle=normalizeFilename(noteSearch.trim());
 const paths=visibleCategoryPaths(categories);
 const matches=[];
 for(const [categoryId,label] of paths){
  for(const file of files.get(categoryId)??[]){
   if(normalizeFilename(file.name).includes(needle))matches.push({...file,categoryPath:label});
  }
 }
 matches.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
 if(!noteFiles)return notesError?empty(notesError)+'<button class="link" data-note-refresh>重试</button>':empty('正在读取文件…');
 return '<p class="hint" role="status">找到 '+matches.length+' 份文件</p>'+(matches.length?noteFileRows(course,matches,true):empty('没有找到匹配的文件名。'));
}
let pastCoursesOpen=false;
let pastSearchQuery='';
let pastSearchResult=null;
let pastSearchController;
function courseFolderCard(course){
 return '<button class="note-folder" data-note-course="'+esc(course.id)+'"><span class="tile">'+icon('notes')+'</span><span><strong>'+esc(course.name)+'</strong><small>'+
  esc([course.code,course.term,course.timetableKey?'来自课表':''].filter(Boolean).join(' · '))+'</small></span></button>';
}
function pastFilesMarkup(){
 const result=pastSearchResult;
 if(!result)return '';
 if(result.loading)return '<p class="hint" role="status">正在搜索往期讲义…</p>';
 const pastIds=new Set(data.notes.filter(course=>!course.archived&&isPastCourse(course)).map(course=>course.id));
 const matches=result.matches.filter(match=>pastIds.has(match.courseId));
 return '<p class="hint" role="status">找到 '+matches.length+' 份文件'+(result.failures?'，'+result.failures+' 门课程暂时无法读取，可重试。':'。')+'</p>'+
  (matches.length?matches.slice(0,80).map(file=>{
   const preview=/[.](pdf|png|jpe?g|txt)$/i.test(file.name)?'<a class="link" href="'+esc(notePath(file.courseId,file.id))+'?view=1" target="_blank" rel="noopener">预览</a>':'';
   return '<div class="assignment-row past-file-match"><span class="row-label"><strong>'+esc(file.name)+'</strong><small>'+
    esc([file.course,file.term,file.path].filter(Boolean).join(' · '))+'</small></span><div class="note-file-actions">'+preview+
    '<button class="link" data-note-course="'+esc(file.courseId)+'" data-note-search-file="'+esc(file.name)+'">打开课程</button></div></div>';
  }).join('')+(matches.length>80?'<p class="hint">显示前 80 份，可增加关键词缩小范围。</p>':''):empty('没有找到匹配的文件名。'));
}
function matchingPastFiles(course,sourceFiles,needle){
 const {categories,files}=courseCategoryTree(course,sourceFiles);
 const matches=[];
 for(const [categoryId,path] of visibleCategoryPaths(categories)){
  for(const file of files.get(categoryId)??[]){
   if(normalizeFilename(file.name).includes(needle))matches.push({id:file.id,name:file.name,courseId:course.id,course:course.name,term:course.term,path});
  }
 }
 return matches;
}
async function searchPastCourses(){
 pastSearchQuery=$('pastCourseSearch').value;
 const query=pastSearchQuery.trim();
 pastSearchController?.abort();
 if(!query){
  pastSearchResult=null;
  $('pastCourseResults').innerHTML=empty('请输入要找的文件名。');
  return;
 }
 const controller=new AbortController();
 pastSearchController=controller;
 const courses=data.notes.filter(course=>!course.archived&&isPastCourse(course));
 pastSearchResult={loading:true};
 $('pastCourseResults').innerHTML=pastFilesMarkup();
 const matches=[];
 let failures=0;
 for(let index=0;index<courses.length&&!controller.signal.aborted;index+=4){
  await Promise.all(courses.slice(index,index+4).map(async course=>{
   try{
    const response=await fetch(notePath(course.id),{headers:journalHeaders,cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error('File list unavailable');
    const {files}=await response.json();
    matches.push(...matchingPastFiles(course,files,normalizeFilename(query)));
   }catch{if(!controller.signal.aborted)failures++;}
  }));
 }
 if(controller.signal.aborted)return;
 matches.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})||a.course.localeCompare(b.course));
 pastSearchResult={matches,failures};
 if($('pastCourseResults'))$('pastCourseResults').innerHTML=pastFilesMarkup();
}
function pastCourseMarkup(courses){
 if(!courses.length)return '';
 const terms=new Map();
 for(const course of courses){
  const term=course.term||'未标学期';
  if(!terms.has(term))terms.set(term,[]);
  terms.get(term).push(course);
 }
 return '<details class="past-courses" id="pastCourses"'+(pastCoursesOpen?' open':'')+'><summary>往期课程（'+courses.length+'）</summary>'+
  '<div class="past-course-search"><label>搜索往期文件<input id="pastCourseSearch" type="search" maxlength="160" value="'+esc(pastSearchQuery)+'" placeholder="输入文件名关键词"></label>'+
  '<button type="button" class="link" data-search-past-courses>搜索</button></div><div id="pastCourseResults">'+pastFilesMarkup()+'</div>'+
  [...terms].map(([term,folders])=>'<h3>'+esc(term)+'</h3><div class="notes-courses">'+folders.map(courseFolderCard).join('')+'</div>').join('')+'</details>';
}
function notesPanel(){
 const course=courseForNotes();
 if(!course){
  const folders=ordered(data.notes.filter(x=>!x.archived),'name');
  const archived=ordered(data.notes.filter(x=>x.archived),'name');
  const term=data.currentCourseTerm;
  const active=folders.filter(folder=>!isPastCourse(folder));
  const priority=active.filter(folder=>!term||courseTermKey(folder.term)===courseTermKey(term));
  const unassigned=term?active.filter(folder=>!folder.term):[];
  const removed=archived.length?'<details class="notes-archived"><summary>已移除的资料夹（'+archived.length+'）</summary>'+archived.map(x=>'<div class="assignment-row"><span class="row-label">'+esc(x.name)+'</span><button class="link" data-restore-folder="'+esc(x.id)+'">恢复</button></div>').join('')+'</details>':'';
  return '<div class="panel-head"><h2>本学期课程'+(term?' · '+esc(term):'')+'</h2><button type="button" class="link" data-current-course-term>设置本学期</button></div>'+
   (priority.length?'<div class="notes-courses">'+priority.map(courseFolderCard).join('')+'</div>':empty('本学期还没有课程资料夹。'))+
   (unassigned.length?'<h3>未标学期</h3><div class="notes-courses">'+unassigned.map(courseFolderCard).join('')+'</div>':'')+
   pastCourseMarkup(folders.filter(folder=>isPastCourse(folder)))+removed;
 }
 const past=isPastCourse(course);
 const heading='<button class="link notes-back" data-notes-back>返回课程列表</button><div class="panel-head notes-heading"><div><h2>'+esc(course.name)+'</h2>'+
  (course.term||past?'<p class="hint">'+esc([course.term,past?'往期课程':''].filter(Boolean).join(' · '))+'</p>':'')+
  '</div><div><button class="link" data-course-term-toggle="'+esc(course.id)+'">'+(past?'移回本学期':'归入往期')+'</button>'+
  '<button class="link" data-edit="notes" data-id="'+esc(course.id)+'">课程设置</button><button class="primary" data-add-note-category>＋ 添加分类</button></div></div>';
 const search='<label class="note-search">搜索文件名<input type="search" id="noteSearch" value="'+esc(noteSearch)+'" maxlength="160"></label>';
 return heading+search+'<div id="courseCategories">'+courseCategoryMarkup(course)+'</div>';
}
function courseCategoryMarkup(course,parent){
 const {categories,files}=courseCategoryTree(course);
 if(!parent&&noteSearch.trim())return noteSearchMarkup(course,categories,files);
 const byParent=new Map();
 for(const node of categories){
  if(node.archived)continue;
  if(!byParent.has(node.parentId))byParent.set(node.parentId,[]);
  byParent.get(node.parentId).push(node);
 }
 function renderChildren(nodeId){
  const id=esc(nodeId);
  const children=byParent.get(nodeId)??[];
  const items=files.get(nodeId)??[];
  const actions='<div class="note-disclosure-actions"><button class="link" data-note-add-child="'+id+'">＋ 子分类</button><button class="link" data-note-upload="'+id+'">上传</button><button class="link delete" data-hide-category="'+id+'">移除</button></div>';
  const nested=children.length?'<div class="notes-subgroup">'+children.map(renderNode).join('')+'</div>':'';
  const pending=!noteFiles&&!notesError?empty('正在读取文件…'):'';
  return actions+pending+noteFileRows(course,items)+nested;
 }
 function renderNode(node){
  const children=byParent.get(node.id)??[];
  const items=files.get(node.id)??[];
  const content=expandedNoteGroups.has(noteGroupKey(course.id,node.id))?renderChildren(node.id):'';
  return noteDisclosure(course.id,node,items,children,content);
 }
 if(parent)return renderChildren(parent);
 const sections=(byParent.get(null)??[]).map(renderNode).join('');
 const archived=categories.filter(x=>x.archived);
 const removed=archived.length?'<details class="notes-archived"><summary>已移除的分类（'+archived.length+'）</summary>'+archived.map(node=>'<div class="assignment-row"><span class="row-label">'+esc(node.name)+'</span><button class="link" data-restore-category="'+esc(node.id)+'">恢复</button></div>').join('')+'</details>':'';
 const problem=notesError?'<div class="panel-head">'+empty(notesError)+'<button class="link" data-note-refresh>重试</button></div>':'';
 return (sections||empty('点「添加分类」开始整理。'))+removed+problem;
}
function updateCourseCategories(){
 const course=courseForNotes();
 const region=$('courseCategories');
 if(!course||!region||page!=='notes')return;
 if($('dialog').open){notesNeedRender=true;return;}
 notesNeedRender=false;
 const disclosure=document.activeElement?.closest('summary')?.parentElement?.dataset?.noteDisclosure;
 region.innerHTML=courseCategoryMarkup(course);
 if(disclosure){
  [...region.querySelectorAll('[data-note-disclosure]')].find(el=>el.dataset.noteDisclosure===disclosure)?.querySelector('summary')?.focus({preventScroll:true});
 }
}

function noteFileRows(course,files,searching=false){
 const orderedFiles=searching?files:[...files].sort((a,b)=>(a.unit||'').localeCompare(b.unit||'',undefined,{numeric:true})||a.name.localeCompare(b.name,undefined,{numeric:true}));
 return orderedFiles.map(file=>{
  const canPreview=/\.(pdf|png|jpe?g|txt)$/i.test(file.name);
  const actionLabel=canPreview?'<a class="link" href="'+esc(notePath(course.id,file.id))+'?view=1" target="_blank" rel="noopener" aria-label="预览 '+esc(file.name)+'">预览</a>':'';
  return '<div class="assignment-row note-file"><span class="row-label"><strong>'+esc(file.name)+'</strong><small>'+esc([file.categoryPath,file.unit,(file.size/1024).toFixed(0)+' KB'].filter(Boolean).join(' · '))+'</small></span><div class="note-file-actions">'+actionLabel+'<button class="link" data-note-download="'+esc(file.id)+'" aria-label="下载 '+esc(file.name)+'">下载</button><button class="link" data-note-move="'+esc(file.id)+'" aria-label="移动 '+esc(file.name)+'">移动</button><button class="link delete" data-note-delete="'+esc(file.id)+'" aria-label="删除 '+esc(file.name)+'">'+t('删除')+'</button></div></div>';
 }).join('');
}
function saveCategoryTree(course,categoryTree,message){
 const notes=data.notes.map(x=>x.id===course.id?{...x,categoryTree}:x);
 return persist({...data,notes},message);
}
async function setCategoryRemoved(id,removed){
 const course=courseForNotes();
 if(!course)return;
 const {categories}=courseCategoryTree(course);
 const category=categories.find(node=>node.id===id);
 if(!category)return;
 if(removed&&!confirm('移除「'+category.name+'」？之后可恢复它和其中的子分类与文件。'))return;
 await saveCategoryTree(course,categories.map(node=>node.id===id?{...node,archived:removed}:node),removed?'分类已移除':'分类已恢复');
}
async function refreshNotes(){
 const course=selectedCourse;
 if(page!=='notes'||!courseForNotes())return;
 const request=++notesRequest;
 try{
  const response=await fetch(notePath(course),{headers:journalHeaders,cache:'no-store'});
  if(response.status===401||response.status===403){location.reload();return;}
  if(!response.ok)throw Error();
  const {files}=await response.json();
  if(request!==notesRequest||selectedCourse!==course)return;
  noteFileCache.set(course,files);
  const changed=notesError||JSON.stringify(noteFiles)!==JSON.stringify(files);
  noteFiles=files;
  notesError='';
  if(changed)updateCourseCategories();
 }catch{
  if(request!==notesRequest)return;
  notesError='暂时无法读取资料。';
  updateCourseCategories();
 }
}
async function showNoteUpload(id){
 const course=courseForNotes();
 if(!course)return;
 const {categories}=courseCategoryTree(course);
 const category=categories.find(node=>node.id===id&&!node.archived);
 if(!category)return;
 if(!course.categoryTree?.some(node=>node.id===id)){
  if(!await saveCategoryTree(course,categories))return;
  if(courseForNotes()?.id!==course.id)return;
 }
 editing={type:'note-upload',course:course.id,category,uploadId:crypto.randomUUID()};
 $('formTitle').textContent='上传到 '+category.name;
 $('fields').innerHTML='<label>选择文件<input name="file" type="file" accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg" required></label><p class="hint">支持 PDF、Word、PowerPoint、TXT 和图片，单个文件最多 15 MB。</p>'+
  '<label>编号或小标题（可选）<input name="unit" maxlength="60"></label>';
 $('remove').hidden=true;
 saveButton.textContent='上传';
 actions.hidden=false;
 $('dialog').showModal();
}
async function uploadNote(values,options){
 if(uploadingNote)return;
 const file=values.get('file');
 if(!file?.size||file.size>15*1024*1024){
  $('formSyncError').textContent='请选择一个不超过 15 MB 的文件。';
  return;
 }

 values.set('uploadId',options.uploadId);
 values.set('categoryId',options.category.id);
 values.set('group',options.category.name);
 uploadingNote=true;
 saveButton.disabled=true;
 $('formSyncError').textContent='正在上传…';
 try{
  const response=await fetch(notePath(options.course),{method:'POST',headers:journalHeaders,body:values});
  if(response.status===401||response.status===403){location.reload();return;}
  if(!response.ok){
   const message=response.status===415?'此文件类型暂不支持。':response.status===413?'文件超过 15 MB。':'上传失败，请重试。';
   throw Error(message);
  }
  expandedNoteGroups.add(noteGroupKey(options.course,options.category.id));
  $('dialog').close();
  toast('资料已上传');
  await refreshNotes();
 }catch(error){$('formSyncError').textContent=error.message||'上传失败，请重试。';}
 finally{uploadingNote=false;saveButton.disabled=false;}
}
function showNoteMove(fileId){
 const course=courseForNotes();
 const file=noteFiles?.find(item=>item.id===fileId);
 if(!course||!file)return;
 const {categories,files}=courseCategoryTree(course);
 const source=[...files].find(([,items])=>items.some(item=>item.id===fileId))?.[0];
 const paths=visibleCategoryPaths(categories);
 const destinations=[...paths].filter(([id])=>id!==source);
 if(!destinations.length){toast('请先添加一个目标分类');return;}
 editing={type:'note-move',course:course.id,fileId,source};
 $('formTitle').textContent='移动文件';
 $('fields').innerHTML='<p class="hint">'+esc(file.name)+(paths.has(source)?' · 当前分类 '+esc(paths.get(source)):'')+'</p>'+
  control(['categoryId','目标分类',{choices:[['','请选择目标分类'],...destinations]}],null);
 $('remove').hidden=true;
 saveButton.textContent='移动';
 actions.hidden=false;
 $('dialog').showModal();
}
async function moveNote(values,options){
 if(saveButton.disabled)return;
 const course=courseForNotes();
 if(course?.id!==options.course)return;
 const categoryId=String(values.get('categoryId')??'');
 const {categories}=courseCategoryTree(course);
 if(!visibleCategoryPaths(categories).has(categoryId)||categoryId===options.source){
  $('formSyncError').textContent='请选择另一个目标分类。';
  return;
 }
 saveButton.disabled=true;
 $('formSyncError').textContent='正在移动…';
 try{
  if(categories.length!==(course.categoryTree??[]).length&&!await saveCategoryTree(course,categories))return;
  const response=await fetch(notePath(course.id,options.fileId),{
   method:'PATCH',headers:{...journalHeaders,'Content-Type':'application/json'},body:JSON.stringify({categoryId})
  });
  if(response.status===401||response.status===403){location.reload();return;}
  if(!response.ok){
   $('formSyncError').textContent=response.status===404?'文件已移除或不可用。':'移动失败，请刷新后重试。';
   return;
  }
  if(courseForNotes()?.id===course.id){
   notesRequest++;
   noteFiles=(noteFiles??[]).map(file=>file.id===options.fileId?{...file,categoryId}:file);
   noteFileCache.set(course.id,noteFiles);
   const byId=new Map(categories.map(node=>[node.id,node]));
   for(let id=categoryId;id;id=byId.get(id)?.parentId)expandedNoteGroups.add(noteGroupKey(course.id,id));
  }
  $('dialog').close();
  updateCourseCategories();
  toast('文件已移动');
  await refreshNotes();
 }catch{$('formSyncError').textContent='移动失败，请检查网络后重试。';}
 finally{saveButton.disabled=false;}
}
function openCurrentCourseTerm(){
 editing={type:'current-course-term'};
 $('formTitle').textContent='设置本学期';
 $('formSyncError').textContent='';
 $('fields').innerHTML='<label>本学期名称<input name="term" maxlength="60" value="'+esc(data.currentCourseTerm??'')+'" placeholder="例如：2026–27 春季"></label>'+
  '<p class="hint">带有其他学期标签的课程会归入往期；已存在的课程可在「课程设置」中补上学期名称。</p>';
 $('remove').hidden=true;
 saveButton.textContent='保存学期';
 saveButton.disabled=false;
 actions.hidden=false;
 $('dialog').showModal();
}
async function saveCurrentCourseTerm(values,edit){
 if(saveButton.disabled)return;
 const term=String(values.get('term')??'').trim();
 if(term.length>60){$('formSyncError').textContent='学期名称最多 60 个字符。';return;}
 saveButton.disabled=true;
 try{
  if(await persist({...data,currentCourseTerm:term},'本学期已更新')&&editing===edit&&$('dialog').open)$('dialog').close();
 }finally{if(editing===edit)saveButton.disabled=false;}
}
async function toggleCourseTerm(id,button){
 const course=data.notes.find(item=>item.id===id&&!item.archived);
 if(!course)return;
 const past=isPastCourse(course);
 const notes=data.notes.map(item=>item.id===id?{...item,pastTerm:!past,term:past?(data.currentCourseTerm??''):item.term}:item);
 button.disabled=true;
 if(await persist({...data,notes},past?'已移回本学期':'已归入往期课程')){
  if(!past)pastCoursesOpen=true;
  [...document.querySelectorAll('[data-course-term-toggle]')].find(next=>next.dataset.courseTermToggle===id)?.focus({preventScroll:true});
 }else button.disabled=false;
}
async function setCourseArchived(id,archived){
 const folder=data.notes.find(x=>x.id===id);
 if(!folder||Boolean(folder.archived)===archived)return;
 if(archived&&!confirm('从课程列表移除「'+folder.name+'」？其中的资料可以随资料夹一起恢复。'))return;
 const notes=data.notes.map(x=>x.id===id?{...x,archived}:x);
 if(await persist({...data,notes},archived?'资料夹已移除':'资料夹已恢复')){
  if(archived&&selectedCourse===id)selectedCourse='';
  $('dialog').close();
  render();
 }
}
async function actOnNote(id,remove){
 const path=notePath(selectedCourse,id);
 const file=noteFiles?.find(x=>x.id===id);
 if(!file||(remove&&!confirm('删除「'+file.name+'」？')))return;
 try{
  const response=await fetch(path,{method:remove?'DELETE':'GET',headers:journalHeaders});
  if(response.status===401||response.status===403){location.reload();return;}
  if(!response.ok)throw Error();
  if(remove){
   toast('资料已删除');
   await refreshNotes();
   return;
  }
  const url=URL.createObjectURL(await response.blob());
  const link=document.createElement('a');
  link.href=url;link.download=file.name;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
 }catch{toast(remove?'删除失败，请重试':'下载失败，请重试');}
}
const repeatLabels={once:'不重复',daily:'每天',weekly:'每周',yearly:'每年'};
function occursOn(course,target,day){
 if(!course.date)return Number(course.day)===day;
 if(target<course.date)return false;
 switch(course.repeat){
  case 'daily': return true;
  case 'weekly': return (Date.parse(target)-Date.parse(course.date))%(7*86400000)===0;
  case 'yearly': return target.slice(5)===course.date.slice(5);
  default: return target===course.date;
 }
}
const isExampleCourse=x=>!x.kept&&seed.classes.some(sample=>sample.id===x.id);
function courseRecords(){
 return [...data.classes.filter(x=>!data.tabula||!isExampleCourse(x)),...tabulaCourses()];
}
function classesFor(offset){
 const target=shift(offset);
 const day=((weekday+offset)%7+7)%7;
 return ordered(courseRecords().filter(x=>occursOn(x,target,day)).map(x=>({...x,occurrence:target})),'start');
}
const courseStateLabels={upcoming:'未开始',active:'正在上课',finished:'已结束'};
function courseState(day,start,end,clock){
 if(clock<day+'T'+start)return 'upcoming';
 const endDay=end<start?shiftDate(day,1):day;
 return clock<endDay+'T'+end?'active':'finished';
}
function journalClock(now=today){const {due,dueTime}=zonedParts(now,journalTimeZone());return due+'T'+dueTime;}
function currentWeekSnapshot(now){
 const zone=journalTimeZone();
 const generated=zonedParts(now,zone);
 const monday=-((todayDay(generated.due)+6)%7);
 const blocks=days.map((label,index)=>{
  const offset=monday+index;
  const date=shiftDate(generated.due,offset);
  return {label,date,courses:classesFor(offset)};
 });
 const updatedAt=Number(data.timetableSubscription?.updatedAt);
 const synced=updatedAt>0&&Number.isFinite(updatedAt)?zonedParts(updatedAt,zone):null;
 const showingPrevious=synced&&Number(lastSubscriptionFailure?.at)>updatedAt;
 return {blocks,zone,generated,synced,showingPrevious};
}
function wrapImageText(context,text,width){
 const lines=[];
 let line='';
 for(const word of String(text).match(/\S+\s*|\s+/g)??[]){
  if(context.measureText(line+word.trimEnd()).width<=width){line+=word;continue;}
  if(line.trim())lines.push(line.trim());
  line='';
  if(context.measureText(word.trimEnd()).width<=width){line=word;continue;}
  for(const character of word){
   if(line&&context.measureText(line+character).width>width){lines.push(line.trim());line='';}
   line+=character;
  }
 }
 if(line.trim())lines.push(line.trim());
 return lines;
}
function drawWeekImage(canvas,snapshot){
 const width=540,padding=24,contentWidth=width-2*padding;
 const context=canvas.getContext('2d');
 if(!context)throw Error('Canvas unavailable');
 const {blocks,generated,zone,synced,showingPrevious}=snapshot;
 const painters=[];
 const font=(size,weight=400)=>weight+' '+size+'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
 let y=30;
 function text(value,{size=16,weight=400,color='#302333',inset=0,lineHeight=size+6,space=0}={}){
  const style=font(size,weight);
  context.font=style;
  const lines=wrapImageText(context,value,contentWidth-inset);
  for(const line of lines){
   const top=y;
   painters.push(ctx=>{ctx.font=style;ctx.fillStyle=color;ctx.fillText(line,padding+inset,top);});
   y+=lineHeight;
  }
  y+=space;
 }
 function rule(color){
  const top=y;
  painters.push(ctx=>{ctx.fillStyle=color;ctx.fillRect(padding,top,contentWidth,1);});
  y+=10;
 }
 text('本周课表',{size:36,weight:750,color:'#520051',space:5});
 text(blocks[0].date+' 至 '+blocks.at(-1).date,{size:18,color:'#655369',space:17});
 for(const block of blocks){
  rule('#d9c5e0');
  text(block.label+' · '+block.date,{size:19,weight:700,color:'#520051',space:5});
  if(!block.courses.length)text('无课程',{size:15,color:'#655369',space:10});
  for(const course of block.courses){
   text(course.start+'–'+course.end,{size:17,weight:700,color:'#520051',inset:8});
   text(course.name,{size:18,weight:650,inset:8});
   text('地点：'+(course.place||'未提供'),{size:16,color:'#655369',inset:8,space:9});
  }
 }
 y+=8;
 rule('#d9c5e0');
 text('生成时间：'+generated.due+' '+generated.dueTime,{size:14,weight:650,color:'#655369'});
 text('时区：'+zone,{size:14,color:'#655369'});
 if(synced)text('上次成功同步：'+synced.due+' '+synced.dueTime,{size:14,color:'#655369'});
 if(showingPrevious)text('最近检查失败，图片使用上次成功同步的课表。',{size:14,color:'#762c39'});
 const height=y+24;
 const scale=Math.min(2,4096/height);
 canvas.width=Math.round(width*scale);
 canvas.height=Math.ceil(height*scale);
 context.setTransform(scale,0,0,scale,0,0);
 context.textBaseline='top';
 context.fillStyle='#fcf8fd';
 context.fillRect(0,0,width,height);
 context.fillStyle='#520051';
 context.fillRect(0,0,width,7);
 for(const paint of painters)paint(context);
}
let weekImageUrl;
function openWeekImage(){
 const now=new Date();
 setToday(now);
 const snapshot=currentWeekSnapshot(now);
 const edit={type:'week-image'};
 editing=edit;
 $('formTitle').textContent='下载本周课表';
 $('formSyncError').textContent='';
 $('fields').innerHTML='<p class="hint" role="status">正在生成课表图片…</p>';
 $('remove').hidden=true;
 actions.hidden=true;
 $('dialog').showModal();
 try{
  const canvas=document.createElement('canvas');
  drawWeekImage(canvas,snapshot);
  canvas.toBlob(blob=>{
   if(editing!==edit||!$('dialog').open)return;
   if(!blob){$('fields').textContent='没能生成图片，请重试。';return;}
   weekImageUrl=URL.createObjectURL(blob);
   const file='本周课表-'+snapshot.blocks[0].date+'.png';
   $('fields').innerHTML='<div class="week-image-actions"><a class="primary" href="'+esc(weekImageUrl)+'" download="'+esc(file)+'">保存 PNG 图片</a></div>'+
    '<p class="hint">下载后可离线查看。手机也可以长按图片保存。</p>'+
    '<img class="week-image-preview" src="'+esc(weekImageUrl)+'" alt="本周课表预览，含每天的课程时间、教室及生成时间">';
  },'image/png');
 }catch{$('fields').textContent='没能生成图片，请重试。';}
}
function nextCourseDate(course,clock){
 const [clockDate,clockTime]=clock.split('T');
 const minimum=course.start>clockTime?clockDate:shiftDate(clockDate,1);
 if(!course.date){
  const weekday=(todayDay(minimum)+6)%7;
  return shiftDate(minimum,(Number(course.day)-weekday+7)%7);
 }
 const first=course.date>minimum?course.date:minimum;
 switch(course.repeat){
  case 'daily':return first;
  case 'weekly':{
   const elapsed=(Date.parse(first)-Date.parse(course.date))/86400000;
   return shiftDate(first,(7-elapsed%7)%7);
  }
  case 'yearly':{
   const monthDay=course.date.slice(5);
   const firstYear=Number(first.slice(0,4));
   for(let year=firstYear;year<=firstYear+8;year++){
    const candidate=year+'-'+monthDay;
    if(candidate>=first&&shiftDate(candidate,0)===candidate)return candidate;
   }
   return null;
  }
  default:return course.date>=minimum?course.date:null;
 }
}
function upcomingCourse(clock){
 let upcoming=null;
 let startsAt='';
 for(const course of courseRecords()){
  if(isExampleCourse(course))continue;
  const day=nextCourseDate(course,clock);
  if(!day)continue;
  const candidate=day+'T'+course.start;
  if(!upcoming||candidate<startsAt){
   upcoming={...course,occurrence:day};
   startsAt=candidate;
  }
 }
 return upcoming;
}
function upcomingCourseMarkup(){
 const course=upcomingCourse(journalClock());
 const title='<h2>'+icon('classes')+'Upcoming Course</h2>';
 if(!course)return title+empty('暂无即将开始的课程。');
 const day=course.occurrence;
 const label=day===date?'今天':day===shift(1)?'明天':day+' '+days[(todayDay(day)+6)%7];
 const week=Math.floor((weekday+delta(day))/7);
 return '<div class="panel-head">'+title+'<button class="link" data-go="classes" data-upcoming-week="'+week+'">查看课表</button></div>'+
  '<h3>'+esc(course.name)+'</h3><p>'+esc([label,course.start+'–'+course.end+' · '+timeZoneLabel(),course.place].filter(Boolean).join(' · '))+'</p>';
}
function agendaCountdown(item){
 const daysLeft=delta(item.due);
 if(daysLeft>0)return daysLeft+' 天后';
 if(!item.dueTime)return '今天';
 const value=item.due.replaceAll('-','')+'T'+item.dueTime.replace(':','')+'00';
 const start=calendarDateTime({value,parameters:['TZID='+journalTimeZone()]});
 const minutes=start?Math.ceil((start.instant-Number(today))/60000):Math.ceil((Date.parse(workKey(item)+'Z')-Date.parse(journalClock()+'Z'))/60000);
 if(minutes<=0)return item.type==='work'?'已到截止时间':'现在开始';
 const hours=Math.floor(minutes/60);
 return hours?('剩 '+hours+' 小时'+(minutes%60?' '+minutes%60+' 分钟':'')):('剩 '+minutes+' 分钟');
}
const studyReminderRules={work:{days:1,label:'截止前一天'},exams:{days:7,label:'考试前一周'}};
const shownStudyReminders=new Set();
function studyReminders(now=today){
 const clock=journalClock(now);
 return sortWork(Object.entries(studyReminderRules).flatMap(([type,{days,label}])=>data[type].flatMap(item=>{
  if(!item.remind||(type==='work'&&workIsSubmitted(item))||!/^\d{4}-\d{2}-\d{2}$/.test(item.due??''))return [];
  const trigger=shiftDate(item.due,-days)+'T'+(item.dueTime||'09:00');
  const deadline=item.dueTime?workKey(item):shiftDate(item.due,1)+'T00:00';
  return clock>=trigger&&clock<deadline?[{...item,type,label,trigger}]:[];
 })));
}
function notifyStudyReminders(now){
 const due=studyReminders(now).filter(item=>{
  const key=JSON.stringify([item.type,item.id,item.trigger]);
  if(shownStudyReminders.has(key))return false;
  shownStudyReminders.add(key);
  return true;
 });
 if(due.length)toast('学习提醒：'+due[0].name+(due.length>1?'等 '+due.length+' 项':'')+' · '+due[0].label);
}
function reminderToggle(item){
 const active=Boolean(item.remind);
 const {label}=studyReminderRules[item.type];
 return '<button type="button" class="link reminder-toggle" data-remind-type="'+item.type+'" data-remind-id="'+esc(item.id)+'" aria-pressed="'+active+'" aria-label="'+(active?'关闭':'开启')+esc(item.name)+'的提醒，'+label+'">'+icon('bell')+'<span>提醒</span></button>';
}
function studyCalendarButton(type,item){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(item.due??''))return '';
 return '<button type="button" class="link study-calendar-button" data-study-calendar="'+type+'" data-study-id="'+esc(item.id)+
  '" aria-label="将 '+esc(item.name)+' 添加到手机日历" title="添加到手机日历">'+icon('classes')+'</button>';
}
const icalText=value=>String(value??'').replace(/[\\;,]/g,'\\$&').replace(/\r\n?|\n/g,'\\n').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,'');
const icalDate=day=>day.replaceAll('-','');
const icalInstant=value=>new Date(value).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function foldCalendarLine(line){
 const encoder=new TextEncoder();
 let output='',length=0;
 for(const character of line){
  const bytes=encoder.encode(character).length;
  if(length+bytes>75){output+='\r\n ';length=1;}
  output+=character;
  length+=bytes;
 }
 return output;
}
function studyCalendarFile(type,item,zone,now=new Date()){
 const rule=studyReminderRules[type];
 if(!rule||!/^\d{4}-\d{2}-\d{2}$/.test(item.due??'')||!calendarDateTime({value:icalDate(item.due),parameters:[]}))return null;
 const dateStamp=icalDate(item.due);
 const timed=item.dueTime&&calendarDateTime({value:dateStamp+'T'+item.dueTime.replace(':','')+'00',parameters:['TZID='+zone]});
 if(item.dueTime&&!timed)return null;
 const title=(type==='exams'?'考试 · ':'作业截止 · ')+item.name;
 const description=type==='exams'?item.subject:coursework(item);
 const trigger=timed?'-P'+rule.days+'D':rule.days===1?'-PT15H':'-P'+(rule.days-1)+'DT15H';
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Study Journal//Study reminders//ZH-CN','CALSCALE:GREGORIAN',
  'BEGIN:VEVENT','UID:'+encodeURIComponent(type+'-'+item.id)+'@study-journal','DTSTAMP:'+icalInstant(now),
  timed?'DTSTART:'+icalInstant(timed.instant):'DTSTART;VALUE=DATE:'+dateStamp,
  'SUMMARY:'+icalText(title),...(description?['DESCRIPTION:'+icalText(description)]:[]),
  ...(item.place?['LOCATION:'+icalText(item.place)]:[]),
  'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:'+trigger,'DESCRIPTION:'+icalText(title),'END:VALARM','END:VEVENT','END:VCALENDAR'
 ].map(foldCalendarLine).join('\r\n')+'\r\n';
}
function openStudyCalendar(type,id){
 if(!Object.hasOwn(studyReminderRules,type))return;
 const item=data[type].find(record=>record.id===id);
 if(!item)return;
 const file=studyCalendarFile(type,item,journalTimeZone());
 editing={type:'study-calendar',file};
 $('formTitle').textContent='添加到手机日历';
 $('formSyncError').textContent='';
 const {label,days}=studyReminderRules[type];
 const reminderDate=file?shiftDate(item.due,-days)+'T'+(item.dueTime||'09:00'):'';
 const pastReminder=reminderDate&&reminderDate<journalClock(new Date());
 const summary=[item.name,shownDue(item),item.place].filter(Boolean).map(esc).join(' · ');
 $('fields').innerHTML='<p><strong>'+summary+'</strong></p>'+
  (file?'<p class="hint">建议提醒时间：'+label+(item.dueTime?'':' 09:00（全天事项）')+'。导入后请在日历里确认提醒已启用。</p>'+
   (pastReminder?'<p class="hint">原定提醒时间已过。导入后，可以在系统日历中改设提醒。</p>':'')+
   '<button type="button" class="primary" data-download-study-calendar>下载日历文件（.ics）</button>'+
   '<details class="calendar-guide"><summary>怎么导入手机日历？</summary><ol>'+
   '<li><strong>iPhone</strong>：打开下载的 .ics，若预览提供「添加」或「全部添加」，选择你常用的日历。若无导入入口，可在 Mac 的日历中导入到与 iPhone 同步的 iCloud 日历。</li>'+
   '<li><strong>Android</strong>：用可导入 .ics 的日历打开文件。若用 Google 日历，可在电脑网页版的「设置 → 导入和导出」导入到手机同步的日历。</li>'+
   '<li>打开刚导入的事项，核对日期、时间和提醒。若日历未保留文件里的提醒，可在事项中手动添加。提醒由系统日历发送，请保持其通知开启。</li></ol>'+
   '<p>这是一次性导入。日后若有改期，请在系统日历里同步修改。</p></details>':
   '<p class="hint">无法识别日期或时间。请先编辑该事项，检查日期和个人设置里的时区。</p>');
 $('remove').hidden=true;
 actions.hidden=true;
 $('dialog').showModal();
}
function downloadStudyCalendar(){
 if(editing?.type!=='study-calendar'||!editing.file)return;
 downloadCalendarFile(editing.file,'留学手册-日历提醒.ics');
}
function downloadCalendarFile(file,filename){
 const url=URL.createObjectURL(new Blob([file],{type:'text/calendar;charset=utf-8'}));
 const link=document.createElement('a');
 link.href=url;
 link.download=filename;
 $('dialog').append(link);
 link.click();
 link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const todoRepeatLabels={none:'不重复',weekly:'每周',monthly:'每月'};
function nextTodoDue(item){
 if(item.repeat==='weekly')return shiftDate(item.due,7);
 if(item.repeat!=='monthly')return '';
 const month=new Date(item.due.slice(0,7)+'-01T12:00:00Z');
 month.setUTCMonth(month.getUTCMonth()+1);
 const nextMonth=month.toISOString().slice(0,7);
 month.setUTCMonth(month.getUTCMonth()+1,0);
 const day=Math.min(item.repeatDay||Number(item.due.slice(-2)),month.getUTCDate());
 return nextMonth+'-'+String(day).padStart(2,'0');
}
function saveTodoOccurrence(items,item,previous){
 const {completedAt,...fields}=item;
 item=fields;
 if(item.done){
  delete item.followUp;
  item.completedAt=previous?.done?previous.completedAt:new Date().toISOString();
 }
 let next;
 if(item.done&&!previous?.done&&!item.nextCreated&&item.due){
  const due=nextTodoDue(item);
  if(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(due)){
   item={...item,nextCreated:true};
   const {nextCreated,templateKey,completedAt,todayPlan,...fields}=item;
   next={...fields,id:crypto.randomUUID(),due,done:false};
  }
 }
 const todos=previous?items.map(old=>old.id===item.id?item:old):[...items,item];
 if(next)todos.push(next);
 return {todos,next};
}
const isShoppingTodo=item=>Boolean(item.shopping||item.shoppingFoodId);
const pendingShoppingFor=id=>data.todos.some(item=>!item.done&&item.shoppingFoodId===id);
let openShoppingOnNavigation=false;
function focusShoppingList(){
 const heading=$('shoppingListHeading');
 if(!heading)return;
 heading.focus({preventScroll:true});
 heading.scrollIntoView({block:'start'});
}
function openShoppingList(){
 if(page==='todos')focusShoppingList();
 else{
  openShoppingOnNavigation=true;
  location.hash='todos';
 }
}
async function addFoodToShopping(id,button){
 const item=data.food.find(food=>food.id===id);
 if(!item||pendingShoppingFor(id))return;
 button.disabled=true;
 const todo={id:crypto.randomUUID(),name:item.name,category:'生活',due:'',details:'',done:false,repeat:'none',
  shopping:true,shoppingFoodId:id,kept:true};
 if(await persist({...data,todos:[...data.todos,todo]},'已加入购物清单')){
  [...document.querySelectorAll('[data-shopping-food-link]')].find(next=>next.dataset.shoppingFoodLink===id)?.focus({preventScroll:true});
 }else button.disabled=false;
}
const todoWaiting=(item,day=date)=>Boolean(!item.done&&item.followUp&&item.followUp>day);
function todayTodoReason(item,day=date){
 if(item.done||todoWaiting(item,day))return '';
 if(item.followUp)return item.followUp===day?'今天跟进':'待跟进';
 if(item.due&&item.due<day)return '逾期';
 if(item.due===day)return '今天到期';
 return item.todayPlan===day?'手动安排':'';
}
function todoTodayAction(item){
 const planned=item.todayPlan===date;
 if(item.done||item.followUp||(!planned&&todayTodoReason(item)))return '';
 return '<button type="button" class="link todo-today-action" data-plan-todo="'+esc(item.id)+'" aria-pressed="'+planned+'" aria-label="'+
  (planned?'取消今天安排：':'排进今天：')+esc(item.name)+'">'+(planned?'取消今天':'今天做')+'</button>';
}
async function toggleTodoToday(id,button){
 const item=data.todos.find(todo=>todo.id===id&&!todo.done&&!todo.followUp);
 if(!item)return;
 const day=zonedParts(new Date(),journalTimeZone()).due;
 const planned=item.todayPlan===day;
 button.disabled=true;
 const todos=data.todos.map(todo=>todo.id===id?{...todo,todayPlan:planned?undefined:day,kept:true}:todo);
 if(await persist({...data,todos},planned?'已取消今天安排':'已排进今天')){
  [...document.querySelectorAll('[data-plan-todo]')].find(next=>next.dataset.planTodo===id)?.focus({preventScroll:true});
 }else button.disabled=false;
}
function todoCheckbox(item){
 return '<label class="assignment-check"><input type="checkbox" data-todo-done="'+esc(item.id)+'" aria-label="'+(item.done?'恢复待办 ':'完成 ')+esc(item.name)+'"'+(item.done?' checked':'')+'></label>';
}
function workSubmissionState(item){
 return item?.submissionStatus??(item?.progress>=100?'submitted':'writing');
}
function safeExternalHttpsUrl(value){
 if(typeof value!=='string'||value.length>2048)return '';
 try{
  const url=new URL(value.trim());
  return url.protocol==='https:'&&url.hostname&&!url.username&&!url.password?url.href:'';
 }catch{return '';}
}
function workSubmissionLink(item){
 if(workSubmissionState(item)!=='ready')return '';
 const url=safeExternalHttpsUrl(item.submissionUrl);
 if(!url)return '';
 return '<a class="link work-submission-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="打开 '+esc(item.name)+' 的提交页面">'+t('打开提交页面')+'</a>';
}
const workIsSubmitted=item=>workSubmissionState(item)==='submitted';
function writingProgress(item){
 const value=workSubmissionState(item)==='writing'?item.progress:item.previousProgress;
 return Number.isFinite(value)&&value>=0&&value<100?value:0;
}
function updateWorkSubmission(item,target){
 const current=workSubmissionState(item);
 const progress=writingProgress(item);
 return {
  ...item,submissionStatus:target,progress:target==='writing'?progress:100,
  previousProgress:target==='writing'?undefined:progress,
  wasReadyBeforeSubmitting:target==='submitted'&&current==='ready',kept:true
 };
}
function workCheckbox(item,visible=false){
 const done=workIsSubmitted(item);
 return '<label class="assignment-check'+(visible?' work-submit-check':'')+'"><input type="checkbox" data-work-done="'+esc(item.id)+
  '" aria-label="'+(done?'取消已提交：':'确认已提交：')+esc(item.name)+'"'+(done?' checked':'')+'>'+(visible?'<span>'+t('已提交')+'</span>':'')+'</label>';
}
function workReadyAction(item){
 const state=workSubmissionState(item);
 if(state==='submitted')return '';
 return '<button type="button" class="link work-ready-action" data-work-ready="'+esc(item.id)+'">'+(state==='ready'?'继续撰写':'标为待提交')+'</button>';
}
async function toggleWorkReady(id,button){
 const item=data.work.find(task=>task.id===id);
 if(!item||workIsSubmitted(item))return;
 const target=workSubmissionState(item)==='ready'?'writing':'ready';
 const work=data.work.map(task=>task.id===id?updateWorkSubmission(task,target):task);
 button.disabled=true;
 if(await persist({...data,work},target==='ready'?'已标为待提交':'已恢复为撰写中')){
  [...document.querySelectorAll('[data-work-ready]')].find(next=>next.dataset.workReady===id)?.focus({preventScroll:true});
 }else button.disabled=false;
}
function isOverdue(item,clock){
 return /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(item.due??'') &&
  (item.due<clock.slice(0,10)||Boolean(item.dueTime&&workKey(item)<clock));
}
function linkedCourseFolderChoices(record){
 const folders=ordered(data.notes.filter(folder=>!folder.archived),'name');
 const choices=folders.map(folder=>[folder.id,[folder.name,folder.code,folder.term,isPastCourse(folder)?'往期':''].filter(Boolean).join(' · ')]);
 if(record?.notesCourseId&&!folders.some(folder=>folder.id===record.notesCourseId)){
  const removed=data.notes.find(folder=>folder.id===record.notesCourseId);
  choices.push([record.notesCourseId,removed?'已移除 · '+removed.name:'资料夹暂不可用']);
 }
 return [['','暂不关联'],...choices];
}
function linkedCourseFolderButton(item){
 if(!item.notesCourseId)return '';
 const folder=data.notes.find(course=>course.id===item.notesCourseId&&!course.archived);
 if(!folder)return '';
 return '<button type="button" class="link linked-course-folder" data-note-course="'+esc(folder.id)+
  '" aria-label="打开 '+esc(folder.name)+' 的课程资料">'+icon('notes')+'<span>打开课程资料</span></button>';
}
function overdueItemsMarkup(){
 const clock=journalClock();
 const items=sortWork([
  ...pending().map(item=>({...item,type:'work'})),
  ...data.todos.filter(item=>!item.done&&!todoWaiting(item)).map(item=>({...item,type:'todos'}))
 ].filter(item=>isOverdue(item,clock)));
 const rows=items.map(item=>{
  const work=item.type==='work';
  const meta=[work&&workSubmissionState(item)==='ready'?'待提交':'',work?coursework(item):item.category,shownDue(item)].filter(Boolean).join(' · ');
  const link=work?workSubmissionLink(item)+linkedCourseFolderButton(item):'';
  return '<div><div class="agenda-entry"><button class="row agenda-row" data-edit="'+item.type+'" data-id="'+esc(item.id)+'" aria-label="修改 '+esc(item.name)+' 的截止日期">'+
   '<span class="chip agenda-type">'+(work?'作业':'待办')+'</span><span class="row-label"><strong>'+esc(item.name)+'</strong><small>'+esc(meta)+'</small></span>'+
   '<span class="overdue-edit">修改日期</span></button>'+(work?workCheckbox(item):todoCheckbox(item))+'</div>'+link+'</div>';
 }).join('');
 return {count:items.length,rows:rows||empty('没有逾期待处理的作业或待办。')};
}
function overdueSummaryMarkup(count){
 return '<span>'+t('逾期待处理')+'</span><span class="chip'+(count?' urgent':'')+'" aria-live="polite">逾期 '+count+' 项</span><span class="overdue-chevron" aria-hidden="true">›</span>';
}
function weekAgendaMarkup(){
 const end=shift(6);
 const clock=journalClock();
 const items=sortWork([
  ...pending().map(item=>({...item,type:'work',subject:coursework(item)})),
  ...data.todos.filter(item=>!item.done&&!todoWaiting(item)).map(item=>({...item,type:'todos'})),
  ...data.exams.filter(item=>!item.dueTime||workKey(item)>=clock).map(item=>({...item,type:'exams',subject:item.subject||item.name}))
 ].filter(item=>item.due>=date&&item.due<=end&&(item.type==='exams'||!isOverdue(item,clock))));
 const heading='<div class="panel-head"><h2>'+t('接下来 7 天')+'</h2><span class="agenda-range">'+date.slice(5)+' 至 '+end.slice(5)+'</span></div>';
 const due=studyReminders();
 const reminders=due.length?'<div class="agenda-reminders"><h3>'+icon('bell')+'学习提醒</h3>'+due.map(item=>
  '<button class="row" data-edit="'+item.type+'" data-id="'+esc(item.id)+'"><span class="row-label"><strong>'+esc(item.name)+'</strong><small>'+esc(shownDue(item))+'</small></span><span class="chip">'+item.label+'</span></button>'
 ).join('')+'</div>':'';
 if(!items.length)return heading+reminders+empty('接下来 7 天没有到期的待办、作业或考试。');
 const hint=items.some(item=>item.type!=='todos')?'<p class="hint agenda-reminder-hint">铃铛设置站内提醒，日历图标可将事项添加到手机日历。</p>':'';
 return heading+reminders+hint+items.map(item=>{
  const exam=item.type==='exams';
  const todo=item.type==='todos';
  const meta=[item.type==='work'&&workSubmissionState(item)==='ready'?'待提交':'',item.subject===item.name?'':item.subject,item.due,item.dueTime].filter(Boolean).join(' · ');
  const link=(item.type==='work'?workSubmissionLink(item):'')+(todo?'':linkedCourseFolderButton(item));
  return '<div><div class="agenda-entry"><button class="row agenda-row" data-edit="'+item.type+'" data-id="'+esc(item.id)+'">'+
   '<span class="chip agenda-type'+(exam?' agenda-exam':todo?' agenda-todo':'')+'">'+(exam?'考试':todo?'待办':'作业')+'</span>'+
   '<span class="row-label"><strong>'+esc(item.name)+'</strong><small>'+esc(meta)+'</small></span>'+
   '<span class="chip agenda-countdown">'+esc(agendaCountdown(item))+'</span></button>'+ (todo?todoCheckbox(item):'<span class="study-calendar-actions">'+reminderToggle(item)+studyCalendarButton(item.type,item)+'</span>')+'</div>'+link+'</div>';
 }).join('');
}
function setToday(now){
 today=now;
 date=zonedParts(now,journalTimeZone()).due;
 weekday=(todayDay(date)+6)%7;
}
function refreshCourseClock(){
 if(!ready||revision===0||$('dialog').open)return;
 const now=new Date();
 notifyStudyReminders(now);
 if(page!=='classes'&&page!=='home'&&page!=='review'&&page!=='trips'&&page!=='todos')return;
 const before=date;
 setToday(now);
 if(date!==before){render();return;}
 const clock=journalClock();
 for(const row of document.querySelectorAll('[data-course-slot]')){
  const state=courseState(...row.dataset.courseSlot.split('|'),clock);
  if(row.dataset.courseState!==state){
   row.dataset.courseState=state;
   row.querySelector('.course-state').textContent=courseStateLabels[state];
  }
 }
 for(const [id,markupFor] of [['upcomingCourse',upcomingCourseMarkup],['weekAgenda',weekAgendaMarkup],['overdueRows',()=>{
  const {count,rows}=overdueItemsMarkup();
  const summary=$('overdueSummary');
  if(String(count)!==summary.dataset.count){
   summary.dataset.count=count;
   summary.querySelector('.chip').textContent='逾期 '+count+' 项';
   summary.querySelector('.chip').classList.toggle('urgent',count>0);
  }
  return rows;
 }]]){
  const panel=$(id);
  if(!panel)continue;
  const markup=markupFor();
  if(panel.dataset.markup===markup)continue;
  const focus=document.activeElement;
  const focused=panel.contains(focus)?focus.dataset.id:null;
  const focusedReminder=panel.contains(focus)?focus.dataset.remindId:null;
  const focusedCalendar=panel.contains(focus)?focus.dataset.studyId:null;
  const focusedCheck=panel.contains(focus)?focus.dataset.workDone??focus.dataset.todoDone:null;
  panel.innerHTML=markup;
  panel.dataset.markup=markup;
  if(focused)[...panel.querySelectorAll('[data-id]')].find(button=>button.dataset.id===focused)?.focus({preventScroll:true});
  if(focusedReminder)[...panel.querySelectorAll('[data-remind-id]')].find(button=>button.dataset.remindId===focusedReminder)?.focus({preventScroll:true});
  if(focusedCalendar)[...panel.querySelectorAll('[data-study-id]')].find(button=>button.dataset.studyId===focusedCalendar&&button.dataset.studyCalendar===focus.dataset.studyCalendar)?.focus({preventScroll:true});
  if(focusedCheck){
   const next=[...panel.querySelectorAll('[data-work-done],[data-todo-done]')].find(input=>(input.dataset.workDone??input.dataset.todoDone)===focusedCheck);
   (next??$('overdueSummary'))?.focus({preventScroll:true});
  }
 }
}
let toastTimer;
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pounds = n => new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);
const moneyTotal = kind => data.money.filter(x=>x.kind===kind && x.due.startsWith(date.slice(0,7))).reduce((sum,x)=>sum+Math.round(x.amount*100),0)/100;
function balanceCard(){
 const baseline=data.balance;
 const heading='<div class="panel-head"><h2>'+icon('money')+'账户余额</h2><button class="link" data-add="balance">'+(baseline?'修改余额基准':'设置余额')+'</button></div>';
 if(!baseline)return heading+empty('填写某天日终的已入账余额，开始追踪余额。');
 const net=data.money.filter(x=>x.due>baseline.date && x.due<=date &&
  (x.kept || !seed.money.some(sample=>sample.id===x.id))).reduce((sum,x)=>
  sum+Math.round(x.amount*100)*(x.kind==='收入'?1:-1),0);
 const balance=pounds((Math.round(baseline.amount*100)+net)/100);
 return heading+'<div class="balance-amount">'+balance+'</div><p class="balance-note">按已记录交易估算 · 基准 '+esc(baseline.date)+' 日终 '+pounds(baseline.amount)+'</p>';
}
const defaultLedgerCategories={
 '食品':['🛒','#a34258'],'交通':['🚌','#296291'],'住宿':['🏠','#734298'],
 '学习':['📚','#246c61'],'生活费':['🧾','#876219'],'娱乐':['🎬','#a04d26'],'其他':['📦','#5b6379']
};
const ledgerPalette=['#45648d','#875483','#267467','#9a5735','#715448','#4e717e'];
const ledgerCategoryKey=name=>name.normalize('NFKC').trim().replace(/ +/g,' ').toLowerCase();
function ledgerCategories(){
 const entries=new Map(Object.entries(defaultLedgerCategories));
 const names=[...(data.moneyCategories??[]),...data.money.map(item=>item.category)];
 for(const name of names){
  if(typeof name!=='string'||!name.trim()||entries.has(name))continue;
  const color=ledgerPalette[(entries.size-Object.keys(defaultLedgerCategories).length)%ledgerPalette.length];
  entries.set(name,[name==='洗衣'?'🧺':name==='购物'?'🛍️':'🏷️',color]);
 }
 return entries;
}
const budgetHistoryStart='2026-12';
let reviewMonth=null;
function shiftReviewMonth(month,offset){
 const first=new Date(month+'-01T12:00:00Z');
 first.setUTCMonth(first.getUTCMonth()+offset);
 return first.toISOString().slice(0,7);
}
function reviewRange(month=reviewMonth??date.slice(0,7)){
 const start=month+'-01';
 const end=month===date.slice(0,7)?date:shiftDate(shiftReviewMonth(month,1)+'-01',-1);
 return {month,start,end};
}
function categoryBudgetsFor(month){
 const budgetByCategory=new Map(month>=budgetHistoryStart?(data.categoryBudgets??[]).map(budget=>[budget.category,budget]):[]);
 const history=(data.categoryBudgetHistory??[]).filter(change=>change.month<=month).sort((a,b)=>a.month.localeCompare(b.month));
 for(const {category,cents} of history){
  if(cents===null)budgetByCategory.delete(category);
  else budgetByCategory.set(category,{category,cents});
 }
 return [...budgetByCategory.values()];
}
function monthlyExpenseTotals(categories,{start,end}=reviewRange(date.slice(0,7))){
 const totals=new Map();
 for(const item of data.money){
  if(item.kind!=='支出'||!item.due||item.due<start||item.due>end)continue;
  const category=categories.has(item.category)?item.category:'其他';
  totals.set(category,(totals.get(category)??0)+Math.round(item.amount*100));
 }
 return totals;
}
const budgetReminderThreshold=80;
function budgetWarningRows(budgets,totals,enabled){
 return budgets.filter(({category})=>enabled.includes(category)).map(({category,cents})=>{
  const spent=totals.get(category)??0;
  return {category,remaining:cents-spent,ratio:cents?spent/cents:spent?Infinity:0};
 }).filter(({ratio})=>ratio>=budgetReminderThreshold/100).sort((a,b)=>b.ratio-a.ratio);
}
async function toggleBudgetReminder(category,button){
 if(!categoryBudgetsFor(date.slice(0,7)).some(budget=>budget.category===category))return;
 const selected=new Set(data.budgetReminderCategories??[]);
 const enabled=selected.has(category);
 if(enabled)selected.delete(category);
 else selected.add(category);
 button.disabled=true;
 if(await persist({...data,budgetReminderCategories:[...selected]},enabled?'已关闭该分类提醒':'已开启该分类提醒')){
  [...document.querySelectorAll('[data-category-budget-reminder]')].find(next=>next.dataset.categoryBudgetReminder===category)?.focus({preventScroll:true});
 }else button.disabled=false;
}
function categoryBudgetMarkup({editable=false,range=reviewRange(date.slice(0,7)),totals=monthlyExpenseTotals(ledgerCategories(),range)}={}){
 const budgets=categoryBudgetsFor(range.month);
 const add=editable||(!budgets.length&&range.month===date.slice(0,7))?'<button type="button" class="link" data-edit-category-budget="">设置分类预算</button>':'';
 const rows=budgets.map(({category,cents})=>{
  const spent=totals.get(category)??0;
  const remaining=cents-spent;
  const over=remaining<0;
  const percent=cents?Math.min(100,spent/cents*100):spent?100:0;
  const reminderEnabled=(data.budgetReminderCategories??[]).includes(category);
  return '<li class="category-budget-item'+(over?' over-budget':'')+'"><div class="category-budget-title"><strong>'+esc(category)+'</strong>'+
   (editable?'<div class="category-budget-actions"><button type="button" class="link budget-reminder-toggle" data-category-budget-reminder="'+esc(category)+
    '" aria-pressed="'+reminderEnabled+'" aria-label="'+esc(category)+' 的首页预算提醒">'+icon('bell')+(reminderEnabled?'提醒已开':'开启提醒')+'</button>'+
    '<button type="button" class="link" data-edit-category-budget="'+esc(category)+'" aria-label="调整 '+esc(category)+' 的预算">调整</button></div>':'')+'</div>'+
   '<p>预算 '+pounds(cents/100)+' · 已花 '+pounds(spent/100)+' · <strong>'+(over?'超出 ':'剩余 ')+pounds(Math.abs(remaining)/100)+'</strong></p>'+
   '<div class="progress" aria-hidden="true"><i style="width:'+percent+'%"></i></div></li>';
 }).join('');
 return '<div class="panel-head"><h2>分类月预算</h2>'+add+'</div>'+
  (editable&&rows?'<p class="hint">开启提醒后，本月已花达到该分类预算的 '+budgetReminderThreshold+'% 时，首页会显示剩余额度。</p>':'')+
  (rows?'<ul class="category-budget-list">'+rows+'</ul>':empty('该月没有记录的分类预算。'));
}
const periods={week:'周',month:'月',year:'年'};
let spendingPeriod='month';
let spendingOffset=0;
function spendingRange(period,offset){
 const [year,month]=date.split('-').map(Number);
 if(period==='week')return [shift(offset*7-weekday),shift(offset*7-weekday+6)];
 const start=period==='month'?Date.UTC(year,month-1+offset,1):Date.UTC(year+offset,0,1);
 const end=period==='month'?Date.UTC(year,month+offset,0):Date.UTC(year+offset,11,31);
 return [start,end].map(time=>new Date(time).toISOString().slice(0,10));
}
function spendingReport(){
 const categories=ledgerCategories();
 const [from,to]=spendingRange(spendingPeriod,spendingOffset);
 const groups=new Map();
 let total=0;
 for(const item of data.money){
  if(item.kind!=='支出'||item.due<from||item.due>to)continue;
  const category=categories.has(item.category)?item.category:'其他';
  if(!groups.has(category))groups.set(category,{cents:0,items:[]});
  const group=groups.get(category);
  const cents=Math.round(item.amount*100);
  group.cents+=cents;
  group.items.push(item);
  total+=cents;
 }
 const buttons=Object.entries(periods).map(([id,label])=>'<button class="link" data-spending-period="'+id+'" aria-pressed="'+(id===spendingPeriod)+'">按'+label+'</button>').join('');
 const period=periods[spendingPeriod];
 const range='<div class="week-controls spending-dates"><button class="link" data-spending-offset="-1">上一'+period+'</button><span>'+from+' 至 '+to+'</span><button class="link" data-spending-offset="1">下一'+period+'</button><button class="link" data-spending-offset="0">本'+period+'</button></div>';
 const bars=[...groups].sort((a,b)=>b[1].cents-a[1].cents).map(([category,{cents,items}])=>{
  const [symbol,color]=categories.get(category);
  const share=total?cents/total*100:0;
  return '<details class="spending-group" style="--category-color:'+color+'"><summary><span class="spending-category"><span aria-hidden="true">' +symbol+'</span> '+esc(category)+'</span><strong>'+pounds(cents/100)+'</strong><span class="spending-share">'+Math.round(share)+'%</span><span class="spending-bar" aria-hidden="true"><i style="width:'+share+'%"></i></span></summary><div class="spending-items">'+list('money',ordered(items,'due').reverse(),'本期没有支出')+'</div></details>';
 }).join('');
 return '<div class="panel-head spending-head"><h2>支出分类</h2><div class="spending-periods" role="group" aria-label="统计周期">'+buttons+'</div></div>'+range+'<div class="summary spending-total"><div><span>本期总支出</span><strong>'+pounds(total/100)+'</strong></div></div>'+(bars||empty('这段时间没有支出记录'));
}
const ordered=(items,field)=>[...items].sort((a,b)=>String(a[field]).localeCompare(String(b[field])));
const delta = due => Math.round((Date.parse(due)-Date.parse(date))/86400000);
const deadline = due => {
 if(!due)return '未设日期';
 const n=delta(due);
 return n<0 ? '已过 '+(-n)+' 天' : n===0 ? '今天' : n<=7 ? n+' 天后' : due;
};
const pending=()=>sortWork(data.work.filter(x=>!workIsSubmitted(x)));
const expiring=()=>ordered(data.food.filter(x=>x.due && delta(x.due)<=3),'due');
const coursework=x=>data.classes.find(c=>c.id===x.course)?.name ?? x.courseName ?? '未关联课程';
const empty=msg=>'<p class="empty">'+t(msg)+'</p>';
const bar=v=>'<div class="progress" role="progressbar" aria-label="任务进度" aria-valuenow="'+v+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+v+'%"></i></div>';
const expandedWorkSteps=new Set();
function workStepsMarkup(item){
 const steps=item.steps??[];
 const edit='<button type="button" class="link" data-edit-work-steps="'+esc(item.id)+'">'+(steps.length?'管理步骤':'＋ 添加步骤')+'</button>';
 if(!steps.length)return '<div class="work-steps-empty">'+edit+'</div>';
 const done=steps.filter(step=>step.done).length;
 return '<details class="work-steps" data-work-step-list="'+esc(item.id)+'"'+(expandedWorkSteps.has(item.id)?' open':'')+'>'+
  '<summary>作业步骤 <strong>已完成 '+done+'/'+steps.length+'</strong></summary>'+
  '<div class="work-step-checks">'+steps.map(step=>'<label><input type="checkbox" data-step-work="'+esc(item.id)+'" data-work-step="'+esc(step.id)+'"'+
   (step.done?' checked':'')+'><span>'+esc(step.name)+'</span></label>').join('')+'</div>'+edit+'</details>';
}
document.addEventListener('toggle',event=>{
 const id=event.target.dataset?.workStepList;
 if(!id||!event.target.isConnected)return;
 if(event.target.open)expandedWorkSteps.add(id);
 else expandedWorkSteps.delete(id);
},true);
function workStepEditorFields(steps){
 $('workStepEditor').innerHTML=steps.map((step,index)=>'<div class="work-step-editor-row">'+
  '<input name="stepName" aria-label="第 '+(index+1)+' 步" maxlength="140" required placeholder="例如：做第 1–3 题" value="'+esc(step.name)+'">'+
  '<button type="button" class="link delete" data-remove-work-step="'+index+'" aria-label="移除第 '+(index+1)+' 步">移除</button></div>').join('');
}
function openWorkSteps(id){
 const assignment=data.work.find(item=>item.id===id);
 if(!assignment)return;
 const steps=(assignment.steps??[]).map(step=>({...step}));
 if(!steps.length)steps.push({id:crypto.randomUUID(),name:'',done:false});
 editing={type:'work-steps',id,steps};
 $('formTitle').textContent='作业步骤 · '+assignment.name;
 $('formSyncError').textContent='';
 $('fields').innerHTML='<div id="workStepEditor"></div><button type="button" class="link" data-add-work-step>＋ 再加一步</button>';
 workStepEditorFields(steps);
 $('remove').hidden=true;
 saveButton.textContent='保存步骤';
 saveButton.disabled=false;
 actions.hidden=false;
 $('dialog').showModal();
 $('workStepEditor').querySelector('input')?.focus();
}
function changeWorkStepDraft(index){
 if(editing?.type!=='work-steps'||saveButton.disabled)return;
 const inputs=[...$('workStepEditor').querySelectorAll('input')];
 const steps=editing.steps.map((step,i)=>({...step,name:inputs[i].value}));
 if(index===null)steps.push({id:crypto.randomUUID(),name:'',done:false});
 else steps.splice(index,1);
 editing.steps=steps;
 workStepEditorFields(steps);
 const current=$('workStepEditor').querySelectorAll('input');
 (current[Math.min(index??current.length-1,current.length-1)]??$('fields').querySelector('[data-add-work-step]'))?.focus();
}
async function saveWorkSteps(values,edit){
 if(saveButton.disabled)return;
 const names=values.getAll('stepName').map(name=>String(name).trim());
 if(names.length!==edit.steps.length||names.some(name=>!name||name.length>140)){
  $('formSyncError').textContent='请输入每一步的内容，或移除空白步骤。';
  return;
 }
 const steps=edit.steps.map((step,index)=>({...step,name:names[index]}));
 const work=data.work.map(item=>item.id===edit.id?{...item,steps,kept:true}:item);
 if(steps.length)expandedWorkSteps.add(edit.id);
 else expandedWorkSteps.delete(edit.id);
 saveButton.disabled=true;
 try{
  if(await persist({...data,work},'作业步骤已保存')&&editing===edit&&$('dialog').open){
   $('dialog').close();
   [...document.querySelectorAll('[data-edit-work-steps]')].find(button=>button.dataset.editWorkSteps===edit.id)?.focus({preventScroll:true});
  }
 }finally{if(editing===edit)saveButton.disabled=false;}
}
async function toggleWorkStep(checkbox){
 const {stepWork,workStep}=checkbox.dataset;
 const item=data.work.find(assignment=>assignment.id===stepWork);
 const step=item?.steps?.find(entry=>entry.id===workStep);
 if(!step)return;
 checkbox.disabled=true;
 const done=checkbox.checked;
 const steps=item.steps.map(entry=>entry.id===workStep?{...entry,done}:entry);
 const work=data.work.map(assignment=>assignment.id===stepWork?{...assignment,steps,kept:true}:assignment);
 expandedWorkSteps.add(stepWork);
 if(await persist({...data,work})){
  [...document.querySelectorAll('[data-work-step]')].find(input=>input.dataset.stepWork===stepWork&&input.dataset.workStep===workStep)?.focus({preventScroll:true});
 }else{
  checkbox.checked=Boolean(step.done);
  checkbox.disabled=false;
 }
}
function row(type,x){
 const attrs=' data-edit="'+type+'" data-id="'+esc(x.id)+'"';
 const detail=(title,meta)=>'<span class="row-label"><strong>'+esc(title)+'</strong><small>'+esc(meta)+'</small></span>';
 const repeat=x.repeat && x.repeat!=='once'?' · '+repeatLabels[x.repeat]:'';
 const status=(label,urgent)=>'<span class="chip'+(urgent?' urgent':'')+'">'+esc(t(label))+'</span>';
 if(type==='todos')return '<div class="assignment-row todo-row'+(x.done?' todo-done':'')+'"><div class="row todo-details">'+
  detail(x.name,[x.category,x.due,x.repeat!=='none'&&todoRepeatLabels[x.repeat],x.followUp&&'跟进 '+x.followUp,todayTodoReason(x)].filter(Boolean).join(' · '))+(todoWaiting(x)?status('等回复',false):x.due&&!x.done?status(deadline(x.due),delta(x.due)<=2):'')+
  '</div><div class="todo-actions">'+todoTodayAction(x)+(!x.done?'<button type="button" class="link" data-follow-up-todo="'+esc(x.id)+'">'+(x.followUp?'改跟进日期':'等回复')+'</button>':'')+'<button type="button" class="link"'+attrs+' aria-label="编辑 '+esc(x.name)+'">'+t('编辑')+'</button>'+
  '<button type="button" class="link delete" data-delete-todo="'+esc(x.id)+'" aria-label="删除 '+esc(x.name)+'">'+t('删除')+'</button>'+todoCheckbox(x)+'</div></div>';
 if(type==='exams')return '<div class="exam-assignment"><div class="assignment-row"><button class="row"'+attrs+'>'+detail(x.name,[x.subject,shownDue(x),x.place].filter(Boolean).join(' · '))+'</button>'+studyCalendarButton(type,x)+'<button type="button" class="link delete exam-delete" data-delete-exam="'+esc(x.id)+'" aria-label="删除 '+esc(x.name)+'">'+t('删除')+'</button></div>'+linkedCourseFolderButton(x)+'</div>';
 if(type==='classes'){
  const state=courseState(x.occurrence,x.start,x.end,journalClock());
  const courseAttrs=' data-course-slot="'+esc([x.occurrence,x.start,x.end].join('|'))+'" data-course-state="'+state+'"';
  const time='<span class="schedule-time">'+esc(x.start)+'</span>';
  const label=detail(x.name,[x.end+' 结束',x.place,x.code&&!['Tabula','日历'].includes(x.code)?x.code:''].filter(Boolean).join(' · ')+repeat);
  const badge='<span class="chip course-state">'+courseStateLabels[state]+'</span>';
  if(x.imported)return '<div class="row imported-course"'+courseAttrs+'>'+time+label+'<span class="course-actions">'+badge+'<button type="button" class="link" data-edit="tabula" data-id="'+esc(x.id)+'">'+t('编辑')+'</button><button type="button" class="link" data-delete-course="'+esc(x.id)+'">'+t('删除')+'</button></span></div>';
  return '<button class="row"'+attrs+courseAttrs+'>'+time+label+badge+'</button>';
 }
 if(type==='career')return '<button class="row progress-row"'+attrs+'><span class="bar-label"><strong>'+esc(x.name)+'</strong><span>'+x.progress+'%</span></span>'+bar(x.progress)+'<small>'+esc(x.due?'计划 '+x.due:'点击更新进度')+'</small></button>';
 if(type==='work'){
  const state=workSubmissionState(x);
  const stateLabel=state==='submitted'?'已提交':state==='ready'?'待提交':deadline(x.due);
  return '<div class="work-assignment"><div class="assignment-row"><button class="row progress-row"'+attrs+'><span class="bar-label">'+
   detail(x.name,coursework(x)+' · '+shownDue(x))+status(stateLabel,state!=='submitted'&&delta(x.due)<=2)+'</span>'+bar(x.progress)+
   '<small>'+x.progress+'% 撰写进度</small></button>'+studyCalendarButton(type,x)+workCheckbox(x,true)+'</div>'+
   '<div class="work-assignment-actions">'+workReadyAction(x)+workSubmissionLink(x)+linkedCourseFolderButton(x)+workStepsMarkup(x)+'</div></div>';
 }
 if(type==='money'){
  const original=originalMoneyLabel(x);
  const main=x.kind==='支出'?'−':'+';
  const amount=(original?(x.kind==='支出'?'实扣 ':'实收 '):'')+main+pounds(x.amount);
  return '<button class="row"'+attrs+'>'+detail(x.name,[x.category,x.due,data.trips.find(trip=>trip.id===x.tripId)?.name,
   original&&'原币 '+original].filter(Boolean).join(' · '))+status(amount,x.kind==='支出')+'</button>';
 }
 const foodRow='<button class="row"'+attrs+'>'+detail(x.name,x.place+' · '+x.amount+' '+x.unit+(x.due?' · '+x.due:''))+status(deadline(x.due),x.due && delta(x.due)<=3)+'</button>';
 if(type!=='food')return foodRow;
 const shopping=pendingShoppingFor(x.id)
  ?'<button type="button" class="link" data-open-shopping data-shopping-food-link="'+esc(x.id)+'">已加入 · 查看</button>'
  :'<button type="button" class="link" data-add-shopping-food="'+esc(x.id)+'" aria-label="把 '+esc(x.name)+' 加入购物清单">'+t('加入购物清单')+'</button>';
 return '<div class="assignment-row food-shopping-row">'+foodRow+shopping+'</div>';
}
const list=(type,items,msg)=>items.map(x=>row(type,x)).join('')||empty(msg);
const panel=(heading,type,body,action='查看全部')=>'<section class="panel"><div class="panel-head"><h2>'+icon(type)+t(heading)+'</h2><button class="link" data-go="'+type+'">'+action+'</button></div>'+body+'</section>';
const stat=(type,title,value,sub,color='')=>'<button class="stat" data-go="'+type+'"><span class="stat-top"><span class="tile '+color+'">'+icon(type)+'</span>'+t(title)+'</span><strong>'+value+'</strong><small>'+t(sub)+'</small></button>';
const englishUI={
 "已同步": "Synced",
 "正在保存…": "Saving\u2026",
 "有同步冲突待处理": "Sync conflict to review",
 "修改尚未保存": "Changes not saved",
 "其他设备仍在更新，请再试一次。": "Another device is still updating your records. Please try again.",
 "保存失败，请检查网络后重试。": "Unable to save. Check your connection and try again.",
 "核对同步冲突": "Review sync conflict",
 "另一台设备也改了这些内容。你的填写还在，请核对差异后选择保留本次修改，或放弃本次修改并使用云端版本。": "Another device edited these items. Review the differences, then keep your changes or discard this save and use the cloud version.",
 "返回继续编辑": "Back to editing",
 "保留我的修改": "Keep my changes",
 "放弃本次修改，使用云端": "Discard this save and use cloud version",
 "已使用云端版本": "Cloud version kept",
 "我的修改": "My changes",
 "云端版本": "Cloud version",
 "字段": "Field",
 "内容": "Content",
 "已删除": "Deleted",
 "是": "Yes",
 "否": "No",
 "有附件": "Attachment",
 "总览": "Overview",
 "首页": "Home",
 "我的课表": "My timetable",
 "课表": "Timetable",
 "课程": "Courses",
 "作业与 DDL": "Assignments",
 "考试": "Exams",
 "待办事项": "To-do list",
 "待办": "To-dos",
 "职业规划": "Career planning",
 "财务管理": "Finances",
 "厨房库存": "Kitchen inventory",
 "旅行足迹": "Travel journal",
 "本月回顾": "Monthly review",
 "洗衣房": "Laundry",
 "更多": "More",
 "留学生活手册": "Student Journal",
 "个人设置": "Settings",
 "我的档案": "My profile",
 "我的空间": "My space",
 "退出登录": "Sign out",
 "＋ 快速添加": "＋ Quick add",
 "关闭": "Close",
 "删除": "Delete",
 "保存": "Save",
 "编辑": "Edit",
 "添加": "Add",
 "用户名": "Username",
 "学校": "University",
 "专业": "Subject",
 "年级": "Year of study",
 "日历时区": "Calendar time zone",
 "自定义主题色": "Theme colour",
 "界面语言": "Interface language",
 "设置个人空间": "Set up your space",
 "欢迎使用生活手册": "Welcome to Student Journal",
 "填写你的学习资料": "Tell us about your studies",
 "取一个你想在 App 里显示的名字。": "Choose a name to display in the app.",
 "学习资料": "Study details",
 "完成注册后，站点负责人可在注册用户列表看到你的登录邮箱。": "The site owner can see your sign-in email in the registered users list.",
 "上一步": "Back",
 "下一步": "Next",
 "开始使用": "Get started",
 "请填写所有资料，并检查输入长度。": "Complete each field and check the length.",
 "暂时无法保存，请重试。": "Unable to save. Please try again.",
 "个人空间已建立": "Your space is ready",
 "接下来 7 天": "Next 7 days",
 "今天做": "Today",
 "本月预算": "Monthly budget",
 "逾期待处理": "Overdue",
 "学校常用链接": "University links",
 "查看全部": "View all",
 "查看待办": "View to-dos",
 "今天没有安排的待办。": "Nothing planned for today.",
 "今天还没有待办。可以从下方挑一项，点「今天做」。": "Nothing planned today. Choose a task below and select Today to add it.",
 "其他未完成": "Other open tasks",
 "没有其他待办事项": "No other open tasks",
 "今天跟进": "Follow up today",
 "待跟进": "Follow-up due",
 "今天到期": "Due today",
 "逾期": "Overdue",
 "手动安排": "Planned for today",
 "已完成": "Completed",
 "未完成": "Open",
 "等回复": "Waiting for a reply",
 "改跟进日期": "Change follow-up date",
 "取消等回复": "Stop waiting",
 "开学安顿清单": "Settling-in checklist",
 "选用模板": "Choose a template",
 "记录办手续、缴费、买东西等日常事项。": "Keep track of errands, bills and everyday tasks.",
 "记录留学期间去过的地方，留下照片和回忆。": "Record the places you visit and keep your photos and memories.",
 "课表课程自动建夹，也可以手动添加。": "Course folders are created from your timetable. You can also add them yourself.",
 "查看考试日期、开考时间和地点。": "Find exam dates, start times and venues.",
 "查看每周课程，支持导入 .ics 日历。": "See your weekly classes and import an .ics calendar.",
 "按截止日期查看各门课程的作业。": "See assignments in deadline order.",
 "记录职业方向，以及每项准备任务的进度。": "Track career goals and your progress.",
 "记录英镑收支，查看本月预算。": "Track income and expenses in GBP and see your monthly budget.",
 "查看冷藏、冷冻和橱柜里的食材。": "See what is in your fridge, freezer and cupboards.",
 "课表订阅": "Timetable subscription",
 "导入课表": "Import timetable",
 "导入 .ics": "Import .ics",
 "导入我的课表": "Import my timetable",
 "上一周": "Previous week",
 "下一周": "Next week",
 "本周": "This week",
 "下载本周课表": "Download this week's timetable",
 "无课程": "No classes",
 "考试安排": "Exam schedule",
 "导入考试文件": "Import exam file",
 "还没有考试安排": "No exams scheduled",
 "作业": "Assignment",
 "待交作业": "Assignments due",
 "待提交": "Ready to submit",
 "已提交": "Submitted",
 "打开提交页面": "Open submission page",
 "未开始": "Not started",
 "课程资料夹": "Course folder",
 "往期课程": "Past courses",
 "分类": "Category",
 "事项": "Task",
 "日期": "Date",
 "截止日期": "Due date",
 "截止时间": "Deadline",
 "重复": "Repeat",
 "不重复": "Does not repeat",
 "每周": "Weekly",
 "每月": "Monthly",
 "每年": "Yearly",
 "每天": "Daily",
 "备注": "Notes",
 "等回复 · 跟进日期（可选）": "Waiting for a reply · Follow-up date (optional)",
 "名称": "Name",
 "科目": "Subject",
 "教室": "Room",
 "地点": "Location",
 "开始时间": "Start time",
 "结束时间": "End time",
 "进度": "Progress",
 "旅行记录": "Trip",
 "收支记录": "Transactions",
 "收支说明": "Description",
 "金额（GBP）": "Amount (GBP)",
 "收入": "Income",
 "支出": "Expense",
 "食品": "Groceries",
 "交通": "Transport",
 "住宿": "Accommodation",
 "学习": "Study",
 "生活费": "Living costs",
 "娱乐": "Entertainment",
 "其他": "Other",
 "生活": "Daily life",
 "手续": "Admin",
 "缴费": "Bills",
 "健康": "Health",
 "洗衣": "Laundry",
 "购物": "Shopping",
 "类型": "Type",
 "余额基准": "Opening balance",
 "职业目标": "Career goal",
 "职业准备任务": "Career task",
 "准备任务": "Preparation tasks",
 "编辑目标": "Edit goal",
 "本月概览": "This month",
 "设置预算": "Set budget",
 "本月收入": "Income this month",
 "本月支出": "Spending this month",
 "剩余预算": "Budget remaining",
 "月预算": "Monthly budget",
 "自定义分类": "Custom category",
 "＋ 自定义分类": "＋ Add custom category",
 "新分类名称": "New category name",
 "批量改分类": "Bulk change category",
 "导入汇丰 CSV": "Import HSBC CSV",
 "原币金额（可选）": "Original currency amount (optional)",
 "原币金额": "Original amount",
 "食材": "Food item",
 "暂无食材": "No items",
 "冷藏": "Fridge",
 "冷冻": "Freezer",
 "橱柜": "Cupboard",
 "查看购物清单": "View shopping list",
 "加入购物清单": "Add to shopping list",
 "机器状态": "Machine status",
 "立即刷新": "Refresh now",
 "打开官方页面": "Open official page",
 "添加洗衣房链接": "Add laundry link",
 "更换链接": "Change link",
 "更换洗衣房链接": "Change laundry link",
 "移除洗衣房链接": "Remove laundry link",
 "洗衣房官方网址": "Official laundry URL",
 "显示名称（可选）": "Display name (optional)",
 "仅保存官方链接": "Save official link only",
 "提醒我取衣": "Remind me to collect laundry",
 "手动设置取衣提醒": "Set a laundry reminder manually",
 "取衣提醒": "Laundry pickup reminder",
 "固定到首页": "Pin to home",
 "从首页取消固定": "Unpin from home",
 "洗衣房已固定到首页": "Laundry pinned to home",
 "已从首页取消固定": "Laundry unpinned",
 "查看洗衣房": "View laundry room",
 "正在查询机器状态…": "Checking availability…",
 "暂时无法查询机器状态": "Availability is temporarily unavailable",
 "请打开官方页面查看机器状态。": "Open the official page to check availability.",
 "暂无可识别的洗衣机或烘干机状态": "No washer or dryer status available",
 "刷新失败，显示上次结果": "Refresh failed. Showing the last result.",
 "提醒日期": "Reminder date",
 "提醒时间": "Reminder time",
 "设备编号（可选）": "Machine number (optional)",
 "预计结束时间已填入，可以修改。": "The estimated finish time is filled in. You can change it.",
 "请选择你想去取衣服的时间。": "Choose when you want to collect your laundry.",
 "下载日历文件（.ics）": "Download calendar file (.ics)",
 "打开下载的文件并添加到手机日历，检查提醒已开启。提醒按你保存的时间触发，机器状态变化时可在日历里改时间。": "Open the downloaded file and add it to your phone calendar. Check that the alert is enabled. If the cycle changes, edit the time in your calendar.",
 "请填写有效且尚未过去的日期和时间。": "Enter a valid date and time in the future.",
 "设备": "Machine",
 "确认保存": "Confirm and save",
 "查询房间": "Find room",
 "保存官方链接": "Save official link",
 "洗衣机": "Washers",
 "烘干机": "Dryers",
 "其他机器": "Other machines",
 "空闲": "Available",
 "运行中": "Running",
 "即将结束": "Almost finished",
 "故障": "Out of order",
 "状态未知": "Unknown",
 "反馈问题 / 提建议": "Send feedback",
 "导出我的数据": "Export my data",
 "删除我的账号数据": "Delete my account data",
 "反馈收件箱": "Feedback inbox",
 "注册用户": "Registered users",
 "正在同步…": "Syncing…",
 "已同步到此账号": "Synced to your account",
 "保存失败，请重试": "Unable to save. Try again.",
 "已保存": "Saved",
 "正在连接云端…": "Connecting…",
 "正在读取你的记录…": "Loading your records…",
 "主导航": "Main navigation",
 "手机主导航": "Mobile navigation",
 "完善学校和专业": "Add your university and subject",
 "我的留学生活": "My student life",
 "导入作业": "Import assignments",
 "查看获取订阅链接的步骤": "How to find a subscription link",
 "我有订阅链接": "I have a subscription link",
 "我有 .ics 文件": "I have an .ics file",
 "我不知道去哪找": "I don't know where to find it",
 "添加订阅链接": "Add subscription link",
 "查看财务": "View finances",
 "搜索你的记录": "Search your records",
 "更多概览": "More at a glance",
 "今日课程": "Classes today",
 "今日课表": "Today’s timetable",
 "本周课表": "This week’s timetable",
 "查看本周课表": "View this week’s timetable",
 "待办作业": "Open assignments",
 "职业准备": "Career preparation",
 "按截止日期排序": "By deadline",
 "任务平均进度": "Average progress",
 "临期食材": "Expiring food",
 "没有临期食材": "Nothing expiring soon",
 "查看库存": "View inventory",
 "查看回顾": "View review",
 "今天没有课程": "No classes today",
 "没有待交作业": "No pending assignments",
 "记支出": "Log expense",
 "记待办": "Add to-do",
 "续订": "Renew",
 "确认导入": "Confirm import",
 "导入所选": "Import selected",
 "上次查询成功": "Last checked",
 "下一节课": "Next class",
 "课表导入教程": "Timetable import guide",
 "作业导入教程": "Assignment import guide",
 "移除资料夹": "Remove folder"
};
let onboardingLanguage='zh-CN';
const languageChoices=[['zh-CN','简体中文'],['en-GB','English']];
const appLanguage=()=>revision===0?onboardingLanguage:data.profile?.language==='en-GB'?'en-GB':'zh-CN';
const t=label=>appLanguage()==='en-GB'&&Object.hasOwn(englishUI,label)?englishUI[label]:label;
const defaultTheme='#520051';
const profileDefaults=()=>({
 username:'',school:canMigrate&&revision?'华威大学':'',major:canMigrate&&revision?'数学与统计':'',
 year:canMigrate&&revision?'大一':'',theme:defaultTheme,timeZone:defaultTimeZone,language:'zh-CN'
});
const currentProfile=()=>({...profileDefaults(),...data.profile});
const validTheme=value=>/^#[0-9a-f]{6}$/i.test(value??'');
function applyProfile(){
 const {username,school,major,year,theme}=currentProfile();
 document.documentElement.lang=appLanguage();
 $('brandSchool').innerHTML=school?esc(school)+'<small>'+t('留学生活手册')+'</small>':t('留学生活手册');
 for(const element of document.querySelectorAll('[data-ui-label]'))element.textContent=t(element.dataset.uiLabel);
 for(const element of document.querySelectorAll('[data-ui-aria]'))element.setAttribute('aria-label',t(element.dataset.uiAria));
 $('profileSummary').innerHTML=esc(username||major||t('我的档案'))+'<small>'+esc([school,username?major:'',year].filter(Boolean).join(' · '))+'</small>';
 document.title=(school?school+' · ':'')+t('留学生活手册');
 const color=validTheme(theme)?theme.toLowerCase():defaultTheme;
 const root=document.documentElement;
 root.toggleAttribute('data-custom-theme',color!==defaultTheme);
 root.style.setProperty('--theme-base',color);
 const dark=[22,15,26].map((base,i)=>Math.round(base*.72+parseInt(color.slice(i*2+1,i*2+3),16)*.28).toString(16).padStart(2,'0')).join('');
 document.querySelector('meta[name="theme-color"]').content=color===defaultTheme?'#440444':'#'+dark;
}
const art=profile=>'<div class="art" aria-hidden="true"><div class="orb"></div><div class="gridpaper"><b>◇</b><span>STUDENT JOURNAL</span></div><div class="book"><small>'+esc(profile.school||'STUDENT JOURNAL')+'</small><strong>'+esc(profile.major||'My Study Journal')+'</strong><span>'+esc(profile.year||'MY CAMPUS LIFE')+'</span></div><div class="pencil"></div></div>';

const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let previousNavPage;
let activePageMotion;
const mobileRoutes={home:'首页',classes:'课表',todos:'待办'};
const moreRoutes=['money','notes','trips','review','work','exams','career','food','laundry'];
function syncMobileNavigation(){
 const nav=$('mobileNav');
 if(nav.dataset.language!==appLanguage()){
  nav.dataset.language=appLanguage();
  nav.innerHTML=Object.entries(mobileRoutes).map(([key,label])=>'<button type="button" data-go="'+key+'">'+icon(key)+'<span>'+t(label)+'</span></button>').join('')+
   '<button type="button" id="mobileMore" data-mobile-more aria-haspopup="dialog" aria-controls="dialog" aria-expanded="false">'+icon('more')+'<span>'+t('更多')+'</span></button>';
 }
 for(const button of nav.querySelectorAll('[data-go]')){
  if(button.dataset.go===page)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 $('mobileMore').classList.toggle('more-current',moreRoutes.includes(page));
}
function openMobileMore(){
 const dialog=$('dialog');
 if(dialog.open)return;
 editing={type:'mobile-more'};
 $('formTitle').textContent=t('更多');
 $('formSyncError').textContent='';
 $('fields').innerHTML='<div class="mobile-more-grid">'+moreRoutes.map(key=>
  '<button type="button" class="link" data-go="'+key+'"'+(page===key?' aria-current="page"':'')+'>'+icon(key)+'<span>'+t(labels[key])+'</span></button>').join('')+'</div>';
 $('remove').hidden=true;
 actions.hidden=true;
 dialog.classList.add('mobile-more');
 $('mobileMore').setAttribute('aria-expanded','true');
 dialog.showModal();
}
function syncNavigation(){
 syncMobileNavigation();
 const nav=$('nav');
 if(nav.dataset.language!==appLanguage()){
  nav.dataset.language=appLanguage();
  nav.innerHTML='<span class="nav-indicator" aria-hidden="true"></span>'+Object.keys(labels).map(key=>'<button data-go="'+key+'">'+icon(key)+t(labels[key])+'</button>').join('');
 }
 const current=nav.querySelector('[data-go="'+page+'"]');
 const previous=nav.querySelector('[aria-current="page"]');
 if(previous!==current){
  previous?.removeAttribute('aria-current');
  current?.setAttribute('aria-current','page');
 }
 const indicator=nav.firstElementChild;
 if(!current||!indicator)return;
 indicator.style.transform='translate('+current.offsetLeft+'px,'+current.offsetTop+'px)';
 indicator.style.width=current.offsetWidth+'px';
 indicator.style.height=current.offsetHeight+'px';
 if(previousNavPage!==page && nav.scrollWidth>nav.clientWidth){
  const left=current.offsetLeft;
  const right=left+current.offsetWidth;
  const visibleStart=nav.scrollLeft;
  const visibleEnd=visibleStart+nav.clientWidth;
  if(left<visibleStart||right>visibleEnd){
   nav.scrollTo({left:left<visibleStart?left-8:right-nav.clientWidth+8,behavior:previousNavPage&&!reduceMotion.matches?'smooth':'instant'});
  }
 }
 if(previousNavPage===undefined)requestAnimationFrame(()=>nav.classList.add('nav-indicator-ready'));
 previousNavPage=page;
}
function animatePage(direction=0){
 activePageMotion?.cancel();
 if(reduceMotion.matches)return;
 const transform=direction?'translateX('+(direction*12)+'px)':'translateY(6px)';
 activePageMotion=$('content').animate?.([
  {opacity:.56,transform},
  {opacity:1,transform:'none'}
 ],{duration:direction?235:175,easing:'cubic-bezier(.22,.74,.28,1)'});
}
let onboardingStep=1;
let onboardingUsername='';
const onboardingFields=[
 ['username','用户名',{maxlength:40,autocomplete:'nickname'}],
 ['school','学校',{maxlength:70}],['major','专业',{maxlength:70}],['year','年级',{maxlength:30}]
];
function renderOnboarding(){
 const first=onboardingStep===1;
 const formFields=(first?onboardingFields.slice(0,1):onboardingFields.slice(1)).map(field=>control(field,{username:onboardingUsername})).join('');
 $('breadcrumb').textContent=t('设置个人空间');
 $('content').innerHTML='<section class="panel onboarding-panel"><div class="onboarding-progress" aria-label="第 '+onboardingStep+' 步，共两步"><span'+(first?' aria-current="step"':'')+'>'+t('用户名')+'</span><span'+(first?'':' aria-current="step"')+'>'+t('学习资料')+'</span></div>'+
  '<h1>'+t(first?'欢迎使用生活手册':'填写你的学习资料')+'</h1><p>'+(first?t('取一个你想在 App 里显示的名字。'):appLanguage()==='en-GB'?'Hi, '+esc(onboardingUsername)+'. Add your study details to get started.':'你好，'+esc(onboardingUsername)+'。填写以下信息后，就可以开始使用了。')+'</p>'+
  '<form id="onboardingForm">'+(first?control(['language','界面语言',{choices:languageChoices}],{language:onboardingLanguage}):'')+formFields+(first?'<p class="hint">'+t('完成注册后，站点负责人可在注册用户列表看到你的登录邮箱。')+'</p>':'')+'<p id="onboardingError" role="status"></p><div class="onboarding-actions">'+(first?'':'<button class="link" type="button" data-onboarding-back>'+t('上一步')+'</button>')+'<button class="primary" type="submit">'+t(first?'下一步':'开始使用')+'</button></div></form></section>';
}
let bankStatus=null;
let bankMessage='';
let bankBusy=false;
let bankPollTimer;
const bankAutoInterval=6*60*60*1000;
const bankErrors={
 not_configured:'银行连接尚未配置。现在可以继续导入 CSV。',
 missing_identity:'请填写账户持有人姓名，并确认已登录。',
 authorization_required:'银行授权还未完成或已失效。请完成授权，或重新连接。',
 select_account:'请先选择要同步的账户。',
 rate_limited:'银行限制了请求次数，请稍后重试。',
 try_later:'请间隔至少一分钟再发起同步。',
 sync_busy:'另一台设备正在处理银行连接，请稍后刷新。',
 journal_busy:'账本正在更新，请再试一次。',
 ledger_full:'账本已达到当前存储上限，本次同步未完成。'
};
function bankPanel(){
 const heading='<h2>银行同步</h2>';
 if(!bankStatus)return heading+'<p class="empty">'+esc(bankMessage||'正在读取连接状态…')+'</p>';
 if(!bankStatus.enabled)return heading+'<p class="empty">银行连接尚未启用，你仍可以在下方导入汇丰 CSV。</p>';
 const status=bankStatus;
 const summary=status.mode==='sandbox'?'<p class="hint">测试模式。这里使用模拟银行，测试交易不会记入你的账本。</p>':'';
 let controls='';
 if(!status.connected||status.reconnect){
  controls='<form id="bankConnectForm" class="bank-connect-form"><label>账户持有人姓名<input name="name" maxlength="100" autocomplete="name" required></label>'+
   '<p class="hint">继续后会把姓名和登录邮箱交给 TrueLayer 完成授权。请选择 HSBC UK。授权范围为读取账户和交易。</p><button class="primary" type="submit">'+(status.reconnect?'重新连接':'连接银行')+'</button></form>';
 }else if(!status.authorized){
  const choices=status.accounts.map(x=>'<option value="'+x.index+'">'+esc(x.label)+'</option>').join('');
  controls=choices?'<form id="bankSelectForm" class="bank-connect-form"><label>要同步的账户<select name="index" required>'+choices+'</select></label><button class="primary">同步这个账户</button></form>':
   '<p class="hint">在银行完成授权后，读取可用的英镑账户。</p><button class="primary" type="button" data-bank-action="accounts">读取已授权账户</button>';
 }else{
  const last=status.lastSync?new Intl.DateTimeFormat(appLanguage(),{dateStyle:'medium',timeStyle:'short',timeZone:journalTimeZone()}).format(status.lastSync):'尚未同步';
  controls='<p class="hint">'+esc(status.accounts.find(x=>x.index===status.accountIndex)?.label??'已连接账户')+' · 上次同步 '+esc(last)+'</p>'+
   '<button class="primary" type="button" data-bank-action="sync"'+(status.syncing?' disabled':'')+'>'+(status.syncing?'同步中…':'立即同步')+'</button>';
 }
 const transactions=(title,items)=>items.length?'<details class="calendar-guide"><summary>'+title+'（'+items.length+'）</summary>'+
  items.map(x=>'<div class="row"><span class="row-label">'+esc(x.name)+'<small>'+esc(x.due)+'</small></span><strong>'+esc((x.kind==='支出'?'−':'+')+pounds(x.amount))+'</strong></div>').join('')+'</details>':'';
 const message=bankMessage?'<p class="hint" role="status">'+esc(bankMessage)+'</p>':'';
 return heading+summary+controls+(status.connected?'<button class="link delete" type="button" data-bank-action="disconnect">断开 App 连接</button>':'')+message+
  transactions('待入账 · 未计入收支',status.pending??[])+transactions('测试交易',status.sandboxSample??[]);
}
function renderBankPanel(){
 const panel=$('bankSyncPanel');
 if(panel&&page==='money')panel.innerHTML=bankPanel();
}
function scheduleBankPoll(){
 clearTimeout(bankPollTimer);
 if(bankStatus?.syncing&&page==='money'&&document.visibilityState==='visible'){
  bankPollTimer=setTimeout(()=>bankCommand('sync'),3500);
 }
}
async function loadBankPanel({auto=false}={}){
 if(!ready||!revision||page!=='money'||bankBusy)return;
 try{
  const response=await fetch('/api/bank/status',{headers:journalHeaders,cache:'no-store'});
  if(response.status===401||response.status===403){location.reload();return;}
  if(!response.ok)throw Error();
  const state=await response.json();
  const changed=JSON.stringify(bankStatus)!==JSON.stringify(state);
  bankStatus=state;
  if(changed)renderBankPanel();
  const url=new URL(location.href);
  if(url.searchParams.has('bank-return')&&state.enabled&&state.connected){
   url.searchParams.delete('bank-return');
   history.replaceState(null,'',url.href);
   if(!state.authorized){await bankCommand('accounts');return;}
  }
  if(state.enabled&&state.authorized&&!state.reconnect&&!state.syncing&&auto&&Date.now()-(state.lastAttempt??0)>=bankAutoInterval){
   await bankCommand('sync');return;
  }
  scheduleBankPoll();
 }catch{bankMessage='暂时无法读取银行连接状态。';renderBankPanel();}
}
async function bankCommand(action,body={}){
 if(bankBusy||page!=='money')return;
 if(action==='disconnect'&&!confirm('断开后 App 将停止同步，账本里的已入账交易会保留。若要撤销银行端授权，请在汇丰的 Open Banking 连接中操作。'))return;
 bankBusy=true;
 clearTimeout(bankPollTimer);
 try{
  const response=await fetch('/api/bank/'+action,{
   method:'POST',headers:{...journalHeaders,'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  if(response.status===401||response.status===403){location.reload();return;}
  const result=await response.json();
  if(!response.ok)throw Error(result.error);
  if(result.authorizationUrl){location.assign(result.authorizationUrl);return;}
  bankStatus=result;
  bankMessage=action==='disconnect'?'App 已停止同步。':action==='accounts'&&!result.accounts.length?'没有找到已授权的英镑账户。':
   result.added!==undefined?(result.mode==='sandbox'?'已读取 '+result.added+' 条测试交易。':'同步完成，新增 '+result.added+' 条记账记录。'):'';
  renderBankPanel();
  if(result.added!==undefined)await readJournal();
 }catch(error){
  bankMessage=bankErrors[error.message]??'银行服务暂时无法同步，请稍后重试。';
  if(error.message==='authorization_required'&&bankStatus?.authorized){
   bankStatus={...bankStatus,reconnect:true,syncing:false};
  }
  renderBankPanel();
  if(error.message!=='sync_busy')return;
 }finally{bankBusy=false;}
 if(action==='select'){await bankCommand('sync');return;}
 scheduleBankPoll();
 if(action==='accounts'&&bankStatus?.reconnect)loadBankPanel();
}
const homeScreenGuide='<details class="panel home-screen-guide"><summary><img src="/icon-192.png?v=study-journal" width="38" height="38" alt=""><span><strong>添加到手机主屏幕</strong><small>iPhone 与安卓操作步骤</small></span></summary>'+
 '<div class="home-screen-steps"><section><h3>iPhone · Safari</h3><ol>'+
 '<li>用 Safari 打开本网站。如果是在微信里打开，先用菜单选择「在浏览器打开」。</li>'+
 '<li>点 <strong>分享（Share）</strong>，图标是方框加向上箭头。紧凑工具栏里，可以先点网址旁的页面菜单，再找「分享」。</li>'+
 '<li>在分享面板往下找 <strong>添加到主屏幕（Add to Home Screen）</strong>。如果看不到，拉到底部点 <strong>编辑操作（Edit Actions）</strong> 添加这个选项。</li>'+
 '<li>如果看到「作为网页 App 打开（Open as Web App）」，把它打开，再点 <strong>添加（Add）</strong>。</li></ol></section>'+
 '<section><h3>安卓 · Chrome</h3><ol><li>用 Chrome 打开本网站。</li>'+
 '<li>点右上角 <strong>⋮</strong>，选择 <strong>添加到主屏幕</strong> 或 <strong>安装应用</strong>。</li>'+
 '<li>按提示点「安装」或「添加」，回到主屏幕就能从「留学手册」图标打开。</li></ol></section></div></details>';
const bankImportGuide='<details class="calendar-guide"><summary>汇丰账单导入教程</summary>'+
 '<ol><li>用 Safari 或电脑浏览器登录 HSBC UK 网银，打开要导出交易的英镑账户。</li>'+
 '<li>在交易列表点 <strong>Search and filter</strong>，选日期范围，再点 <strong>Search</strong>。</li>'+
 '<li>滑到交易列表底部，点 <strong>Download → CSV → Continue</strong>。在 iPhone 上，可以到「文件 → 浏览 → 下载项」找刚保存的文件。</li>'+
 '<li>回到这里点 <strong>'+t('导入汇丰 CSV')+'</strong>，选文件，勾选要记账的交易，再点 <strong>'+t('导入所选')+'</strong>。</li></ol>'+
 '<p>请下载交易列表的 CSV。<strong>View statements</strong> 下载的是 PDF 月结单。转账和退款也可能出现在 CSV 中，可以在预览时取消勾选。</p>'+
 '<p><a class="link" href="https://www.hsbc.co.uk/help/banking-made-easy/online-statements/" target="_blank" rel="noopener noreferrer">查看 HSBC UK 官方导出步骤</a></p></details>';
function guideChoices(linkSteps,fileSteps,findSteps){
 return '<div class="import-guide-choices">'+[
  ['我有订阅链接',linkSteps],['我有 .ics 文件',fileSteps],['我不知道去哪找',findSteps]
 ].map(([label,body])=>'<details class="import-guide-choice"><summary>'+t(label)+'</summary><div>'+body+'</div></details>').join('')+'</div>';
}
function timetableImportGuide(){
 if(appLanguage()==='en-GB')return '<details class="calendar-guide detailed-import-guide"><summary>Timetable import guide</summary>'+guideChoices(
  '<ol><li>Copy your private iCal or ICS URL from Warwick Tabula, Google Calendar or Outlook.</li><li>In My timetable, open Timetable subscription, add the URL and review the preview.</li><li>Check the changes, confirm the subscription, and compare your next class and room with your university timetable.</li></ol>',
  '<ol><li>Find the downloaded .ics file. On iPhone or iPad, check Files → Browse → Downloads. Unzip it first if needed.</li><li>In My timetable, choose Import .ics, preview the changes and confirm.</li><li>Check dates, times and rooms. Reimporting a file replaces the previous import and stops an existing subscription.</li></ol>',
  '<ul><li>In Warwick Tabula, choose Subscribe to your timetable and copy the private link at the bottom.</li><li>In another student portal, look for Subscribe, iCal, Calendar feed or Export calendar.</li><li>In Google Calendar, check Integrate calendar. In Outlook, check Settings → Calendar → Shared calendars. Select the matching option above once you have a link or file.</li></ul>')+
  '<p>Check your calendar time zone in Settings. If events were skipped, review the reasons in the import preview.</p></details>';
 const link='<ol><li>复制学校给出的私人 <strong>iCal / ICS</strong> 地址。本站支持华威 Tabula、Google 日历和 Outlook 的指定订阅地址。其他来源可选文件导入。</li>'+
  '<li>打开 <strong>我的课表 → 课表订阅 → 添加订阅链接</strong>，粘贴并保存，等待预览。</li>'+
  '<li>检查新增、更新和跳过的课程，再点 <strong>确认并订阅</strong>。导入后核对下一节课的时间和教室。以后打开 App 会定期检查，在「课表订阅」也可以点「立即刷新」。</li></ol>';
 const file='<ol><li>如果文件是 ZIP，先解压。iPhone／iPad 下载的文件通常在「文件 → 浏览 → 下载项」，请选择以 <code>.ics</code> 结尾的文件。</li>'+
  '<li>打开 <strong>我的课表 → 导入课表 → 导入 .ics</strong>，选文件，检查预览后点 <strong>'+t('确认导入')+'</strong>。</li>'+
  '<li>在核对页查看日期、时间和教室，再点「查看本周课表」。文件只导入一次。重新导入会替换上次导入的课程，并停止已有的课表订阅，手动添加的课程会保留。</li></ol>';
 const find='<ul><li><strong>华威 Tabula</strong>：打开个人课表，点 <strong>Subscribe to your timetable</strong>。长按弹窗最下方的 .ics 链接，选「复制链接」。中间的 <strong>click this link</strong> 会打开手机日历。只想要文件时，可用 Safari 打开私人链接后下载。</li>'+
  '<li><strong>其他学校</strong>：在学生门户或课表页面找 <strong>Subscribe</strong>、<strong>iCal</strong>、<strong>Calendar feed</strong> 或 <strong>Export calendar</strong>。如果只能下载文件，可以导出本学期的 .ics。</li>'+
  '<li><strong>Google 日历</strong>：在网页版该日历设置的「整合日历」里找 iCal 地址，也可在「导入和导出」下载文件。<strong>Outlook</strong>：在网页版「设置 → 日历 → 共享日历」找已发布日历的 ICS 链接。</li>'+
  '<li>拿到链接或文件后，打开上面对应的选项继续。如果学校未提供导出，可问学生服务或 IT 支持，也可手动添加课程。</li></ul>';
 return '<details class="calendar-guide detailed-import-guide"><summary>'+t('课表导入教程')+'</summary>'+guideChoices(link,file,find)+
  '<h3>核对时区和跳过的课程</h3><p>先在「个人设置」检查时区。当前为 '+esc(timeZoneLabel())+'。如果预览提示事件被跳过，展开「查看日期和原因」。重复事件可以尝试导出每次上课的单独记录，或在本站手动补录并设置重复。</p></details>';
}
function courseworkImportGuide(){
 if(appLanguage()==='en-GB'){
  const upload='<li>Under Assignments, open Import assignments and choose Import .ics.</li><li>Check the assignment names and deadlines, tick the items you need, then import the selected items.</li>';
  return '<details class="calendar-guide detailed-import-guide"><summary>Assignment import guide</summary>'+guideChoices(
   '<ol><li>Open the Moodle calendar export URL in Safari or on a computer and download the .ics file.</li>'+upload+'</ol>',
   '<ol>'+upload+'</ol>',
   '<ol><li>Sign in to your university Moodle in a browser. Open Calendar → Export calendar.</li><li>Select the events and date range you need. Choose Export or Download for an .ics file. If Moodle provides an export URL, use the subscription-link option above to download it.</li><li>On iPhone, look in Files → Browse → Downloads for icalexport.ics.</li></ol>')+
   '<p>If an assignment is missing, check that it appears in the source calendar within your export dates. You can also add it manually.</p></details>';
 }
 const importSteps='<li>打开 <strong>作业与 DDL → 导入作业 → 导入 .ics</strong>，选择下载的文件。iPhone／iPad 通常可在「文件 → 浏览 → 下载项」找到，文件名可能叫 <code>icalexport.ics</code>。</li>'+
  '<li>核对作业名、截止日和时间。只勾选你要加入的作业，再点 <strong>'+t('导入所选')+'</strong>。</li>';
 const link='<ol><li>把 Moodle 给出的 <strong>日历导出链接</strong> 粘贴到 Safari 或电脑浏览器，下载 <code>.ics</code>。作业通过文件导入，之后可以重新导出更新截止事项。</li>'+importSteps+'</ol>';
 const file='<ol>'+importSteps+'</ol>';
 const find='<ol><li>用 Safari 或电脑浏览器登录你自己学校的 Moodle，进入 <strong>Calendar（日历）→ Export calendar（导出日历）</strong>。手机 App 找不到导出按钮时，用网页版试试。</li>'+
  '<li>如果能选事件类型，选择需要的课程或与你有关的事件。日期范围要覆盖作业截止日，例如本月或接下来几周。</li>'+
  '<li>点 <strong>Export／Download</strong> 下载 <code>.ics</code>。如果看到的是 <strong>Get calendar URL</strong>，复制链接，按上面的「我有订阅链接」操作。</li>'+
  '<li>如果是在 Moodle App 的分享面板里，选 <strong>Save to Files（存储到“文件”）</strong>。点不了时改用 Safari 网页版下载。拿到文件后，点上面的「我有 .ics 文件」。</li></ol>';
 return '<details class="calendar-guide detailed-import-guide"><summary>'+t('作业导入教程')+'</summary>'+guideChoices(link,file,find)+
  '<h3>如果少了一项作业</h3><p>确认它出现在学校日历里，并且在导出的日期范围内。当前时区为 '+esc(timeZoneLabel())+'。如果学校没有把作业放进日历，可在「作业与 DDL」点「＋ 作业」手动填写。提交状态由你手动确认。</p></details>';
}
function calendarGuide(type){
 if(type==='classes')return timetableImportGuide();
 if(type==='work')return courseworkImportGuide();
 return '<details class="calendar-guide"><summary>考试文件导入说明</summary><p>选择含开考时间的 .ics 日历文件，或使用包含考试名称、日期和开始时间的 CSV。导入前在「个人设置」确认日历时区，当前为 '+esc(timeZoneLabel())+'。预览后只勾选要保存的考试。</p></details>';
}
const importHelp={
  tabulaFile:{type:'课表文件',next:'从学校课表重新导出 .ics 文件。请选择含开始和结束时间的课程事件。'},
  moodleFile:{type:'作业',next:'在 Moodle 的 Calendar → Export calendar 重新导出，确认日期范围包含要导入的作业。'},
  examFile:{type:'考试',next:'选择带开考时间的 .ics，或检查 CSV 是否含考试名称、日期和开始时间。'},
  bankFile:{type:'账单',next:'在 HSBC UK 网银的交易列表下载英镑 CSV 文件。'},
  subscription:{type:'课表订阅',next:'在课表或日历设置里复制发布的 .ics 订阅地址，然后点「更换链接」重试。'}
};
function reportImportButton(){
 return '<button type="button" class="link" data-report-import>反馈此问题</button>';
}
function importGuide(key){
 if(key==='subscription')return timetableImportGuide().replace('<summary>'+t('课表导入教程')+'</summary>','<summary>查看课表订阅和文件导入步骤</summary>');
 return (key==='bankFile'?bankImportGuide:calendarGuide(({tabulaFile:'classes',moodleFile:'work',examFile:'exams'})[key]))
  .replace(/<summary>[^<]+<[/]summary>/,'<summary>查看导出步骤</summary>');
}
function showImportIssue(key,message,skippedEvents=[]){
 const help=importHelp[key];
 editing={type:'import-issue',importIssue:{type:help.type,message,back:()=>showImportIssue(key,message,skippedEvents)}};
 $('formTitle').textContent=help.type+'导入提示';
 $('formSyncError').textContent='';
 const next=message.includes('超过 5 MB')?'按更小的日期范围重新导出，把文件大小控制在 5 MB 以内。':
  message.includes('已导入')?'到对应列表查看记录，或重新导出包含其他日期的文件。':help.next;
 $('fields').innerHTML='<p class="import-issue-message">'+esc(message)+'</p><p>'+esc(next)+'</p>'+
  (skippedEvents.length?skippedCalendarMarkup(skippedEvents):'')+importGuide(key)+
  '<div class="import-issue-actions">'+(key==='subscription'?'<button type="button" class="link" data-add="timetable-subscription">重新填写链接</button><button type="button" class="link" data-subscription-file>改用 .ics 文件导入</button>':
   '<button type="button" class="link" data-retry-import="'+key+'">重新选择文件</button>')+reportImportButton()+'</div>';
 $('remove').hidden=true;
 actions.hidden=true;
 if(!$('dialog').open)$('dialog').showModal();
 else $('fields').querySelector('summary')?.focus();
}
function skippedCalendarMarkup(events){
 const repeated=events.filter(item=>item.reason==='含重复规则或重复事件例外').length;
 return '<details class="timetable-preview-group"><summary>'+events.length+' 条事件已跳过 · 查看日期和原因</summary>'+
  (repeated?'<p class="hint">'+repeated+' 条含重复规则。可以尝试从原平台导出每次上课的单独事件，或在「我的课表」手动添加并设置重复。</p>':'')+
  '<ul>'+events.map(item=>'<li><strong>'+esc(item.name)+'</strong><small>'+esc(item.when)+' · '+esc(item.reason)+'</small></li>').join('')+'</ul></details>';
}
let subscriptionBusy=false;
let subscriptionAttempt=0;
let subscriptionMessage='';
const subscriptionCheckKey=key+':subscription-check';
let lastSubscriptionFailure;
try{lastSubscriptionFailure=JSON.parse(localStorage.getItem(subscriptionCheckKey));}catch{}
function rememberSubscriptionFailure(message){
 lastSubscriptionFailure={at:Date.now(),message};
 try{localStorage.setItem(subscriptionCheckKey,JSON.stringify(lastSubscriptionFailure));}catch{}
 setSubscriptionMessage('');
}
function clearSubscriptionFailure(){
 lastSubscriptionFailure=null;
 try{localStorage.removeItem(subscriptionCheckKey);}catch{}
}

const subscriptionErrors={
 unsupported_calendar_url:'请粘贴 Tabula、Google 日历或 Outlook 发布的 .ics 订阅链接。',
 calendar_unavailable:'学校的日历服务暂时未返回可读取的响应。请稍后再试，或先用 .ics 文件导入。',
 calendar_connection_failed:'本站暂时连不上学校的日历服务。可以先在浏览器打开你的订阅链接，下载 .ics 文件后导入。',
 calendar_timeout:'读取学校日历超时。可以重试，或先导入已下载的 .ics 文件。',
 calendar_access_denied:'学校的日历服务拒绝了读取请求。请确认复制的是私人 .ics 地址，也可以先下载文件导入。',
 calendar_missing:'学校没有找到这条订阅。请在学校课表页面重新复制当前的私人地址。',
 calendar_redirect:'学校的链接跳到了其他页面。请复制日历订阅窗口里以 .ics 结尾的地址。',
 calendar_rate_limited:'学校日历收到的请求过多，请稍后重试。',
 not_a_calendar:'这个链接没有返回 .ics 日历文件。',
 calendar_too_large:'订阅文件超过 2 MB，请使用范围较小的课表链接。',
 subscription_missing:'此账号没有保存课表订阅。'
};
function subscriptionStatusMarkup(){
 const sub=data.timetableSubscription;
 const synced=Number(sub?.updatedAt)||0;
 const failure=Number(lastSubscriptionFailure?.at)>synced?lastSubscriptionFailure:null;
 const formatter=new Intl.DateTimeFormat(appLanguage(),{dateStyle:'medium',timeStyle:'short',timeZone:journalTimeZone()});
 const saved=synced?formatter.format(synced):'尚未成功同步';
 const skipped=data.timetableImport?.skipped??0;
 const result=failure?'失败 · '+formatter.format(failure.at):synced?'成功 · '+saved+(skipped?'（跳过 '+skipped+' 条事件）':''):'尚未检查';
 const fallback=failure&&(synced?'正在显示上次成功同步的课表。':
  data.tabula?.length?'正在显示已导入的课表。':'');
 return '<dl class="subscription-status"><div><dt>上次成功同步</dt><dd>'+esc(saved)+'</dd></div>'+
  '<div><dt>最近检查结果</dt><dd'+(failure?' class="subscription-failed"':'')+'>'+esc(result)+'</dd></div></dl>'+
  (failure?'<p class="subscription-warning">'+(fallback?'<strong>'+esc(fallback)+'</strong> ':'')+esc(failure.message)+'</p>':'')+
  (subscriptionMessage?'<p class="hint">'+esc(subscriptionMessage)+'</p>':'');
}
function subscriptionPanel(){
 const sub=data.timetableSubscription;
 const hint=sub?.host?sub.host+' · '+timeZoneLabel():'保存订阅链接后，打开 App 时会定期检查课表。';
 const buttons=sub?'<button class="primary" data-refresh-timetable>'+t('立即刷新')+'</button><button class="link" data-add="timetable-subscription">'+t('更换链接')+'</button><button class="link delete" data-stop-timetable>停止订阅</button>'
  :'<button class="primary" data-add="timetable-subscription">'+t('添加订阅链接')+'</button>';
 return '<div class="panel-head"><h2>'+t('课表订阅')+'</h2></div><p class="hint">'+esc(hint)+'</p>'+
  '<div id="subscriptionStatus" role="status">'+subscriptionStatusMarkup()+'</div><div class="timetable-start-actions">'+buttons+'</div>';
}
function timetableUpdateState(events,skipped){
 const tabulaChanges={...data.tabulaChanges};
 for(const event of events){
  const legacyId=legacyTabulaId(event);
  if(event.id&&Object.hasOwn(tabulaChanges,legacyId)&&!Object.hasOwn(tabulaChanges,event.id))tabulaChanges[event.id]=tabulaChanges[legacyId];
 }
 const next=withCourseFolders({...data,tabula:events,tabulaChanges});
 return {...next,timetableImport:{sessions:events.length,folders:next.notes.length-data.notes.length,skipped}};
}
function timetableChanges(events){
 const previous=new Map((data.tabula??[]).map(event=>[tabulaId(event),event]));
 const added=[],updated=[];
 let unchanged=0;
 for(const event of events){
  const id=tabulaId(event);
  const before=previous.get(id);
  previous.delete(id);
  if(!before)added.push(event);
  else if(['name','date','start','end','place'].some(key=>event[key]!==before[key]))updated.push({event,before});
  else unchanged++;
 }
 return {added,updated,removed:[...previous.values()],unchanged};
}
function subscriptionChanges(events,skippedEvents){
 const {added,updated,removed}=timetableChanges(events);
 const pairs=[...updated];
 const matched=new Set();
 const uniqueWithoutUid=items=>{
  const bySlot=new Map();
  for(const item of items){
   if(item.id)continue;
   const slot=JSON.stringify([item.name,item.date]);
   bySlot.set(slot,bySlot.has(slot)?null:item);
  }
  return bySlot;
 };
 const newSlots=uniqueWithoutUid(added);
 for(const [slot,before] of uniqueWithoutUid(removed)){
  const event=newSlots.get(slot);
  if(before&&event){
   pairs.push({before,event});
   matched.add(before);
  }
 }
 const cancelled=new Set(skippedEvents.filter(item=>item.reason==='日历已取消此事件').map(item=>item.id).filter(Boolean));
 const uncertain=skippedEvents.some(item=>item.reason!=='日历已取消此事件');
 const upcoming=pairs.filter(({before,event})=>before.date>=date||event.date>=date).map(({before,event})=>{
  const details=[];
  if(before.date!==event.date||before.start!==event.start||before.end!==event.end){
   details.push('时间从 '+subscriptionSlot(before)+' 改为 '+subscriptionSlot(event));
  }
  if(before.place!==event.place)details.push('地点从 '+(before.place||'未提供')+' 改为 '+(event.place||'未提供'));
  return {key:event.id??JSON.stringify([event.name,event.date]),day:event.date>before.date?event.date:before.date,name:event.name,slot:subscriptionSlot(event),details:details.join('；')};
 }).filter(change=>change.details);
 const withdrawn=removed.filter(event=>event.date>=date&&!matched.has(event)&&(!uncertain||cancelled.has(event.id))).map(event=>({
  key:tabulaId(event),day:event.date,name:event.name,slot:subscriptionSlot(event),
  details:cancelled.has(event.id)?'学校已取消这节课。':'这节课已从订阅中移除。'
 }));
 return [...upcoming,...withdrawn];
}
function subscriptionSlot(course){
 return course.date+' '+course.start+'–'+course.end;
}
function saveSubscriptionChanges(next,preview){
 const recent=new Map((data.timetableAlerts??[]).filter(change=>change.day>=date).reverse().map(change=>[change.key,change]));
 const changes=subscriptionChanges(preview.events,preview.skippedEvents);
 if(!changes.length)return;
 for(const change of changes){
  const key=change.key.slice(0,400);
  recent.delete(key);
  recent.set(key,{...change,key,name:change.name.slice(0,140),details:change.details.slice(0,350)});
 }
 next.timetableAlerts=[...recent.values()].reverse().slice(0,12);
}
function timetableAlertMarkup(){
 const changes=(data.timetableAlerts??[]).filter(change=>change.day>=date);
 if(!changes.length)return '';
 const open=$('timetableAlert')?.open??true;
 return '<details class="panel timetable-alert" id="timetableAlert"'+(open?' open':'')+'><summary><strong>课表变更</strong>'+
  '<span class="chip urgent">'+changes.length+' 项待查看</span></summary>'+
  '<ul>'+changes.map(change=>'<li><strong>'+esc(change.name)+'</strong><small>'+esc(change.slot)+'</small><p>'+esc(change.details)+'</p></li>').join('')+'</ul>'+
  '<div class="import-issue-actions"><button class="link" data-mark-timetable-alerts>标记已看</button><button class="link" data-go="classes" data-upcoming-week="0">查看课表</button></div></details>';
}
const timetablePreviewDetail=event=>[event.date,event.start+'–'+event.end,event.place].filter(Boolean).join(' · ');
function showTimetablePreview(result,{url=null,host=''}={}){
 const {events,skippedEvents}=result;
 const {added,updated,removed,unchanged}=timetableChanges(events);
 editing={type:'timetable-preview',result,url,host,revision};
 $('formSyncError').textContent='';
 if(skippedEvents.length||!events.length){
  const repeated=skippedEvents.filter(item=>item.reason==='含重复规则或重复事件例外').length;
  const message=skippedEvents.length?'跳过 '+skippedEvents.length+' 条事件'+(repeated?'，其中 '+repeated+' 条含重复规则。':'。'):'日历中没有可导入的课程事件。';
  editing.importIssue={type:url?'课表订阅':'课表文件',message,back:()=>showTimetablePreview(result,{url,host})};
 }
 $('formTitle').textContent='预览课表导入';
 const row=(name,info)=>'<li><strong>'+esc(name)+'</strong><small>'+esc(info)+'</small></li>';
 const group=(label,items,format,open=false)=>'<details class="timetable-preview-group"'+(open?' open':'')+'><summary>'+label+'（'+items.length+'）</summary>'+(items.length?'<ul>'+items.map(format).join('')+'</ul>':empty('无'))+'</details>';
 const mention=url?'确认后会保存订阅链接。':data.timetableSubscription?'确认导入文件会停止当前订阅。':'';
 const message=events.length
  ?'当前时区：'+timeZoneLabel()+'。手动添加的课程会保留。'+mention
  :'本次没有可保存的课程，现有课表会保留。';
 $('fields').innerHTML='<p class="hint">'+esc(message)+'</p>'+
  group('新增课程',added,x=>row(x.name,timetablePreviewDetail(x)),added.length>0&&added.length<=5)+
  group('更新课程',updated,({event,before})=>row(event.name,'原：'+before.name+' · '+timetablePreviewDetail(before)+'；新：'+event.name+' · '+timetablePreviewDetail(event)),updated.length>0)+
  (skippedEvents.length?skippedCalendarMarkup(skippedEvents):'')+
  (editing.importIssue?'<div class="import-issue-actions">'+reportImportButton()+'</div>'+(!events.length?importGuide(url?'subscription':'tabulaFile'):''):'')+
  (events.length?group('将从导入课表移除',removed,x=>row(x.name,timetablePreviewDetail(x)),removed.length>0)+'<p class="hint">'+unchanged+' 节课无变化</p>':'');
 $('remove').hidden=true;
 saveButton.textContent=url?'确认并订阅':'确认导入';
 saveButton.disabled=!events.length;
 actions.hidden=false;
 if(!$('dialog').open)$('dialog').showModal();
 else saveButton.focus();
}
function importedCoursesToVerify(courses,clock){
 const ordered=courses.filter(course=>course.date&&course.start).map(course=>({...course,startsAt:course.date+'T'+course.start}))
  .sort((a,b)=>a.startsAt.localeCompare(b.startsAt));
 const upcoming=ordered.filter(course=>course.startsAt>=clock).slice(0,3);
 return upcoming.length?{courses:upcoming,past:false}:{courses:ordered.slice(-3).reverse(),past:true};
}
function showTimetableVerification(summary,skippedEvents,subscription){
 const zone=timeZoneLabel();
 const {courses,past}=importedCoursesToVerify(tabulaCourses(),journalClock());
 const fallback=subscription?'课表订阅':'课表文件';
 const message='课表已导入，核对课程日期、时间或教室时发现问题。'+(skippedEvents.length?'本次跳过 '+skippedEvents.length+' 条事件。':'');
 editing={type:'timetable-verification',importIssue:{type:fallback,stage:'导入后查看',message,
  back:()=>showTimetableVerification(summary,skippedEvents,subscription)}};
 $('formTitle').textContent='核对课表导入结果';
 $('formSyncError').textContent='';
 $('fields').innerHTML='<p class="timetable-verified">已导入 <strong>'+esc(summary.sessions)+' 节课</strong>，新建 <strong>'+esc(summary.folders)+' 个课程资料夹</strong>。</p>'+
  '<p class="hint">显示时区：<strong>'+esc(zone)+'</strong>。请对照学校课表，核对时间和教室。</p>'+
  '<h3>'+(past?'最近的导入课程':'接下来 '+courses.length+' 节导入课程')+'</h3>'+
  (courses.length?'<ol class="timetable-verify-courses">'+courses.map(course=>
   '<li><strong>'+esc(course.name)+'</strong><span>'+esc(course.date)+' · '+esc(course.start)+'–'+esc(course.end)+
   '</span><small>教室：'+esc(course.place||'学校未提供')+'</small></li>').join('')+'</ol>':empty('课表中没有可以核对的导入课程。'))+
  (skippedEvents.length?skippedCalendarMarkup(skippedEvents):'')+
  '<div class="import-issue-actions"><button type="button" class="primary" data-verify-week>'+t('查看本周课表')+'</button>'+reportImportButton()+'</div>';
 $('remove').hidden=true;
 actions.hidden=true;
 if(!$('dialog').open)$('dialog').showModal();
 $('fields').querySelector('[data-verify-week]')?.focus({preventScroll:true});
}
async function confirmTimetablePreview(options){
 if(saveButton.disabled||!options.result.events.length)return;
 if(options.revision!==revision){
  $('formSyncError').textContent='预览后课表有新变化，请重新导入查看。';
  return;
 }
 const {events,skipped}=options.result;
 const next=timetableUpdateState(events,skipped);
 delete next.timetableAlerts;
 if(options.url)next.timetableSubscription={updatedAt:Date.now(),host:options.host};
 else delete next.timetableSubscription;
 const folders=next.timetableImport.folders;
 const message='已导入 '+events.length+' 节课，新建 '+folders+' 个课程资料夹。'+(skipped?'跳过 '+skipped+' 条事件。':'');
 saveButton.disabled=true;
 try{
  if(await persist(next,message,options.url)){
   clearSubscriptionFailure();
   setSubscriptionMessage('');
   if(editing===options&&$('dialog').open)showTimetableVerification(next.timetableImport,options.result.skippedEvents,Boolean(options.url));
  }
 }finally{saveButton.disabled=false;}
}
function setSubscriptionMessage(message){
 subscriptionMessage=message;
 const element=$('subscriptionStatus');
 if(element)element.innerHTML=subscriptionStatusMarkup();
}
async function refreshTimetable({url,automatic=false}={}){
 if(subscriptionBusy||saving||!ready||!revision)return false;
 if(automatic&&(!$('content')||$('dialog').open||!data.timetableSubscription||!['home','classes'].includes(page)||
  Date.now()-data.timetableSubscription.updatedAt<30*60*1000||Date.now()-subscriptionAttempt<5*60*1000))return false;
 if(!url&&!data.timetableSubscription)return false;
 subscriptionBusy=true;
 subscriptionAttempt=Date.now();
 const expectedRevision=revision;
 setSubscriptionMessage('正在检查学校课表…');
 try{
  const response=await fetch('/api/timetable-subscription',{method:'POST',headers:{...journalHeaders,'Content-Type':'application/json'},body:JSON.stringify({url})});
  if(response.status===401||response.status===403){location.reload();return false;}
  const result=await response.json();
  if(!response.ok)throw Error(subscriptionErrors[result.error]??'暂时无法刷新课表。');
  if(revision!==expectedRevision){
   setSubscriptionMessage('课表正在其他设备更新，请再刷新一次。');
   return false;
  }
  const preview=importTimetable(result.calendar,'preview');
  if(!url&&!preview.events.length&&(!preview.skippedEvents.length||preview.skippedEvents.some(item=>item.reason!=='日历已取消此事件'))){
   const message='学校日历没有返回可更新的课程。';
   rememberSubscriptionFailure(message);
   if(!automatic&&!$('dialog').open)showImportIssue('subscription',message,preview.skippedEvents);
   return false;
  }
  if(url){
   if(!$('dialog').open||editing?.type!=='timetable-subscription')return false;
   $('formSyncError').textContent='';
   showTimetablePreview(preview,{url,host:result.host});
   setSubscriptionMessage('');
   return true;
  }
  const {events,skipped}=preview;
  const next=timetableUpdateState(events,skipped);
  next.timetableSubscription={updatedAt:Date.now(),host:result.host};
  saveSubscriptionChanges(next,preview);
  const message='已更新 '+events.length+' 节课。'+(skipped?'跳过 '+skipped+' 条事件。':'');
  if(!await persist(next,automatic?undefined:message,url)){
   rememberSubscriptionFailure('已读取学校日历，但未能保存课表，请重试。');
   return false;
  }
  clearSubscriptionFailure();
  setSubscriptionMessage(automatic?'':message);
  if(!automatic&&skipped&&!$('dialog').open)showImportIssue('subscription',message,preview.skippedEvents);
  return true;
 }catch(error){
  rememberSubscriptionFailure(error.message||'暂时无法刷新课表。');
  if(!automatic&&(url?editing?.type==='timetable-subscription'&&$('dialog').open:!$('dialog').open))showImportIssue('subscription',error.message||'暂时无法刷新课表。');
  return false;
 }finally{subscriptionBusy=false;}
}
async function stopTimetableSubscription(){
 if(subscriptionBusy||!data.timetableSubscription||!confirm('停止自动刷新？已经导入的课表会保留。'))return;
 const next={...data};
 delete next.timetableSubscription;
 delete next.timetableAlerts;
 if(await persist(next,'已停止课表订阅',null)){
  clearSubscriptionFailure();
  setSubscriptionMessage('');
 }
}
async function dismissStartGuide(button){
 button.disabled=true;
 if(await persist({...data,startGuideDismissed:true},'以后可以在「我的课表」导入课表')){
  const heading=$('weekAgenda')?.querySelector('h2');
  if(heading){
   heading.tabIndex=-1;
   heading.focus({preventScroll:true});
  }
 }else button.disabled=false;
}
function homeTimetableImport(){
 const summary=data.timetableImport;
 if(summary){
  return '<section class="panel timetable-start timetable-result" aria-label="课表导入结果"><div><h2>课表已导入</h2><p>已导入 <strong>'+esc(summary.sessions)+' 节课</strong>，新建 <strong>'+esc(summary.folders)+' 个课程资料夹</strong>。'+(summary.skipped?'另有 '+esc(summary.skipped)+' 条事件跳过。':'')+'</p></div>'+
   '<div class="timetable-start-actions"><button class="link" data-go="classes">查看课表</button><button class="link" data-go="notes">查看课程</button></div></section>';
 }
 if(data.startGuideDismissed||data.tabula?.length||data.classes.some(course=>!isExampleCourse(course)))return '';
 return '<section class="panel timetable-start"><div><h2>'+t('开始使用')+'</h2><p>导入学校课表，或者先记下一件要做的事。</p></div>'+
  '<div class="timetable-start-actions start-guide-actions"><button class="primary" data-import>'+t('导入我的课表')+'</button><button class="link" data-add-first-todo>先添加一项待办</button><button class="link" data-dismiss-start-guide>稍后设置</button></div>'+
  '<div class="timetable-start-guide"><div class="timetable-start-actions"><button class="link" data-add="timetable-subscription">'+t('添加订阅链接')+'</button><button class="link" data-add="classes">手动添加课程</button></div>'+
  calendarGuide('classes')+'</div><input id="tabulaFile" type="file" accept=".ics,text/calendar" hidden></section>';
}
const tripFilters={term:'',country:''};
const tripPhotoUrl=id=>'/api/trip-photo/'+encodeURIComponent(id);
const knownOriginalCurrencies=Intl.supportedValuesOf?.('currency');
const originalCurrencyFormatter=currency=>new Intl.NumberFormat('en-GB',{style:'currency',currency,currencyDisplay:'code'});
function originalMoneyLabel(item){
 if(!Number.isFinite(item.originalAmount)||!/^[A-Z]{3}$/.test(item.originalCurrency??''))return '';
 return originalCurrencyFormatter(item.originalCurrency).format(item.originalAmount);
}
function readOriginalMoney(values,record){
 const raw=String(values.get('originalAmount')??'').trim();
 const currency=String(values.get('originalCurrency')??'').trim().toUpperCase();
 if(!raw&&!currency)return '';
 if(!raw||!currency)return '请同时填写原币币种和金额。';
 if(!/^[A-Z]{3}$/.test(currency)||(knownOriginalCurrencies&&!knownOriginalCurrencies.includes(currency))){
  return '请输入有效的三字母币种代码，例如 EUR 或 JPY。';
 }
 const amount=Number(raw);
 const digits=originalCurrencyFormatter(currency).resolvedOptions().maximumFractionDigits;
 const scale=10**digits;
 const units=Math.round(amount*scale);
 if(!Number.isSafeInteger(units)||units<1||Math.abs(amount-units/scale)>1e-9){
  return digits?'请输入大于零的原币金额，最多 '+digits+' 位小数。':'请输入大于零的原币整数金额。';
 }
 record.originalCurrency=currency;
 record.originalAmount=units/scale;
 return '';
}
function tripCostsMarkup(trip,manage=true){
 const expenses=data.money.filter(item=>item.kind==='支出'&&item.tripId===trip.id);
 const totals=new Map();
 for(const item of expenses){
  const category=item.category||'其他';
  totals.set(category,(totals.get(category)??0)+Math.round(item.amount*100));
 }
 const total=[...totals.values()].reduce((sum,amount)=>sum+amount,0);
 const originalRows=expenses.flatMap(item=>{
  const original=originalMoneyLabel(item);
  return original?['<li><strong>'+esc(item.name)+'</strong><small>'+esc(item.due)+' · 原价 '+esc(original)+' · 实扣 '+esc(pounds(item.amount))+'</small></li>']:[];
 }).join('');
 return '<div class="trip-costs"><div class="trip-costs-heading"><div><p>旅行支出</p>'+
  (expenses.length?'<strong>'+esc(pounds(total/100))+'</strong> <small>'+expenses.length+' 笔</small>':'<small>还没有关联支出</small>')+
  '</div>'+(manage?'<button type="button" class="link" data-trip-expenses="'+esc(trip.id)+'">'+(expenses.length?'管理关联':'关联账本支出')+'</button>':'')+'</div>'+
  (totals.size?'<ul>'+[...totals].map(([category,amount])=>'<li>'+esc(category)+' <strong>'+esc(pounds(amount/100))+'</strong></li>').join('')+'</ul>':'')+
  (originalRows?'<details class="trip-original-costs"><summary>查看原币支出</summary><ul>'+originalRows+'</ul></details>':'')+'</div>';
}
function openTripExpenses(id){
 const trip=data.trips.find(item=>item.id===id);
 if(!trip)return;
 const expenses=data.money.filter(item=>item.kind==='支出'&&(!item.tripId||item.tripId===id));
 const byRelevance=item=>item.tripId===id?0:item.due>=trip.start&&item.due<=(trip.end||trip.start)?1:2;
 expenses.sort((a,b)=>byRelevance(a)-byRelevance(b)||String(b.due).localeCompare(String(a.due)));
 editing={type:'trip-expenses',id};
 $('formTitle').textContent='关联支出 · '+trip.name;
 $('formSyncError').textContent='';
 $('fields').innerHTML=expenses.length?
  '<p class="hint">勾选要关联的支出，取消勾选即可解除关联。旅行日期内的支出优先显示，也可以选提前买的车票和住宿。</p>'+
  '<label>搜索名称、分类或日期<input type="search" id="tripExpenseSearch"></label>'+
  '<div id="tripExpenseList">'+expenses.map(item=>'<label class="import-item"><input type="checkbox" name="tripExpense" value="'+esc(item.id)+'"'+(item.tripId===id?' checked':'')+'>'+
   '<span><strong>'+esc(item.name)+'</strong><small>'+esc([item.due,item.category,pounds(item.amount)].filter(Boolean).join(' · '))+'</small></span></label>').join('')+'</div>'+
  '<p id="tripExpenseNoMatch" class="hint" hidden>没有匹配的支出。</p>':
  '<p class="hint">暂无可关联的支出。你可以先在财务管理里记一笔支出，或解除该笔支出与其他旅行的关联。</p><button type="button" class="link" data-trip-ledger>前往财务管理</button>';
 $('remove').hidden=true;
 saveButton.textContent='保存关联';
 actions.hidden=!expenses.length;
 $('dialog').showModal();
}
async function saveTripExpenses(id,values){
 if(!data.trips.some(trip=>trip.id===id))return;
 const selected=new Set(values.getAll('tripExpense'));
 const money=data.money.map(item=>{
  if(item.kind!=='支出'||(item.tripId&&item.tripId!==id))return item;
  if(selected.has(item.id))return {...item,tripId:id,kept:true};
  if(item.tripId!==id)return item;
  const {tripId,...expense}=item;
  return expense;
 });
 if(await persist({...data,money},'旅行支出关联已保存')){
  $('dialog').close();
  [...document.querySelectorAll('[data-trip-expenses]')].find(button=>button.dataset.tripExpenses===id)?.focus({preventScroll:true});
 }
}
const cityKey=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
const regionNames=['zh','en'].map(locale=>new Intl.DisplayNames([locale],{type:'region'}));
const mapCountryAliases={uk:'GB',英国:'GB',英國:'GB',england:'GB',scotland:'GB',wales:'GB',英格兰:'GB',苏格兰:'GB',威尔士:'GB',usa:'US',美国:'US',美國:'US',中国:'CN',中國:'CN'};
let cityIndex;
function tripPlace(trip){
 if(Number.isFinite(trip.latitude)&&Number.isFinite(trip.longitude))return [trip.latitude,trip.longitude];
 if(!cityIndex){
  cityIndex=new Map();
  for(const [names,country,lat,lon] of globalThis.footprintData?.cities??[]){
   for(const name of new Set(names.map(cityKey))){
    if(!cityIndex.has(name))cityIndex.set(name,[]);
    cityIndex.get(name).push({country,lat,lon});
   }
  }
 }
 const country=cityKey(trip.country);
 const matches=(cityIndex.get(cityKey(trip.name))??[]).filter(place=>!country||
  Object.hasOwn(mapCountryAliases,country)&&mapCountryAliases[country]===place.country||
  country===cityKey(place.country)||regionNames.some(names=>/^[A-Z]{2}$/.test(place.country)&&cityKey(names.of(place.country))===country));
 if(matches.length===1)return [matches[0].lat,matches[0].lon];
 return null;
}
function footprintMarkup(pins='',attribute='',viewBox='0 0 720 360'){
 return '<svg class="footprint-map" viewBox="'+viewBox+'" '+attribute+'><path class="footprint-land" fill-rule="evenodd" d="'+
  (globalThis.footprintData?.land??'')+'"/>'+pins+'</svg>';
}
function visitedCities(trips){
 const cities=new Map();
 for(const trip of trips){
  const place=tripPlace(trip);
  const key=place?'geo:'+place.join(','):'name:'+JSON.stringify([cityKey(trip.name),cityKey(trip.country)]);
  if(!cities.has(key))cities.set(key,{key,place,name:trip.name,country:trip.country,trips:[]});
  cities.get(key).trips.push(trip);
 }
 return [...cities.values()];
}
function footprintPanel(trips){
 const cities=visitedCities(trips.filter(trip=>trip.start<=date));
 const points=cities.filter(city=>city.place).map(city=>{
  const [lat,lon]=city.place;
  return {city,x:(lon+180)*2,y:(90-lat)*2};
 });
 let viewBox='0 0 720 360';
 let radius=4;
 if(points.length){
  const xs=points.map(point=>point.x),ys=points.map(point=>point.y);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const width=Math.min(720,Math.max(110,right-left+32,(bottom-top+22)*2));
  const height=width/2;
  const x=Math.max(0,Math.min(720-width,(left+right-width)/2));
  const y=Math.max(0,Math.min(360-height,(top+bottom-height)/2));
  viewBox=[x,y,width,height].join(' ');
  radius=width/150;
 }
 const pins=points.map(({city,x,y})=>
  '<circle class="footprint-pin" cx="'+x+'" cy="'+y+'" r="'+radius+'" data-footprint-city="'+esc(city.key)+'"><title>'+esc(city.name)+'</title></circle>'
 ).join('');
 const links=cities.map(city=>'<button type="button" class="link" data-footprint-city="'+esc(city.key)+'">'+esc(city.name)+(city.place?'':' · 未定位')+'</button>').join('');
 return '<section class="panel full"><div class="panel-head"><h2>足迹地图</h2><span class="chip">'+cities.length+' 个城市</span></div>'+
  footprintMarkup(pins,'aria-hidden="true"',viewBox)+(links?'<div class="footprint-city-list">'+links+'</div>':empty('记录去过的城市后，就能在这里查看足迹。'))+
  (cities.some(city=>!city.place)?'<p class="hint">未定位的城市可在旅行记录里补充国家或地区，或手动标记地图位置。</p>':'')+
  '<small class="footprint-credit">地图数据 · Natural Earth</small></section>';
}
function openFootprintCity(key){
 const range=page==='review'?reviewRange():null;
 const city=visitedCities(data.trips.filter(trip=>trip.start<=(range?.end??date)&&(!range||(trip.end||trip.start)>=range.start))).find(item=>item.key===key);
 if(!city)return;
 editing={type:'footprint-city'};
 $('formTitle').textContent=city.name+(city.country?' · '+city.country:'');
 $('formSyncError').textContent='';
 $('fields').innerHTML=city.trips.slice().sort((a,b)=>b.start.localeCompare(a.start)).map(trip=>
  '<article class="footprint-trip"><h3>'+esc([trip.start,trip.end].filter(Boolean).join(' 至 '))+'</h3>'+
  (trip.photo?'<img src="'+esc(tripPhotoUrl(trip.photo))+'" alt="'+esc(trip.name)+'的旅行照片" loading="lazy">':'')+
  (trip.memory?'<p>'+esc(trip.memory)+'</p>':'')+tripCostsMarkup(trip,false)+'</article>').join('');
 $('remove').hidden=true;
 actions.hidden=true;
 if(!$('dialog').open)$('dialog').showModal();
}
function monthlyReview(){
 const range=reviewRange();
 const {month,start,end}=range;
 const current=month===date.slice(0,7);
 const zone=journalTimeZone();
 const completed=data.todos.filter(item=>item.done&&Number.isFinite(Date.parse(item.completedAt)))
  .map(item=>({...item,finished:zonedParts(new Date(item.completedAt),zone).due}))
  .filter(item=>item.finished>=start&&item.finished<=end).sort((a,b)=>b.completedAt.localeCompare(a.completedAt));
 const cities=visitedCities(data.trips.filter(trip=>trip.start<=end&&(trip.end||trip.start)>=start));
 const categories=ledgerCategories();
 const expenseTotals=monthlyExpenseTotals(categories,range);
 const total=[...expenseTotals.values()].reduce((sum,cents)=>sum+cents,0);
 const spending=[...expenseTotals].sort((a,b)=>b[1]-a[1]).map(([category,cents])=>{
  const [symbol,color]=categories.get(category);
  const percent=total?Math.round(cents/total*100):0;
  return '<li style="--category-color:'+color+'"><span>'+symbol+' '+esc(category)+'</span><strong>'+pounds(cents/100)+'</strong><small>'+percent+'%</small><span class="spending-bar" aria-hidden="true"><i style="width:'+percent+'%"></i></span></li>';
 }).join('');
 const heading='<div class="pagehead"><div><h1>'+(current?'本月回顾':'往月回顾')+'</h1><p role="status">'+esc(month.replace('-', ' 年 '))+' 月 · '+esc(start)+' 至 '+esc(end)+'</p></div></div>';
 const controls='<div class="panel review-month-controls" aria-label="选择回顾月份">'+
  '<button type="button" class="link" data-review-month="-1">上一月</button>'+
  '<button type="button" class="link" data-review-month="0"'+(current?' disabled':'')+'>本月</button>'+
  '<button type="button" class="link" data-review-month="1"'+(current?' disabled':'')+'>下一月</button></div>';
 return heading+controls+'<div class="review-grid"><section class="panel"><h2>已完成待办 · '+completed.length+' 项</h2>'+
  (completed.length?'<ul class="review-list">'+completed.map(item=>'<li><span>'+esc(item.name)+'</span><small>'+esc(item.finished)+'</small></li>').join('')+'</ul>':empty('该月暂无有完成日期的待办。'))+
  (data.todos.some(item=>item.done&&!item.completedAt)?'<p class="hint">旧的已完成待办缺少完成日期，仍可在待办列表查看。</p>':'')+'</section>'+
  '<section class="panel"><h2>当月支出 · '+pounds(total/100)+'</h2>'+
  (spending?'<ul class="review-list review-spending">'+spending+'</ul>':empty('该月暂无支出。'))+'</section>'+
  '<section class="panel">'+categoryBudgetMarkup({totals:expenseTotals,range})+
  (month<budgetHistoryStart?'<p class="hint">分类预算历史从 2026 年 12 月开始记录。</p>':'')+'</section>'+
  '<section class="panel"><div class="panel-head"><h2>去过的城市 · '+cities.length+' 个</h2><button class="link" data-go="trips">查看足迹地图</button></div>'+
  (cities.length?'<div class="footprint-city-list">'+cities.map(city=>'<button type="button" class="link" data-footprint-city="'+esc(city.key)+'">'+esc(city.name)+'</button>').join('')+'</div>':empty('该月暂无旅行记录。'))+'</section></div>';
}
function tripsPanel(trips){
 if(!trips.length)return '<div class="trip-empty">'+icon('trips')+'<h2>记录第一次旅行</h2><p>从一次周末短途旅行开始，记下你去过的地方。</p></div>';
 const filters=[['term','学期','全部学期'],['country','国家或地区','全部国家或地区']].map(([field,label,all])=>{
  const choices=[...new Set(trips.map(trip=>trip[field]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  if(!choices.includes(tripFilters[field]))tripFilters[field]='';
  return '<label>'+label+'<select data-trip-filter="'+field+'"><option value="">'+all+'</option>'+choices.map(value=>'<option value="'+esc(value)+'"'+(tripFilters[field]===value?' selected':'')+'>'+esc(value)+'</option>').join('')+'</select></label>';
 }).join('');
 const visible=trips.filter(trip=>(!tripFilters.term||trip.term===tripFilters.term)&&(!tripFilters.country||trip.country===tripFilters.country))
  .sort((a,b)=>b.start.localeCompare(a.start));
 const destinations=new Set(visible.map(trip=>JSON.stringify([trip.name.toLowerCase(),trip.country.toLowerCase()])));
 const cards=visible.map(trip=>{
  const dates=trip.start+(trip.end&&trip.end!==trip.start?' 至 '+trip.end:'');
  const details=[trip.country,trip.term].filter(Boolean).map(esc).join(' · ');
  return '<article class="trip-card">'+(trip.photo?'<img src="'+esc(tripPhotoUrl(trip.photo))+'" alt="'+esc(trip.name)+'的旅行照片" loading="lazy">':'')+
   '<div class="trip-card-body"><div class="trip-card-head"><div><p class="trip-date">'+icon('trips')+esc(dates)+'</p><h2>'+esc(trip.name)+'</h2></div>'+
   '<button class="link" data-edit="trips" data-id="'+esc(trip.id)+'" aria-label="编辑 '+esc(trip.name)+'">'+t('编辑')+'</button></div>'+
   (details?'<p class="hint">'+details+'</p>':'')+(trip.memory?'<p class="trip-story">'+esc(trip.memory)+'</p>':'')+
   (trip.tip?'<aside class="trip-tip"><strong>给同学的小建议</strong><p>'+esc(trip.tip)+'</p></aside>':'')+tripCostsMarkup(trip)+'</div></article>';
 }).join('');
 return '<div class="trip-filters">'+filters+'<span class="chip">'+destinations.size+' 个目的地</span></div>'+
  (cards?'<div class="trip-grid">'+cards+'</div>':'<p class="hint">这个筛选范围内没有旅行记录。</p>');
}
document.addEventListener('change',event=>{
 const field=event.target.dataset.tripFilter;
 if(field!=='term'&&field!=='country')return;
 tripFilters[field]=event.target.value;
 const scroll=window.scrollY;
 render();
 document.querySelector('[data-trip-filter="'+field+'"]').focus({preventScroll:true});
 window.scrollTo(window.scrollX,scroll);
});
function removeTripPhoto(id){
 if(id)void fetch(tripPhotoUrl(id),{method:'DELETE',headers:journalHeaders}).catch(()=>{});
}
async function saveTrip(record,values,edit){
 if(saveButton.disabled)return;
 const error=$('formSyncError');
 error.textContent='';
 if(record.end&&record.end<record.start){error.textContent='结束日期不能早于出发日期。';return;}
 const latitude=String(values.get('latitude')??'').trim();
 const longitude=String(values.get('longitude')??'').trim();
 if(latitude||longitude){
  const lat=Number(latitude),lon=Number(longitude);
  if(!latitude||!longitude||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){
   error.textContent='请填写有效的纬度（-90 到 90）和经度（-180 到 180）。';
   return;
  }
  record.latitude=lat;
  record.longitude=lon;
 }
 const file=values.get('tripPhoto');
 if(file?.size>8*1024*1024){error.textContent='请选择不超过 8 MB 的照片。';return;}
 let uploaded;
 const previous=edit.record?.photo;
 const startRevision=revision;
 record.photo=values.has('removeTripPhoto')?'':previous??'';
 saveButton.disabled=true;
 try{
  if(file?.size){
   error.textContent='正在上传照片…';
   uploaded=crypto.randomUUID();
   const response=await fetch(tripPhotoUrl(uploaded),{method:'POST',headers:journalHeaders,body:file});
   if(!response.ok)throw Error(response.status===415?'照片须为 JPG、PNG 或 WebP 格式。':'照片上传失败，请重试。');
   record.photo=uploaded;
  }
  if(!$('dialog').open||editing!==edit){removeTripPhoto(uploaded);return;}
  if(revision!==startRevision){removeTripPhoto(uploaded);showConflict();return;}
  error.textContent='';
  const item={...record,id:edit.id??crypto.randomUUID(),kept:true};
  const trips=edit.id?data.trips.map(trip=>trip.id===edit.id?item:trip):[...data.trips,item];
  if(await persist({...data,trips},'旅行记录已保存')){
   if(previous&&!data.trips.some(trip=>trip.photo===previous))removeTripPhoto(previous);
   if(uploaded&&!data.trips.some(trip=>trip.photo===uploaded))removeTripPhoto(uploaded);
   if(editing===edit)$('dialog').close();
  }else removeTripPhoto(uploaded);
 }catch(failure){
  removeTripPhoto(uploaded);
  if(editing===edit)error.textContent=failure.message||'照片上传失败，请重试。';
 }finally{saveButton.disabled=false;}
}
const homeDisclosureKey=key+':home-disclosures';
let homeDisclosureState={};
try{homeDisclosureState=JSON.parse(localStorage.getItem(homeDisclosureKey))??{};}catch{}
function homeDisclosureAttributes(id,defaultOpen){
 const saved=homeDisclosureState[id];
 const open=typeof saved==='boolean'?saved:defaultOpen;
 return ' data-home-disclosure="'+id+'" data-default-open="'+defaultOpen+'"'+(open?' open':'');
}
function homeDisclosure(id,label,body,{defaultOpen=true,meta=''}={}){
 return '<details class="panel home-disclosure"'+homeDisclosureAttributes(id,defaultOpen)+'><summary><span>'+esc(t(label))+'</span>'+
  (meta?'<small>'+esc(meta)+'</small>':'')+'</summary><div class="home-disclosure-body">'+body+'</div></details>';
}
document.addEventListener('toggle',event=>{
 const el=event.target;
 const id=el.dataset?.homeDisclosure;
 if(!id||!el.isConnected)return;
 const previous=homeDisclosureState[id]??(el.dataset.defaultOpen==='true');
 if(previous===el.open)return;
 homeDisclosureState={...homeDisclosureState,[id]:el.open};
 try{localStorage.setItem(homeDisclosureKey,JSON.stringify(homeDisclosureState));}catch{}
},true);
let homeSearchQuery='';
const homeSearchCourseAliases=[
 ['概率论','概率','probability'],['统计学','统计','statistics'],
 ['线性代数','linear algebra'],['微积分','calculus']
];
function findHomeMatches(query){
 const tokens=normalizeFilename(query.trim()).split(/\s+/).filter(Boolean);
 const matches=(...fields)=>{
  const text=normalizeFilename(fields.filter(Boolean).join(' '));
  const aliases=homeSearchCourseAliases.filter(group=>group.some(alias=>text.includes(alias))).flat();
  return tokens.every(token=>text.includes(token)||aliases.some(alias=>alias.includes(token)));
 };
 const clock=journalClock();
 const courses=new Map();
 for(const course of courseRecords()){
  if(isExampleCourse(course)||!matches(course.name,course.code,course.place))continue;
  const upcoming=nextCourseDate(course,clock);
  const day=upcoming||course.date;
  if(!day)continue;
  const key=normalizeFilename(course.name);
  const candidate={...course,day,upcoming:Boolean(upcoming),sortKey:day+'T'+course.start};
  const previous=courses.get(key);
  if(!previous||candidate.upcoming&&!previous.upcoming||
     candidate.upcoming===previous.upcoming&&(candidate.upcoming?candidate.sortKey<previous.sortKey:candidate.sortKey>previous.sortKey)){
   courses.set(key,candidate);
  }
 }
 return {
  courses:[...courses.values()].sort((a,b)=>Number(b.upcoming)-Number(a.upcoming)||(a.upcoming?a.sortKey.localeCompare(b.sortKey):b.sortKey.localeCompare(a.sortKey))),
  work:sortWork(data.work.filter(item=>matches(item.name,coursework(item),item.courseName))),
  exams:sortWork(data.exams.filter(item=>matches(item.name,item.subject,item.place))),
  folders:ordered(data.notes.filter(item=>!item.archived&&matches(item.name,item.code,item.term)),'name')
 };
}
function homeSearchMarkup(query){
 if(!query.trim())return '';
 const result=findHomeMatches(query);
 const total=Object.values(result).reduce((sum,items)=>sum+items.length,0);
 const resultButton=(name,detail,attrs)=>'<button type="button" class="row home-search-result" '+attrs+'><span class="row-label"><strong>'+
  esc(name)+'</strong><small>'+esc(detail)+'</small></span><span aria-hidden="true">›</span></button>';
 const groups=[
  ['课表',result.courses,item=>resultButton(item.name,[item.day,item.start+'–'+item.end,item.place].filter(Boolean).join(' · '),
   'data-go="classes" data-upcoming-week="'+Math.floor((weekday+delta(item.day))/7)+'"')],
  ['作业',result.work,item=>resultButton(item.name,[coursework(item),shownDue(item),workIsSubmitted(item)?'已提交':workSubmissionState(item)==='ready'?'待提交':''].filter(Boolean).join(' · '),
   'data-edit="work" data-id="'+esc(item.id)+'"')],
  ['考试',result.exams,item=>resultButton(item.name,[item.subject,shownDue(item),item.place].filter(Boolean).join(' · '),
   'data-edit="exams" data-id="'+esc(item.id)+'"')],
  ['课程资料夹',result.folders,item=>resultButton(item.name,[item.code,item.term,isPastCourse(item)?'往期课程':''].filter(Boolean).join(' · '),
   'data-note-course="'+esc(item.id)+'"')]
 ];
 return '<p class="hint" role="status">'+(total?'找到 '+total+' 条结果':'没有匹配的结果。可以试试课程代码或更短的关键词。')+'</p>'+
  groups.filter(([,items])=>items.length).map(([label,items,format])=>
   '<section class="home-search-group"><h3>'+label+' · '+items.length+'</h3>'+items.slice(0,5).map(format).join('')+
   (items.length>5?'<p class="hint">显示前 5 条，输入更具体的关键词可缩小范围。</p>':'')+'</section>'
  ).join('');
}
function homeSearchCard(){
 return homeDisclosure('search','搜索你的记录','<label class="home-search-label"><input id="homeSearch" type="search" maxlength="100" aria-label="搜索你的记录" value="'+
  esc(homeSearchQuery)+'" placeholder="搜课表、作业、考试或资料夹"></label><div id="homeSearchResults">'+homeSearchMarkup(homeSearchQuery)+'</div>');
}
function schoolLinksCard(){
 const links=(data.schoolLinks??[]).filter(item=>item.pinned).flatMap(item=>{
  const url=safeExternalHttpsUrl(item.url);
  return url?['<a class="link school-shortcut" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+
   '<span>'+esc(item.name)+'</span><span aria-hidden="true">↗</span></a>']:[];
 });
 return homeDisclosure('school','学校常用链接','<div class="home-disclosure-actions">'+
  '<button type="button" class="link" data-manage-school-links>'+(data.schoolLinks?.length?'管理链接':'添加链接')+'</button></div>'+
  (links.length?'<div class="school-shortcuts">'+links.join('')+'</div>':empty('把常用的 Moodle、图书馆或学生门户固定在这里。')),
  {defaultOpen:links.length>0,meta:links.length?links.length+' 个已固定':''});
}
function openSchoolLinks(){
 editing={type:'school-links'};
 $('formTitle').textContent='学校常用链接';
 $('formSyncError').textContent='';
 const links=data.schoolLinks??[];
 $('fields').innerHTML=links.map(item=>{
  const url=safeExternalHttpsUrl(item.url);
  return '<div class="school-link-row"><span class="row-label"><strong>'+esc(item.name)+'</strong><small>'+esc(url?new URL(url).hostname:'网址无法识别')+'</small></span>'+
   '<button type="button" class="link" data-pin-school-link="'+esc(item.id)+'" aria-label="固定 '+esc(item.name)+' 到首页" aria-pressed="'+Boolean(item.pinned)+'">'+
   (item.pinned?'已固定':'固定')+'</button><button type="button" class="link" data-edit-school-link="'+esc(item.id)+'">'+t('编辑')+'</button></div>';
 }).join('')+'<button type="button" class="primary" data-add-school-link>＋ 添加链接</button>';
 $('remove').hidden=true;
 actions.hidden=true;
 if(!$('dialog').open)$('dialog').showModal();
 else $('fields').querySelector('button')?.focus();
}
function openSchoolLinkEditor(id){
 const item=id?data.schoolLinks?.find(link=>link.id===id):null;
 if(id&&!item)return;
 editing={type:'school-link',id};
 $('formTitle').textContent=item?'编辑学校链接':'添加学校链接';
 $('formSyncError').textContent='';
 $('fields').innerHTML=control(['name','名称',{maxlength:60}],item)+
  control(['url','学校网址（https://）',{type:'url',maxlength:2048}],item)+
  control(['pinned','固定在首页',{type:'checkbox',value:true}],item)+
  '<div class="school-link-editor-actions"><button type="button" class="link" data-manage-school-links>返回链接列表</button>'+
  (id?'<button type="button" class="link delete" data-delete-school-link="'+esc(id)+'">删除链接</button>':'')+'</div>';
 $('remove').hidden=true;
 saveButton.textContent='保存链接';
 saveButton.disabled=false;
 actions.hidden=false;
 $('fields').querySelector('input')?.focus();
}
async function saveSchoolLink(values,edit){
 if(saveButton.disabled)return;
 const name=String(values.get('name')??'').trim();
 const url=safeExternalHttpsUrl(values.get('url'));
 if(!name||name.length>60||!url){
  $('formSyncError').textContent='请填写名称和有效的 https:// 学校网址。';
  return;
 }
 const item={id:edit.id??crypto.randomUUID(),name,url,pinned:values.has('pinned')};
 const previous=data.schoolLinks??[];
 const schoolLinks=edit.id?previous.map(link=>link.id===edit.id?item:link):[...previous,item];
 saveButton.disabled=true;
 try{
  if(await persist({...data,schoolLinks},'学校链接已保存')&&editing===edit&&$('dialog').open)openSchoolLinks();
 }finally{if(editing===edit)saveButton.disabled=false;}
}
async function updateSchoolLink(id,button,remove=false){
 const links=data.schoolLinks??[];
 const item=links.find(link=>link.id===id);
 if(!item||remove&&!confirm('删除链接「'+item.name+'」？'))return;
 const schoolLinks=remove?links.filter(link=>link.id!==id):links.map(link=>link.id===id?{...link,pinned:!link.pinned}:link);
 const current=editing;
 button.disabled=true;
 if(await persist({...data,schoolLinks},remove?'链接已删除':item.pinned?'已取消固定':'已固定到首页')){
  if(editing===current&&$('dialog').open)openSchoolLinks();
 }else button.disabled=false;
}
const homeCardLabels={agenda:'接下来 7 天',today:'今天做',budget:'本月预算'};
function homeCardOrder(saved){
 const order=Array.isArray(saved)?saved.filter(key=>Object.hasOwn(homeCardLabels,key)):[];
 return [...new Set([...order,...Object.keys(homeCardLabels)])];
}
function homeTodayCard(){
 const todos=data.todos.filter(item=>todayTodoReason(item)).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
 const rows=todos.slice(0,4).map(item=>'<div class="assignment-row"><button type="button" class="row" data-edit="todos" data-id="'+esc(item.id)+'">'+
  '<span class="row-label"><strong>'+esc(item.name)+'</strong><small>'+esc(t(todayTodoReason(item)))+'</small></span></button>'+todoCheckbox(item)+'</div>').join('');
 return homeDisclosure('today','今天做','<div class="home-today" id="homeToday"><div class="home-disclosure-actions">'+
  '<button type="button" class="link" data-go="todos">'+t('查看待办')+'</button></div>'+
  (rows||empty('今天没有安排的待办。'))+'</div>',{meta:todos.length+' 项'});
}
function homeBudgetCard(){
 const spending=moneyTotal('支出');
 const hasBudget=data.budgetEdited||data.budget>0;
 const remaining=Math.round(data.budget*100)-Math.round(spending*100);
 const budgetItems=categoryBudgetsFor(date.slice(0,7));
 const totals=budgetItems.length?monthlyExpenseTotals(ledgerCategories()):null;
 const warnings=totals?budgetWarningRows(budgetItems,totals,data.budgetReminderCategories??[]):[];
 const warningCategories=new Set(warnings.map(warning=>warning.category));
 const warningLabel=({category,remaining})=>category+(remaining<0?'超出 '+pounds(-remaining/100):remaining===0?'预算已用完':'还剩 '+pounds(remaining/100));
 const warningRows=warnings.map(warning=>'<li'+(warning.remaining<0?' class="over-budget"':'')+'>'+icon('bell')+
  '<strong>'+esc(warningLabel(warning))+'</strong></li>').join('');
 const summary=warnings.length?warningLabel(warnings[0])+(warnings.length>1?' 等 '+warnings.length+' 项':''):'';
 const categoryRows=budgetItems.filter(item=>!warningCategories.has(item.category)).slice(0,3).map(({category,cents})=>{
  const balance=cents-(totals.get(category)??0);
  return '<li><span>'+esc(category)+'</span><strong>'+(balance<0?'超出 ':'剩余 ')+pounds(Math.abs(balance)/100)+'</strong></li>';
 }).join('');
 return homeDisclosure('budget','本月预算','<div class="home-budget"><div class="home-disclosure-actions"><button type="button" class="link" data-go="money">'+t('查看财务')+'</button></div>'+
  (hasBudget?'<p>预算 '+pounds(data.budget)+' · 已花 '+pounds(spending)+' · <strong>'+(remaining<0?'超出 ':'剩余 ')+pounds(Math.abs(remaining)/100)+'</strong></p>':
   '<p>本月已花 <strong>'+pounds(spending)+'</strong>'+(budgetItems.length?'':' · 尚未设置预算')+'</p>')+
  (warningRows?'<ul class="home-budget-reminders" aria-label="预算提醒">'+warningRows+'</ul>':'')+
  (categoryRows?'<ul class="home-budget-categories">'+categoryRows+'</ul>':'')+'</div>',{defaultOpen:false,meta:summary});
}
function homeCardsMarkup(agenda){
 const cards={
  agenda:homeDisclosure('agenda','接下来 7 天','<div class="week-agenda" id="weekAgenda">'+agenda+'</div>'),
  today:homeTodayCard(),budget:homeBudgetCard()
 };
 return '<div class="home-card-tools"><button type="button" class="link" data-home-card-order>调整卡片顺序</button></div>'+
  '<div class="home-cards">'+homeCardOrder(data.homeCardOrder).map(key=>cards[key]).join('')+'</div>';
}
function homeOrderFields(order){
 $('fields').innerHTML='<p class="hint">下一节课固定在首页顶部。用上移、下移调整这三张卡片。</p>'+
  '<ol class="home-order-list">'+order.map((key,index)=>{
   const label=t(homeCardLabels[key]);
   return '<li><strong>'+label+'</strong><div>'+
    '<button type="button" class="link" data-home-card="'+key+'" data-home-move="-1" aria-label="上移 '+label+'"'+(index===0?' disabled':'')+'>↑ 上移</button>'+
    '<button type="button" class="link" data-home-card="'+key+'" data-home-move="1" aria-label="下移 '+label+'"'+(index===order.length-1?' disabled':'')+'>↓ 下移</button></div></li>';
  }).join('')+'</ol>';
}
function openHomeCardOrder(){
 editing={type:'home-card-order',order:homeCardOrder(data.homeCardOrder)};
 $('formTitle').textContent='调整卡片顺序';
 $('formSyncError').textContent='';
 homeOrderFields(editing.order);
 $('remove').hidden=true;
 saveButton.textContent='保存顺序';
 saveButton.disabled=false;
 actions.hidden=false;
 $('dialog').showModal();
}
function moveHomeCard(key,step){
 if(editing?.type!=='home-card-order'||![-1,1].includes(step))return;
 const {order}=editing;
 const from=order.indexOf(key);
 const to=from+step;
 if(from<0||to<0||to>=order.length)return;
 [order[from],order[to]]=[order[to],order[from]];
 homeOrderFields(order);
 const controls=[...$('fields').querySelectorAll('[data-home-card]')].filter(button=>button.dataset.homeCard===key&&!button.disabled);
 (controls.find(button=>Number(button.dataset.homeMove)===step)??controls[0])?.focus();
}
async function saveHomeCardOrder(edit){
 if(saveButton.disabled)return;
 saveButton.disabled=true;
 try{
  if(await persist({...data,homeCardOrder:[...edit.order]},'首页卡片顺序已保存')&&editing===edit&&$('dialog').open){
   $('dialog').close();
   document.querySelector('[data-home-card-order]')?.focus({preventScroll:true});
  }
 }finally{if(editing===edit)saveButton.disabled=false;}
}
const laundryOfficialUrl='https://wa.sqinsights.com/652210?room=5981';
const laundryFeedBase='https://vxpjcrk7iorjzymtfpuy5csrzm0rwugg.lambda-url.us-east-1.on.aws/rooms/';
function washAlertRoomId(url){
 const parsed=new URL(url);
 const rooms=parsed.searchParams.getAll('room');
 return parsed.origin==='https://wa.sqinsights.com'&&rooms.length===1&&/^\d{1,12}$/.test(rooms[0])?rooms[0]:'';
}
function currentLaundry(){
 const owner=canMigrate||document.querySelector('meta[name="journal-feedback-owner"]')?.content==='true';
 const item=Object.hasOwn(data,'laundryRoom')?data.laundryRoom:
  owner?{url:laundryOfficialUrl,name:'华威大学 · Sherbourne Five',live:true}:null;
 const url=safeExternalHttpsUrl(item?.url);
 if(!url)return null;
 return {url,name:item.name||new URL(url).hostname,room:item.live?washAlertRoomId(url):''};
}
async function readLaundryRoom(room){
 const response=await fetch(laundryFeedBase+room,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Laundry feed unavailable');
 const result=await response.json();
 if(String(result.room?.id)!==room||typeof result.room.room_name!=='string'||!result.room.room_name.trim()||
  !result.machines||typeof result.machines!=='object')throw Error('Unexpected laundry room');
 return result;
}
const laundryRunning=['IN_USE','ALMOST_DONE','LUCKY_CYCLE'];
const laundryLabels={AVAILABLE:'空闲',IN_USE:'运行中',ALMOST_DONE:'即将结束',LUCKY_CYCLE:'运行中',
 READY_TO_START:'待启动',DOOR_OPEN:'门已打开',COMPLETE:'已结束，待取衣',ERROR:'故障',NETWORK_ERROR:'离线',UNAVAILABLE:'不可用'};
let laundryState={room:'',machines:[],checked:0,busy:false,failed:false};
function setLaundryRoom(room){
 if(laundryState.room!==room)laundryState={room,machines:[],checked:0,busy:false,failed:false};
}
function homeLaundryCard(){
 const item=currentLaundry();
 if(!item||!data.laundryPinned)return '';
 return '<section class="panel home-laundry-card"><a class="home-laundry-link" href="#laundry">'+
  '<span class="home-laundry-title">'+icon('laundry')+'<strong>'+t('洗衣房')+'</strong><small>'+esc(item.name)+'</small></span>'+
  '<span id="homeLaundryStatus" role="status"></span><span class="home-laundry-action">'+t('查看洗衣房')+'</span></a></section>';
}
function homeLaundryStatus(item,state){
 if(!item.room)return t('请打开官方页面查看机器状态。');
 if(!state.checked)return t(state.failed?'暂时无法查询机器状态':'正在查询机器状态…');
 const groups=['洗衣机','烘干机'].flatMap(type=>{
  const machines=state.machines.filter(machine=>machine.type===type&&Object.hasOwn(laundryLabels,machine.status));
  if(!machines.length)return [];
  const count=machines.filter(machine=>machine.status==='AVAILABLE').length;
  return [appLanguage()==='en-GB'?t(type)+' · '+count+' available':type+' '+count+' 台空闲'];
 });
 const when=new Intl.DateTimeFormat(appLanguage(),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:journalTimeZone()}).format(state.checked);
 return (groups.join(' · ')||t('暂无可识别的洗衣机或烘干机状态'))+'\n'+
  (state.failed?t('刷新失败，显示上次结果')+' · ':'')+t('上次查询成功')+' · '+when;
}
function renderHomeLaundry(){
 const target=$('homeLaundryStatus');
 const item=currentLaundry();
 if(!target||!item)return;
 const text=homeLaundryStatus(item,laundryState);
 if(target.textContent!==text)target.textContent=text;
}
async function toggleLaundryPin(button){
 if(!currentLaundry())return;
 const pinned=!data.laundryPinned;
 button.disabled=true;
 if(await persist({...data,laundryPinned:pinned},t(pinned?'洗衣房已固定到首页':'已从首页取消固定'))){
  document.querySelector('[data-pin-laundry]')?.focus({preventScroll:true});
 }else button.disabled=false;
}
function laundryPanel(){
 const item=currentLaundry();
 const room=item?.room??'';
 setLaundryRoom(room);
 return '<div class="pagehead"><div><h1>'+t('洗衣房')+'</h1>'+(item?'<p>'+esc(item.name)+'</p>':'')+'</div>'+
  '<button type="button" class="primary" data-edit-laundry>'+t(item?'更换链接':'添加洗衣房链接')+'</button></div>'+
  (item?'<section class="panel full">'+(room?
   '<div class="panel-head laundry-heading"><h2>'+t('机器状态')+'</h2><button type="button" class="link" data-refresh-laundry>'+t('立即刷新')+'</button></div>'+
   '<p class="hint" id="laundryStatus" role="status"></p><div id="laundryMachines"></div>':
   '<p>请打开官方页面查看机器状态。</p>')+
   '<div class="laundry-room-actions"><a class="link" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">'+t('打开官方页面')+'</a>'+
   '<button type="button" class="link" data-pin-laundry aria-pressed="'+Boolean(data.laundryPinned)+'">'+t(data.laundryPinned?'从首页取消固定':'固定到首页')+'</button></div></section>':
   '<section class="panel full"><p>添加你宿舍的洗衣房网址。支持显示 Wash Alert 房间的机器状态，也可以保存其他平台的官方入口。</p></section>')+
  '<section class="panel full"><button type="button" class="link" data-laundry-reminder>'+t('手动设置取衣提醒')+'</button></section>';
}
function openLaundryEditor(){
 const item=currentLaundry();
 editing={type:'laundry-room'};
 $('formTitle').textContent=t(item?'更换洗衣房链接':'添加洗衣房链接');
 $('formSyncError').textContent='';
 $('fields').innerHTML=control(['url','洗衣房官方网址',{type:'url',maxlength:2048}],item)+
  control(['name','显示名称（可选）',{maxlength:120,optional:true}],data.laundryRoom)+
  '<p id="laundryPreview" class="hint" role="status">Wash Alert 会先查询房间名称。</p>'+
  '<button type="button" class="link" id="laundryLinkOnly" hidden>'+t('仅保存官方链接')+'</button>'+
  (item?'<button type="button" class="link delete" data-remove-laundry>'+t('移除洗衣房链接')+'</button>':'');
 $('form').elements.url.addEventListener('input',resetLaundryPreview);
 $('laundryLinkOnly').onclick=()=>{if(editing?.type==='laundry-room'){editing.linkOnly=true;$('form').requestSubmit();}};
 $('remove').hidden=true;
 resetLaundryPreview();
 saveButton.disabled=false;
 actions.hidden=false;
 $('dialog').showModal();
}
function resetLaundryPreview(){
 if(editing?.type!=='laundry-room')return;
 editing.preview=null;
 editing.linkOnly=false;
 $('laundryLinkOnly').hidden=true;
 $('formSyncError').textContent='';
 const url=safeExternalHttpsUrl($('form').elements.url.value);
 const preview=!url||washAlertRoomId(url);
 $('laundryPreview').textContent=preview?'Wash Alert 会先查询房间名称。':'保存后可从这里打开官方页面查看机器状态。';
 saveButton.textContent=t(preview?'查询房间':'保存官方链接');
}
async function saveLaundryRoom(values,edit){
 if(saveButton.disabled)return;
 const error=$('formSyncError');
 const url=safeExternalHttpsUrl(values.get('url'));
 if(!url){error.textContent='请输入有效的 https:// 洗衣房网址。';return;}
 const room=washAlertRoomId(url);
 const name=String(values.get('name')??'').trim();
 if(name.length>120){error.textContent='显示名称最多 120 个字符。';return;}
 error.textContent='';
 saveButton.disabled=true;
 try{
  if(room&&!edit.linkOnly&&edit.preview?.url!==url){
   try{
    const result=await readLaundryRoom(room);
    if(editing!==edit||!$('dialog').open||safeExternalHttpsUrl($('form').elements.url.value)!==url)return;
    edit.preview={url,name:result.room.room_name.trim().slice(0,120)};
    $('laundryPreview').textContent='找到房间：'+edit.preview.name+'。确认后保存。';
    $('laundryLinkOnly').hidden=true;
    saveButton.textContent=t('确认保存');
   }catch{
    if(editing!==edit||!$('dialog').open||safeExternalHttpsUrl($('form').elements.url.value)!==url)return;
    error.textContent='暂时无法确认这个 Wash Alert 房间。可以重试，或仅保存官方链接。';
    $('laundryLinkOnly').hidden=false;
   }
   return;
  }
  const live=Boolean(room&&!edit.linkOnly&&edit.preview?.url===url);
  const laundryRoom={url,name:name||(live?edit.preview.name:new URL(url).hostname),live};
  if(await persist({...data,laundryRoom},'洗衣房链接已保存')&&editing===edit)$('dialog').close();
 }finally{
  if(editing===edit){saveButton.disabled=false;edit.linkOnly=false;}
 }
}
function laundryType(cycle){
 if(/^[A-Z_]+_\d+C$/.test(cycle))return '洗衣机';
 if(['HIGH','MEDIUM','LOW','NO_HEAT'].includes(cycle))return '烘干机';
 return '其他机器';
}
function laundryFinish(machine,reference){
 if(!machine||!laundryRunning.includes(machine.status)||!Number.isFinite(machine.seconds)||machine.seconds<=0)return NaN;
 return (Number.isFinite(machine.received)?Math.min(machine.received,reference):reference)+machine.seconds*1000;
}
function openLaundryReminder(id){
 const machine=laundryState.machines.find(item=>item.id===id);
 const now=Date.now();
 const zone=journalTimeZone();
 const estimate=laundryState.failed?NaN:laundryFinish(machine,laundryState.checked||now);
 const hasEstimate=estimate>now;
 const selected=zonedParts(hasEstimate?Math.ceil(estimate/60000)*60000:now,zone);
 editing={type:'laundry-reminder',zone,room:currentLaundry()?.name??''};
 $('formTitle').textContent=t('取衣提醒');
 $('formSyncError').textContent='';
 $('fields').innerHTML='<p class="hint">'+t(hasEstimate?'预计结束时间已填入，可以修改。':'请选择你想去取衣服的时间。')+' · '+esc(zone)+'</p>'+
  control(['machine','设备编号（可选）',{maxlength:40,optional:true}],{machine:machine?.id??id??''})+
  control(['due','提醒日期',{type:'date'}],selected)+
  control(['dueTime','提醒时间',{type:'time'}],{dueTime:hasEstimate?selected.dueTime:''})+
  '<p class="hint">'+t('打开下载的文件并添加到手机日历，检查提醒已开启。提醒按你保存的时间触发，机器状态变化时可在日历里改时间。')+'</p>';
 $('remove').hidden=true;
 saveButton.textContent=t('下载日历文件（.ics）');
 saveButton.disabled=false;
 actions.hidden=false;
 $('dialog').showModal();
}
function laundryCalendarFile(instant,machine,room,now=new Date()){
 const title=t('取衣提醒')+(machine?' · '+t('设备')+' '+machine:'');
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Study Journal//Laundry reminders//EN','CALSCALE:GREGORIAN',
  'BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@study-journal','DTSTAMP:'+icalInstant(now),
  'DTSTART:'+icalInstant(instant),'DURATION:PT5M','SUMMARY:'+icalText(title),
  ...(room?['LOCATION:'+icalText(room)]:[]),
  'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:'+icalText(title),'END:VALARM','END:VEVENT','END:VCALENDAR'
 ].map(foldCalendarLine).join('\r\n')+'\r\n';
}
function downloadLaundryReminder(values,edit){
 const due=String(values.get('due')??'');
 const time=String(values.get('dueTime')??'');
 const stamp=icalDate(due)+'T'+time.replace(':','')+'00';
 const selected=calendarDateTime({value:stamp,parameters:['TZID='+edit.zone]});
 if(!selected||selected.instant<=Date.now()){
  $('formSyncError').textContent=t('请填写有效且尚未过去的日期和时间。');
  return;
 }
 $('formSyncError').textContent='';
 const machine=String(values.get('machine')??'').trim().slice(0,40);
 downloadCalendarFile(laundryCalendarFile(selected.instant,machine,edit.room),'laundry-reminder.ics');
}
function laundryCountdown(machine,now){
 if(!laundryRunning.includes(machine.status)||!Number.isFinite(machine.seconds)||machine.seconds<=0)return '';
 const remaining=Math.ceil((laundryFinish(machine,laundryState.checked||now)-now)/1000);
 if(remaining<=0)return '等待状态更新';
 return '预计剩余 '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
}
function renderLaundry(){
 const target=$('laundryMachines');
 if(!target)return;
 const {machines:roomMachines,checked:laundryChecked,busy:laundryBusy,failed:laundryFailed}=laundryState;
 const now=Date.now();
 const checked=laundryChecked?new Date(laundryChecked).toLocaleTimeString(appLanguage(),{timeZone:journalTimeZone()}):'';
 const label=laundryFailed?(checked?'刷新失败，正在显示上次结果 · '+checked:'暂时读不到机器状态，请打开官方页面查看。'):
  checked?'上次查询成功 · '+checked+(laundryBusy?' · 正在刷新':''):'正在读取机器状态…';
 if($('laundryStatus').textContent!==label)$('laundryStatus').textContent=label;
 const refresh=document.querySelector('[data-refresh-laundry]');
 if(refresh)refresh.disabled=laundryBusy;
 target.innerHTML=['洗衣机','烘干机','其他机器'].map(type=>{
  const machines=roomMachines.filter(machine=>machine.type===type);
  if(!machines.length)return '';
  const available=machines.filter(machine=>machine.status==='AVAILABLE').length;
  return '<section class="laundry-group"><div class="panel-head"><h3>'+t(type)+'</h3><span class="chip">'+available+' / '+machines.length+' 台空闲</span></div>'+
   '<div class="laundry-grid">'+machines.map(machine=>'<article class="laundry-machine">'+icon('laundry')+
    '<strong>设备 '+esc(machine.id)+'</strong><span class="laundry-state" data-state="'+(machine.status==='AVAILABLE'?'free':laundryRunning.includes(machine.status)?'busy':'other')+'">'+
    (Object.hasOwn(laundryLabels,machine.status)?t(laundryLabels[machine.status]):t('状态未知'))+'</span>'+
    '<span class="hint" data-laundry-countdown="'+esc(machine.id)+'">'+esc(laundryFailed?'':laundryCountdown(machine,now))+'</span>'+
    (laundryRunning.includes(machine.status)?'<button type="button" class="link" data-laundry-reminder="'+esc(machine.id)+'">'+t('提醒我取衣')+'</button>':'')+'</article>').join('')+'</div></section>';
 }).join('');
}
async function refreshLaundry(force=false){
 if(!ready||revision===0||accountRemovalState||(page!=='laundry'&&(page!=='home'||!data.laundryPinned)))return;
 const item=currentLaundry();
 setLaundryRoom(item?.room??'');
 const state=laundryState;
 if(!state.room||state.busy||(!force&&Date.now()-state.checked<30000))return;
 state.busy=true;
 renderLaundry();
 try{
  const result=await readLaundryRoom(state.room);
  const checked=Date.now();
  const machines=Object.values(result.machines).filter(machine=>machine&&/^\d+$/.test(String(machine.id))).map(machine=>{
   const received=String(machine.receivedAt??'');
   return {id:String(machine.id),type:laundryType(machine.selectedCycle?.name),status:String(machine.statusId??''),
    seconds:Number(machine.remainingSeconds),received:Math.min(checked,Date.parse(/(?:Z|[+-]\d\d:\d\d)$/.test(received)?received:received+'Z')||checked)};
  }).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
  if(!machines.length)throw Error('No laundry machines');
  state.machines=machines;
  state.checked=checked;
  state.failed=false;
 }catch{
  state.failed=true;
 }finally{
  state.busy=false;
  if(laundryState===state){renderLaundry();renderHomeLaundry();}
 }
}
setInterval(()=>{
 if(page!=='laundry'||document.visibilityState!=='visible'||laundryState.failed)return;
 const now=Date.now();
 for(const field of document.querySelectorAll('[data-laundry-countdown]')){
  const machine=laundryState.machines.find(item=>item.id===field.dataset.laundryCountdown);
  if(!machine)continue;
  const text=laundryCountdown(machine,now);
  if(field.textContent!==text)field.textContent=text;
 }
},1000);
setInterval(()=>{if(document.visibilityState==='visible')refreshLaundry();},45000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshLaundry();});
function render(){
 if(accountRemovalState){renderAccountRemoval(accountRemovalState);return;}
 setToday(new Date());
 const onboarding=revision===0;
 $('nav').hidden=onboarding;
 $('mobileNav').hidden=onboarding;
 $('add').hidden=onboarding||page==='review'||page==='laundry';
 $('settings').hidden=onboarding;
 applyProfile();
 if(onboarding){renderOnboarding();return;}
 syncNavigation();
 if(document.visibilityState==='visible')notifyStudyReminders(today);
 $('breadcrumb').textContent=t('我的空间')+' / '+t(labels[page]);
 if(page==='review'){$('content').innerHTML=monthlyReview();return;}
 if(page==='laundry'){
  $('content').innerHTML=laundryPanel();
  renderLaundry();
  refreshLaundry();
  return;
 }
 const classes=classesFor(0);
 const spending=moneyTotal('支出');
 const avg=data.career.length ? Math.round(data.career.reduce((sum,x)=>sum+x.progress,0)/data.career.length) : 0;
 const labelDate=new Intl.DateTimeFormat(appLanguage(),{timeZone:journalTimeZone(),month:'long',day:'numeric',weekday:'long'}).format(today);
 const demo=data.demo?'<p class="hint">当前显示示例数据。你可以逐条编辑，或 <button class="link" data-clear>清空示例</button> 后开始记录。</p>':'';
 if(page==='home'){
  const profile=currentProfile();
  const title=profile.school?'我的'+profile.school+'生活':'我的留学生活';
  const detail=[profile.username,profile.year,profile.major].filter(Boolean).join(' · ');
  const upcoming=upcomingCourseMarkup();
  const agenda=weekAgendaMarkup();
  const overdue=overdueItemsMarkup();
  $('content').innerHTML='<section class="panel upcoming-course" id="upcomingCourse">'+upcoming+'</section>'+timetableAlertMarkup()+homeSearchCard()+homeTimetableImport()+schoolLinksCard()+homeLaundryCard()+homeCardsMarkup(agenda)+'<details id="overdueDisclosure" class="panel overdue-panel"'+homeDisclosureAttributes('overdue',false)+'><summary id="overdueSummary" data-count="'+overdue.count+'">'+overdueSummaryMarkup(overdue.count)+'</summary><div id="overdueRows">'+overdue.rows+'</div></details><section class="hero"><div class="hero-copy"><div class="date">'+icon('classes')+esc(labelDate)+' · '+esc(timeZoneLabel())+'</div><h1>'+esc(title)+'</h1>'+(detail?'<p>'+esc(detail)+'</p>':'<button class="link hero-settings" data-add="profile">'+t('完善学校和专业')+'</button>')+'</div>'+art(profile)+'</section>'+homeScreenGuide.replace('<details class="panel home-screen-guide"','<details class="panel home-screen-guide"'+homeDisclosureAttributes('homescreen',false))+
   homeDisclosure('overview','更多概览',panel('本月回顾','review','<p class="hint">看看本月完成的待办、主要支出和旅行足迹。</p>','查看回顾')+'<div class="stats">'+stat('classes','今日课程',classes.length,'查看本周课表')+stat('work','待交作业',pending().length,'按截止日期排序','peach')+stat('career','职业准备',avg+'%','任务平均进度','lilac')+stat('money','本月支出',pounds(spending),'预算 '+pounds(data.budget),'gold')+'</div><div class="dashboard">'+panel('今日课表','classes',list('classes',classes,'今天没有课程'),'本周课表')+panel('待办作业','work',list('work',pending(),'没有待交作业'))+panel('职业准备','career',list('career',data.career.slice(0,3),'添加你的第一项职业准备任务'))+panel('临期食材','food',list('food',expiring().slice(0,3),'没有临期食材'),'查看库存')+'</div>',{defaultOpen:false})+'<div style="margin-top:12px">'+demo+'</div>';
  $('upcomingCourse').dataset.markup=upcoming;
  $('weekAgenda').dataset.markup=agenda;
  $('overdueRows').dataset.markup=overdue.rows;
  if(data.laundryPinned){
   setLaundryRoom(currentLaundry()?.room??'');
   renderHomeLaundry();
   refreshLaundry();
  }
  return;
 }
 const subtitles={todos:'记录办手续、缴费、买东西等日常事项。',trips:'记录留学期间去过的地方，留下照片和回忆。',notes:'课表课程自动建夹，也可以手动添加。',exams:'查看考试日期、开考时间和地点。',classes:'查看每周课程，支持导入 .ics 日历。',work:'按截止日期查看各门课程的作业。',career:'记录职业方向，以及每项准备任务的进度。',money:'记录英镑收支，查看本月预算。',food:'查看冷藏、冷冻和橱柜里的食材。'};
 const head='<div class="pagehead"><div><h1>'+t(labels[page])+'</h1><p>'+t(subtitles[page])+'</p></div><button class="primary" data-add="'+page+'">＋ '+t(singular[page])+'</button></div>';
 const wrap=body=>'<section class="panel full">'+body+'</section>';
 let body='';
 if(page==='classes'){
  const monday=weekOffset*7-weekday;
  const dates=shift(monday)+' 至 '+shift(monday+6);
  const info=data.tabula?'已导入 '+data.tabula.length+' 条日历课程。':'选择学校或日历 App 导出的 .ics 文件。';
  body=wrap(subscriptionPanel())+wrap('<div class="panel-head"><h2>'+t('导入课表')+'</h2><button class="link" data-import>'+t('导入 .ics')+'</button></div><p class="hint">'+info+'</p>'+calendarGuide('classes')+'<input id="tabulaFile" type="file" accept=".ics,text/calendar" hidden>')+wrap('<div class="week-controls"><button class="link" data-week="-1">'+t('上一周')+'</button><span>'+dates+'</span><button class="link" data-week="1">'+t('下一周')+'</button><button class="link" data-week="0">'+t('本周')+'</button><button type="button" class="link" data-download-week>'+t('下载本周课表')+'</button></div><div class="week">'+days.map((day,i)=>'<section><h3>'+day+' · '+shift(monday+i).slice(5)+'</h3>'+list('classes',classesFor(monday+i),'无课程')+'</section>').join('')+'</div>');
 }
 if(page==='todos'){
  const pending=data.todos.filter(item=>!item.done).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
  const now=pending.filter(item=>todayTodoReason(item));
  const waiting=pending.filter(item=>todoWaiting(item)).sort((a,b)=>a.followUp.localeCompare(b.followUp));
  const later=pending.filter(item=>!isShoppingTodo(item)&&!todoWaiting(item)&&!todayTodoReason(item));
  const shopping=pending.filter(isShoppingTodo);
  const completed=data.todos.filter(item=>item.done);
  body=wrap('<div class="panel-head"><h2>'+t('今天做')+'</h2><span class="chip">'+now.length+' 项</span></div>'+
   list('todos',now,'今天还没有待办。可以从下方挑一项，点「今天做」。'))+
   (waiting.length?wrap('<div class="panel-head"><h2>'+t('等回复')+'</h2><span class="chip">'+waiting.length+' 项</span></div>'+list('todos',waiting,'')):'')+
   '<section class="panel full shopping-list-panel"><div class="panel-head shopping-heading"><h2 id="shoppingListHeading" tabindex="-1">购物清单 · '+shopping.length+' 项</h2>'+
   '<button type="button" class="link" data-add-shopping-todo>＋ 添加采购项</button></div>'+
   list('todos',shopping,'购物清单是空的。可以从厨房库存加入食材。')+'</section>'+
   wrap('<div class="panel-head"><h2>'+t('其他未完成')+'</h2><span class="chip">'+later.length+' 项</span></div>'+
   list('todos',later,'没有其他待办事项'))+(completed.length?wrap('<div class="panel-head"><h2>'+t('已完成')+'</h2><span class="chip">'+completed.length+' 项</span></div>'+
   list('todos',completed,'')):'')+
   wrap('<div class="panel-head settling-entry"><div><h2>'+t('开学安顿清单')+'</h2><p class="hint">到校第一周、搬家、回国前</p></div><button class="link" data-settling-checklist>'+t('选用模板')+'</button></div>');
 }
 if(page==='trips')body=footprintPanel(data.trips)+wrap(tripsPanel(data.trips));
 if(page==='notes')body=wrap(notesPanel());
 if(page==='work')body=wrap('<div class="panel-head"><h2>'+t('导入作业')+'</h2><button class="link" data-moodle-import>'+t('导入 .ics')+'</button></div><p class="hint">选择日历文件，然后勾选要导入的截止事项。</p>'+calendarGuide('work')+'<input id="moodleFile" type="file" accept=".ics,text/calendar" hidden>')+wrap(list(page,[...pending(),...sortWork(data.work.filter(workIsSubmitted))],'还没有作业'));
 if(page==='career')body=wrap('<div class="panel-head"><h2>'+t('职业目标')+'</h2><button class="link" data-add="goal">'+t('编辑目标')+'</button></div><p>'+esc(data.goal||'添加你想探索的职业方向')+'</p>')+wrap('<div class="panel-head"><h2>'+t('准备任务')+'</h2><span class="chip">平均进度 '+avg+'%</span></div>'+list(page,data.career,'还没有准备任务'));
 if(page==='exams')body=wrap('<div class="panel-head"><h2>'+t('考试安排')+'</h2><button class="link" data-exam-import>'+t('导入考试文件')+'</button></div><p class="hint">支持 .ics 日历和 .csv 表格。CSV 需包含考试名称、日期和开始时间，地点可选。</p>'+calendarGuide('exams')+'<input id="examFile" type="file" accept=".ics,.csv,text/calendar,text/csv" hidden>'+list(page,sortWork(data.exams),'还没有考试安排'));
 if(page==='money')body=wrap(balanceCard())+'<section class="panel full bank-sync-panel" id="bankSyncPanel">'+bankPanel()+'</section>'+wrap('<div class="panel-head"><h2>'+t('本月概览')+'</h2><button class="link" data-add="budget">'+t('设置预算')+'</button></div><div class="summary">'+[['本月收入',moneyTotal('收入')],['本月支出',spending],['剩余预算',data.budget-spending]].map(([name,value])=>'<div><span>'+name+'</span><strong>'+pounds(value)+'</strong></div>').join('')+'</div>')+wrap(categoryBudgetMarkup({editable:true}))+wrap(spendingReport())+wrap('<div class="panel-head"><h2>'+t('收支记录')+'</h2><div class="ledger-actions"><button class="link" data-new-ledger-category>'+t('自定义分类')+'</button><button class="link" data-bank-import>'+t('导入汇丰 CSV')+'</button>'+(data.money.length?'<button class="link" data-bulk-ledger>'+t('批量改分类')+'</button>':'')+'</div></div>'+bulkLedgerUndoMarkup()+bankImportGuide+'<input id="bankFile" type="file" accept=".csv,text/csv" hidden>'+ledgerFilterMarkup()+ledgerResultsPanel());
 if(page==='food')body='<div class="shopping-shortcut"><button type="button" class="link" data-open-shopping>'+t('查看购物清单')+'</button></div>'+['冷藏','冷冻','橱柜'].map(place=>wrap('<h2>'+place+'</h2>'+list(page,ordered(data.food.filter(x=>x.place===place),'due'),'暂无食材'))).join('');
 $('content').innerHTML=head+demo+body;
}
const number=(min=0,max)=>({type:'number',min,max,value:min});
const calendar=(optional=false)=>({type:'date',optional,value:optional?'':date});
const repeatField=['repeat','重复',{choices:Object.entries(repeatLabels),value:'once'}];
const reminderField=type=>['remind',studyReminderRules[type].label+'提醒',{type:'checkbox'}];
const linkedCourseFolderField=['notesCourseId','关联课程资料夹（可选）',{choices:linkedCourseFolderChoices}];
const fields={
 todos:[['name','事项',{maxlength:100}],['category','分类',{choices:['生活','手续','缴费','健康','其他'],value:'生活'}],['due','截止日期',calendar(true)],['followUp','等回复 · 跟进日期（可选）',calendar(true)],['repeat','重复',{choices:Object.entries(todoRepeatLabels),value:'none'}],['details','备注',{type:'textarea',optional:true,maxlength:500}],['done','已完成',{type:'checkbox'}]],
 trips:[['name','目的地',{maxlength:90}],['country','国家或地区',{optional:true,maxlength:70}],['term','学期',{optional:true,maxlength:40}],['start','出发日期',calendar()],['end','结束日期',calendar(true)],['memory','一句回忆',{type:'textarea',optional:true,maxlength:280}],['tip','给同学的小建议',{type:'textarea',optional:true,maxlength:400}]],
 'timetable-subscription':[['url','学校的 .ics 订阅链接',{type:'url',maxlength:2048}]],
 profile:[['language','界面语言',{choices:languageChoices,value:'zh-CN'}],...onboardingFields.map(([key,label,options])=>[key,label,{...options,optional:true}]),['timeZone','日历时区',{choices:timeZoneChoices,value:defaultTimeZone}],['theme','自定义主题色',{type:'color',value:defaultTheme}]],
 notes:[['name','课程名称'],['code','课程代码',{optional:true}],['term','学期',{optional:true,maxlength:60}]],
 'note-category':[['name','分类名称']],
 exams:[['name','考试名称'],['subject','科目',{optional:true,maxlength:70}],['due','考试日期',calendar()],['dueTime','开始时间',{type:'time'}],['place','考试地点',{optional:true}],linkedCourseFolderField,reminderField('exams')],
 balance:[['amount','日终余额（GBP）',{type:'number',step:.01}],['date','余额对应日期',{...calendar(),max:date}]],
 tabula:[['name','课程名称'],['date','首次上课日期',calendar()],repeatField,['start','开始时间',{type:'time'}],['end','结束时间',{type:'time'}],['place','地点或类型',{optional:true}]],
 classes:[['name','课程名称'],['code','课程代码',{optional:true}],['date','首次上课日期',calendar()],repeatField,['start','开始时间',{type:'time',value:'09:00'}],['end','结束时间',{type:'time',value:'10:00'}],['place','地点或类型',{optional:true}]],
 work:[['name','作业名称'],['course','对应课程',{choices:()=>[['','未关联课程'],...data.classes.map(x=>[x.id,x.name])]}],['due','截止日期',calendar()],['dueTime','截止时间',{type:'time',optional:true}],['progress','撰写进度（%）',number(0,100)],['submissionUrl','提交页面链接（可选）',{type:'url',optional:true,maxlength:2048}],linkedCourseFolderField,reminderField('work')],
 career:[['name','准备任务'],['due','计划完成日期',calendar(true)],['progress','完成进度（%）',number(0,100)]],
 money:[['name','收支说明'],['amount','金额（GBP）',{...number(.01),step:.01}],['kind','类型',{choices:['支出','收入']}],['category','分类',{choices:()=>[...ledgerCategories().keys()]}],['due','日期',calendar()]],
 food:[['name','食材名称'],['place','存放位置',{choices:['冷藏','冷冻','橱柜']}],['amount','数量',{...number(.01),step:'any',value:1}],['unit','单位',{value:'份'}],['due','到期日期',calendar(true)]],
 goal:[['value','职业方向或阶段目标',{optional:true}]],
 budget:[['value','月预算（GBP）',{...number(),step:.01}]]
};
function control([name,label,opt={}],record){
 const value=record?.[name]??opt.value??'';
 if(opt.type==='checkbox')return '<label class="reminder-field"><input type="checkbox" name="'+name+'"'+(value?' checked':'')+'><span>'+t(label)+'</span></label>';
 let input;
 if(opt.type==='textarea')input='<textarea name="'+name+'" maxlength="'+opt.maxlength+'" rows="2">'+esc(value)+'</textarea>';
 else if(opt.choices){
  const choices=typeof opt.choices==='function'?opt.choices(record):opt.choices;
  input='<select name="'+name+'">'+choices.map(choice=>{
   const [id,text]=Array.isArray(choice)?choice:[choice,choice];
   return '<option value="'+esc(id)+'"'+(String(value)===String(id)?' selected':'')+'>'+esc(t(text))+'</option>';
  }).join('')+'</select>';
 }else{
  const attrs=['min','max','step','maxlength','autocomplete'].filter(k=>opt[k]!==undefined).map(k=>' '+k+'="'+opt[k]+'"').join('');
  input='<input name="'+name+'" type="'+(opt.type||'text')+'" value="'+esc(value)+'"'+attrs+(opt.optional?'':' required')+'>';
 }
 return '<label>'+t(label)+input+'</label>';
}
const actions=$('form').querySelector('.form-actions');
const saveButton=actions.querySelector('button.primary');
function previewImport(type,{items,skipped,duplicates=0},selected){
 const bank=type==='bank';
 const exam=type==='exam-import';
 editing={type,items,skipped,duplicates};
 $('formTitle').textContent=bank?'导入汇丰收支':exam?'导入考试':'导入 Moodle 作业';
 const warning=(skipped?'有 '+skipped+' 条记录无法导入。':'')+(duplicates?'已跳过 '+duplicates+' 条重复记录。':'');
 const key=bank?'bankFile':exam?'examFile':'moodleFile';
 if(skipped)editing.importIssue={type:importHelp[key].type,message:warning};
 $('formSyncError').textContent='';
 const hint=(bank?'勾选要记账的交易。':exam?'勾选要导入的考试。':'勾选要导入的截止事项。')+' '+warning;
 $('fields').innerHTML='<p class="hint">'+hint+'</p>'+
  (skipped?importGuide(key)+reportImportButton():'')+items.map((item,i)=>{
  const summary=bank?item.due+' · '+item.kind+' '+pounds(item.amount):shownDue(item);
  return '<label class="import-item"><input type="checkbox" name="importItem" value="'+i+'"'+((selected?selected.has(String(i)):bank||exam||item.likelyDue)?' checked':'')+'><span><strong>'+esc(item.name)+'</strong><small>'+esc(summary)+'</small></span></label>';
 }).join('');
 $('remove').hidden=true;
 saveButton.textContent='导入所选';
 saveButton.disabled=false;
 actions.hidden=false;
 if(!$('dialog').open)$('dialog').showModal();
 else saveButton.focus();
}
const settlingTemplates=[
 ['到校第一周',[
  ['student-card','领取学生卡','手续'],['enrolment','完成学校注册','手续'],
  ['gp','注册 GP（英国）','健康'],['campus','熟悉教室和通勤路线','生活'],
  ['emergency','保存学校和住宿紧急联系方式','生活']
 ]],
 ['搬家',[
  ['tenancy','确认退租日期','手续'],['keys','预约交接钥匙','手续'],
  ['inventory','拍照记录新住所的入住状况','生活'],['address','更新邮寄地址','手续'],
  ['utilities','核对水电网账单与缴费日期','缴费']
 ]],
 ['回国前',[
  ['flight','确认航班和行李额度','生活'],['documents','检查护照和旅行证件','手续'],
  ['departure','安排退房和押金退回','手续'],['final-bills','结清最后一期账单','缴费'],
  ['belongings','安排寄存、托运或捐赠物品','生活']
 ]]
];
function openSettlingChecklist(){
 editing={type:'settling-checklist'};
 $('formTitle').textContent='开学安顿清单';
 $('formSyncError').textContent='';
 const active=new Set(data.todos.filter(item=>!item.done).map(item=>item.templateKey));
 $('fields').innerHTML='<p class="hint">展开你需要的模板，勾选事项。加入待办后可设置截止日期。</p>'+
  settlingTemplates.map(([title,items],index)=>'<details class="settling-template"'+(index===0?' open':'')+'><summary>'+title+'</summary>'+
   items.map(([key,name,category])=>{
    const added=active.has(key);
    return '<label class="import-item"><input type="checkbox" name="settlingItem" value="'+key+'"'+(added?' disabled':'')+'>'+
     '<span><strong>'+name+'</strong><small>'+category+(added?' · 已在待办':'')+'</small></span></label>';
   }).join('')+'</details>').join('');
 $('remove').hidden=true;
 saveButton.textContent='加入待办';
 actions.hidden=false;
 if(!$('dialog').open)$('dialog').showModal();
}
async function importSettlingItems(values){
 const selected=new Set(values.getAll('settlingItem'));
 const active=new Set(data.todos.filter(item=>!item.done).map(item=>item.templateKey));
 const added=settlingTemplates.flatMap(([,items])=>items.filter(([key])=>selected.has(key)&&!active.has(key))
  .map(([templateKey,name,category])=>({id:crypto.randomUUID(),templateKey,name,category,due:'',details:'',done:false,kept:true})));
 if(!added.length){$('formSyncError').textContent='请至少勾选一项要加入的待办。';return;}
 if(await persist({...data,todos:[...data.todos,...added]},'已加入 '+added.length+' 项待办')){
  $('dialog').close();
  document.querySelector('[data-settling-checklist]')?.focus({preventScroll:true});
 }
}
function openFeedback(issue){
 editing={type:'feedback',back:issue?.back};
 $('formTitle').textContent='反馈问题 / 提建议';
 $('formSyncError').textContent='';
 $('fields').innerHTML=[
  ['stage','卡在哪一步？',{choices:['注册与设置','导入','导入后查看','日常使用','其他建议'],value:issue?.stage??(issue?'导入':'其他建议')}],
  ['message','发生了什么，或你希望怎么改？',{type:'textarea',maxlength:3000}],
  ['importType','导入类型（可选）',{choices:[['','请选择'],'课表文件','课表订阅','作业','考试','账单','课程文件','其他']}],
  ['errorText','错误提示（可选）',{type:'textarea',optional:true,maxlength:1000}]
 ].map(field=>control(field,issue?{importType:issue.type,errorText:issue.message}:null)).join('')+
 (issue?'<button type="button" class="link" data-back-import>'+(issue.stage==='导入后查看'?'返回核对结果':'返回导入')+'</button>':'')+
 '<p class="hint">只有站点负责人能查看你提交的反馈。需要时可在说明里附上链接，或选择一份已遮盖隐私信息的文件。</p>'+
 '<label>附件（可选，最多 2 MB）<input type="file" name="attachment"></label>';
 $('fields').querySelector('[name="message"]').required=true;
 $('remove').hidden=true;
 saveButton.textContent='提交反馈';
 saveButton.disabled=false;
 actions.hidden=false;
 $('fields').querySelector('select').focus();
}
async function submitFeedback(values,edit){
 if(saveButton.disabled)return;
 const error=$('formSyncError');
 if(!String(values.get('message')??'').trim()){error.textContent='请填写反馈内容。';return;}
 if(values.get('attachment')?.size>2*1024*1024){error.textContent='附件不能超过 2 MB。';return;}
 saveButton.disabled=true;
 error.textContent='正在提交…';
 try{
  const response=await fetch('/api/feedback',{method:'POST',headers:journalHeaders,body:values});
  if(!response.ok)throw Error(response.status===413?'附件不能超过 2 MB。':'提交失败，请重试。');
  if(editing===edit&&$('dialog').open){
   if(edit.back)edit.back();
   else $('dialog').close();
  }
  toast('反馈已提交');
 }catch(failure){
  if(editing===edit&&$('dialog').open)error.textContent=failure.message||'提交失败，请重试。';
 }finally{if(editing===edit)saveButton.disabled=false;}
}
function openCategoryBudget(category){
 const month=date.slice(0,7);
 editing={type:'category-budget',month};
 $('formTitle').textContent='设置分类月预算';
 $('formSyncError').textContent='';
 $('fields').innerHTML=control(['category','分类',{choices:[['','请选择分类'],...ledgerCategories().keys()]}],{category})+
  control(['amount','每月预算（GBP）',{type:'number',min:0,step:.01,optional:true}],null)+
  '<p class="hint">调整从本月开始生效，以后每月沿用。清空金额并保存，会从本月起取消该预算。</p>';
 const select=$('fields').querySelector('[name="category"]');
 const amount=$('fields').querySelector('[name="amount"]');
 select.required=true;
 const updateAmount=()=>{
  const existing=categoryBudgetsFor(month).find(budget=>budget.category===select.value);
  amount.value=existing?existing.cents/100:'';
 };
 select.addEventListener('change',updateAmount);
 updateAmount();
 $('remove').hidden=true;
 saveButton.textContent='保存预算';
 saveButton.disabled=false;
 actions.hidden=false;
 $('dialog').showModal();
}
async function saveCategoryBudget(values,edit){
 if(saveButton.disabled)return;
 const category=values.get('category');
 const error=$('formSyncError');
 if(!ledgerCategories().has(category)){error.textContent='请选择分类。';return;}
 const raw=String(values.get('amount')??'').trim();
 const amount=Number(raw);
 const cents=Math.round(amount*100);
 if(raw&&(!Number.isSafeInteger(cents)||amount<0||Math.abs(amount-cents/100)>1e-9)){
  error.textContent='请输入非负金额，最多两位小数。';
  return;
 }
 const month=edit.month;
 const categoryBudgetHistory=(data.categoryBudgetHistory??[]).filter(change=>change.category!==category||change.month!==month);
 categoryBudgetHistory.push({category,month,cents:raw?cents:null});
 saveButton.disabled=true;
 try{
  const next={...data,categoryBudgetHistory};
  if(!raw&&data.budgetReminderCategories)next.budgetReminderCategories=data.budgetReminderCategories.filter(name=>name!==category);
  if(await persist(next,raw?'分类预算已保存':'分类预算已取消')&&editing===edit&&$('dialog').open){
   $('dialog').close();
   document.querySelector('[data-edit-category-budget]')?.focus({preventScroll:true});
  }
 }finally{if(editing===edit)saveButton.disabled=false;}
}
function openLedgerCategory(){
 editing={type:'ledger-category'};
 $('formTitle').textContent='自定义收支分类';
 $('formSyncError').textContent='';
 $('fields').innerHTML='<label>分类名称<input name="name" maxlength="30" placeholder="例如：洗衣、购物" required></label>'+
  '<p class="hint">保存后，单笔记账和批量改分类都可以选用。</p>'+
  '<div class="theme-presets">'+['洗衣','购物'].filter(name=>!ledgerCategories().has(name)).map(name=>
   '<button type="button" class="link" data-suggest-ledger-category="'+name+'">'+name+'</button>').join('')+'</div>';
 $('remove').hidden=true;
 saveButton.textContent='添加分类';
 saveButton.disabled=false;
 actions.hidden=false;
 $('dialog').showModal();
}
function ledgerCategoryNameError(name){
 if(!name||name.length>30)return '请输入 1 到 30 个字符的分类名称。';
 if([...ledgerCategories().keys()].some(existing=>ledgerCategoryKey(existing)===ledgerCategoryKey(name))){
  return '这个分类已经存在，请从分类列表选择。';
 }
 return '';
}
async function saveLedgerCategory(values,edit){
 if(saveButton.disabled)return;
 const name=String(values.get('name')??'').trim();
 const error=ledgerCategoryNameError(name);
 if(error){$('formSyncError').textContent=error;return;}
 saveButton.disabled=true;
 try{
  if(await persist({...data,moneyCategories:[...(data.moneyCategories??[]),name]},'已添加「'+name+'」分类')&&editing===edit&&$('dialog').open){
   $('dialog').close();
   document.querySelector('[data-new-ledger-category]')?.focus({preventScroll:true});
  }
 }finally{if(editing===edit)saveButton.disabled=false;}
}
const ledgerFilters={month:'',category:'',kind:'',search:''};
function ledgerFilterMarkup(){
 const current=date.slice(0,7);
 const previous=shiftReviewMonth(current,-1);
 const months=[...new Set([current,previous,ledgerFilters.month,...data.money.map(item=>item.due?.slice(0,7))])]
  .filter(month=>/^\d{4}-\d{2}$/.test(month??'')).sort().reverse();
 const categoryNames=[...new Set([...ledgerCategories().keys(),ledgerFilters.category])].filter(Boolean);
 return '<div class="ledger-filters" role="group" aria-label="筛选收支记录">'+
  '<label>搜索<input id="ledgerSearch" type="search" value="'+esc(ledgerFilters.search)+'" placeholder="搜索交易名称"></label>'+
  control(['month','月份',{choices:[['','全部月份'],...months.map(month=>[month,month===current?'本月 · '+month:month===previous?'上个月 · '+month:month])]}],ledgerFilters)+
  control(['category','分类',{choices:[['','全部分类'],...categoryNames]}],ledgerFilters)+
  control(['kind','收支类型',{choices:[['','全部类型'],'收入','支出']}],ledgerFilters)+
  '<button type="button" class="link" data-reset-ledger-filters>清除筛选</button></div>';
}
function filteredLedger(items,filters){
 const needle=filters.search.trim().normalize('NFKC').toLowerCase();
 const matches=items.filter(item=>
  (!filters.month||item.due?.slice(0,7)===filters.month)&&
  (!filters.category||item.category===filters.category)&&
  (!filters.kind||item.kind===filters.kind)&&
  (!needle||String(item.name??'').normalize('NFKC').toLowerCase().includes(needle))
 );
 return ordered(matches,'due').reverse();
}
function ledgerResults(){
 const items=filteredLedger(data.money,ledgerFilters);
 const totals={收入:0,支出:0};
 for(const item of items){
  if(Object.hasOwn(totals,item.kind))totals[item.kind]+=Math.round(item.amount*100);
 }
 const kinds=ledgerFilters.kind?[ledgerFilters.kind]:['收入','支出'];
 const summary='<strong>'+items.length+' 笔</strong>'+kinds.map(kind=>'<span>'+kind+'合计 '+pounds(totals[kind]/100)+'</span>').join('');
 const rows=list('money',items,data.money.length?'没有符合当前筛选条件的交易。':'还没有收支记录。');
 return {summary,rows};
}
function ledgerResultsPanel(){
 const {summary,rows}=ledgerResults();
 return '<p class="ledger-filter-summary" id="ledgerFilterSummary" role="status">'+summary+'</p><div id="ledgerFilterRows">'+rows+'</div>';
}
function updateLedgerResults(){
 const {summary,rows}=ledgerResults();
 $('ledgerFilterSummary').innerHTML=summary;
 $('ledgerFilterRows').innerHTML=rows;
}
function openBulkLedger(){
 if(!data.money.length)return;
 editing={type:'bulk-ledger'};
 $('formTitle').textContent='批量改分类';
 $('formSyncError').textContent='';
 $('fields').innerHTML='<label>查找交易<input type="search" id="bulkLedgerSearch" placeholder="按名称、日期或当前分类搜索"></label>'+
  control(['category','改为分类',{choices:[['','请选择分类'],...ledgerCategories().keys()]}],null)+
  '<p id="bulkLedgerCount" class="hint" role="status">已选 0 笔</p>'+
  '<div id="bulkLedgerList">'+ordered(data.money,'due').reverse().map(item=>
   '<label class="import-item"><input type="checkbox" name="bulkTransaction" value="'+esc(item.id)+'">'+
   '<span><strong>'+esc(item.name)+'</strong><small>'+esc([item.due,item.kind,item.category,pounds(item.amount)].filter(Boolean).join(' · '))+'</small></span></label>'
  ).join('')+'</div><p id="bulkLedgerEmpty" class="hint" hidden>没有匹配的交易。</p>';
 $('fields').querySelector('[name="category"]').required=true;
 $('remove').hidden=true;
 saveButton.textContent='保存分类';
 saveButton.disabled=false;
 actions.hidden=false;
 $('dialog').showModal();
}
function bulkLedgerUndoMarkup(){
 const undo=data.bulkLedgerUndo;
 if(!undo?.items.length)return '';
 return '<div class="bulk-ledger-notice"><p>最近一次批量改为「'+esc(undo.category)+'」，'+undo.items.length+' 笔可撤销。</p>'+
  '<button type="button" class="link" data-undo-bulk-ledger>撤销这次修改</button></div>';
}
function forgetLedgerUndoItem(next,id){
 const undo=next.bulkLedgerUndo;
 if(!undo)return;
 const items=undo.items.filter(item=>item.id!==id);
 if(items.length)next.bulkLedgerUndo={...undo,items};
 else delete next.bulkLedgerUndo;
}
async function undoBulkLedger(button){
 const undo=data.bulkLedgerUndo;
 if(!undo)return;
 const before=new Map(undo.items.map(item=>[item.id,item]));
 let count=0;
 const money=data.money.map(item=>{
  const previous=before.get(item.id);
  if(!previous||item.category!==undo.category)return item;
  const {category,...rest}=item;
  count++;
  return Object.hasOwn(previous,'category')?{...rest,category:previous.category}:rest;
 });
 const next={...data,money};
 delete next.bulkLedgerUndo;
 button.disabled=true;
 if(await persist(next,count?'已恢复 '+count+' 笔交易的原分类':'这些交易的分类已更新，没有可撤销的修改')){
  document.querySelector('[data-bulk-ledger]')?.focus({preventScroll:true});
 }else button.disabled=false;
}
async function saveBulkLedger(values,edit){
 if(saveButton.disabled)return;
 const category=values.get('category');
 const selected=new Set(values.getAll('bulkTransaction'));
 const error=$('formSyncError');
 if(!ledgerCategories().has(category)){error.textContent='请选择要改为的分类。';return;}
 if(!selected.size){error.textContent='请至少勾选一笔交易。';return;}
 const items=[];
 const money=data.money.map(item=>{
  if(!selected.has(item.id)||item.category===category)return item;
  items.push({id:item.id,category:item.category});
  return {...item,category,kept:true};
 });
 if(!items.length){error.textContent='所选交易已在该分类。';return;}
 saveButton.disabled=true;
 try{
  if(await persist({...data,money,bulkLedgerUndo:{category,items}},'已更新 '+items.length+' 笔交易的分类')&&editing===edit&&$('dialog').open){
   $('dialog').close();
   document.querySelector('[data-undo-bulk-ledger]')?.focus();
  }
 }finally{if(editing===edit)saveButton.disabled=false;}
}
const exportLabels={todos:'待办事项',money:'收支记录',trips:'旅行记录'};
function csvCell(value){
 if(typeof value==='number'&&Number.isFinite(value))return String(value);
 let text=String(value??'');
 if(/^(?:\s*[=+\-@＝＋－＠]|[\t\r\n])/.test(text))text="'"+text;
 return '"'+text.replaceAll('"','""')+'"';
}
function exportRows(type,journal,zone){
 const trips=new Map(journal.trips.map(trip=>[trip.id,trip.name]));
 if(type==='todos')return [
  ['事项','分类','截止日期','重复','状态','完成日期','备注','跟进日期'],
  ...journal.todos.map(item=>[item.name,item.category,item.due,todoRepeatLabels[item.repeat]??'不重复',item.done?'已完成':item.followUp?'等回复':'未完成',
   item.done&&Number.isFinite(Date.parse(item.completedAt))?zonedParts(new Date(item.completedAt),zone).due:'',item.details,item.followUp])
 ];
 if(type==='money')return [
  ['日期','收支说明','类型','分类','金额（GBP）','关联旅行','原币币种','原币金额'],
  ...journal.money.map(item=>[item.due,item.name,item.kind,item.category,item.amount,trips.get(item.tripId),item.originalCurrency,item.originalAmount])
 ];
 const cents=new Map();
 for(const item of journal.money){
  if(item.kind==='支出'&&item.tripId)cents.set(item.tripId,(cents.get(item.tripId)??0)+Math.round(item.amount*100));
 }
 return [
  ['目的地','国家或地区','学期','出发日期','结束日期','回忆','小建议','纬度','经度','关联支出（GBP）','有照片'],
  ...journal.trips.map(item=>[item.name,item.country,item.term,item.start,item.end,item.memory,item.tip,item.latitude,item.longitude,
   cents.has(item.id)?cents.get(item.id)/100:'',item.photo?'是':'否'])
 ];
}
function openDataExport({returnToDelete=false}={}){
 editing={type:'data-export'};
 $('formTitle').textContent='导出我的数据';
 $('formSyncError').textContent='';
 $('fields').innerHTML='<p class="hint">选择要下载的 CSV，可用 Excel 或 Numbers 打开。旅行表包含旅行信息和关联支出，照片需单独保存在设备上。</p>'+
  (data.demo?'<p class="hint">如果账号里仍有示例记录，导出会包含这些记录。</p>':'')+
  (returnToDelete?'<button type="button" class="link" data-open-account-deletion>返回删除确认</button>':'')+
  Object.entries(exportLabels).map(([type,label])=>'<button type="button" class="link export-button" data-download-export="'+type+'">'+
   '<strong>'+label+'</strong><span>'+data[type].length+' 条 · 下载 CSV</span></button>').join('');
 $('remove').hidden=true;
 actions.hidden=true;
 $('fields').querySelector('button').focus();
}
function downloadDataExport(type){
 if(!Object.hasOwn(exportLabels,type))return;
 const rows=exportRows(type,data,journalTimeZone());
 const csv='\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');
 link.href=url;
 link.download=exportLabels[type]+'-'+date+'.csv';
 $('dialog').append(link);
 link.click();
 link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function clearLocalAccountData(){
 try{
  localStorage.removeItem(key);
  localStorage.removeItem(subscriptionCheckKey);
  localStorage.removeItem(homeDisclosureKey);
  if(canMigrate)localStorage.removeItem(legacyKey);
 }catch{}
}
function renderAccountRemoval(state){
 accountRemovalState=state;
 ready=false;
 revision=0;
 data=emptyJournal();
 noteFileCache.clear();
 noteFiles=null;
 bankStatus=null;
 clearLocalAccountData();
 for(const id of ['nav','mobileNav','add','settings'])$(id).hidden=true;
 $('breadcrumb').textContent='账号数据';
 syncStatus('');
 $('content').innerHTML='<section class="panel account-removal-status"><h1>'+(state==='pending'?'请完成账号数据删除':'账号数据已删除')+'</h1>'+
  (state==='pending'?'<p>删除尚未完成。可以安全重试，继续清除剩余数据。</p><button type="button" class="primary" data-open-account-deletion>继续删除</button>':
   '<p>这个账号在留学生活手册里的个人空间已清除。</p><a class="link" href="/signout-with-chatgpt" target="_top">'+t('退出登录')+'</a>')+'</section>';
}
function openAccountDeletion(){
 const pending=accountRemovalState==='pending';
 editing={type:'account-deletion'};
 $('formTitle').textContent='删除我的账号数据';
 $('formSyncError').textContent='';
 $('fields').innerHTML='<p><strong>删除后无法恢复。</strong></p>'+
  '<p>将清除本站的个人资料、已登记邮箱、课表与订阅、作业、考试、待办、职业规划、收支、厨房库存、旅行记录、课程文件和旅行照片。本站会断开已保存的银行连接并删除其同步记录。</p>'+
  '<p class="hint">ChatGPT 登录账号、设备上已保存的文件、系统日历里的事项和已提交给站点负责人的反馈会保留。银行端的授权可在银行设置中撤销。本站会保留用于防止旧数据恢复的删除标记。</p>'+
  (pending?'':'<button type="button" class="link" data-export-before-deletion>先导出我的数据</button>')+
  '<label>输入「确认删除」<input name="confirmation" autocomplete="off" maxlength="4" required></label>';
 $('remove').hidden=true;
 saveButton.textContent=pending?'继续删除':'永久删除';
 saveButton.disabled=true;
 saveButton.classList.add('permanent-delete');
 const confirmation=$('fields').querySelector('[name="confirmation"]');
 confirmation.addEventListener('input',()=>{saveButton.disabled=confirmation.value!=='确认删除';});
 actions.hidden=false;
 if(!$('dialog').open)$('dialog').showModal();
 else confirmation.focus();
}
async function submitAccountDeletion(values,edit){
 if(saveButton.disabled||values.get('confirmation')!=='确认删除')return;
 saveButton.disabled=true;
 const error=$('formSyncError');
 error.textContent='正在删除账号数据…';
 try{
  const response=await fetch('/api/account-data',{method:'POST',headers:{...journalHeaders,'Content-Type':'application/json'},
   body:JSON.stringify({confirmation:'确认删除'})});
  const result=await response.json();
  if(response.ok&&result.ok){
   clearLocalAccountData();
   location.replace('/');
   return;
  }
  if(result.error==='cleanup_pending'){
   renderAccountRemoval('pending');
   if(editing===edit)error.textContent='部分数据尚未清除，请再试一次。';
  }else if(editing===edit)error.textContent='未能确认删除，请重试。';
 }catch{if(editing===edit)error.textContent='未能确认删除，请检查网络后重试。';}
 finally{if(editing===edit)saveButton.disabled=false;}
}
async function openRegistrations(page=0){
 const edit={type:'registrations'};
 editing=edit;
 $('formTitle').textContent='注册用户';
 $('formSyncError').textContent='';
 $('fields').textContent='正在读取注册用户…';
 $('remove').hidden=true;
 actions.hidden=true;
 try{
  const response=await fetch('/api/registrations?page='+page);
  if(!response.ok)throw Error();
  const {total,known,accounts}=await response.json();
  if(editing!==edit||!$('dialog').open)return;
  $('fields').innerHTML='<h3>已完成注册 '+esc(total)+' 人</h3>'+
   (known<total?'<p class="hint">还有 '+esc(total-known)+' 个账号暂无邮箱，已有用户重新打开网站后会补录可用的登录邮箱。</p>':'')+
   (accounts.length?'<ul class="registration-list">'+accounts.map(email=>'<li>'+esc(email)+'</li>').join('')+'</ul>':empty('暂无可显示的登录邮箱。'))+
   '<div class="feedback-settings">'+(page?'<button type="button" class="link" data-registration-page="'+(page-1)+'">上一页</button>':'')+
   ((page+1)*50<known?'<button type="button" class="link" data-registration-page="'+(page+1)+'">下一页</button>':'')+'</div>';
 }catch{if(editing===edit)$('fields').textContent='暂时无法读取注册用户，请稍后重试。';}
}
async function openFeedbackInbox(){
 const edit={type:'feedback-inbox'};
 editing=edit;
 $('formTitle').textContent='反馈收件箱';
 $('formSyncError').textContent='';
 $('fields').textContent='正在读取反馈…';
 $('remove').hidden=true;
 actions.hidden=true;
 try{
  const response=await fetch('/api/feedback');
  if(!response.ok)throw Error();
  const {entries,weekly}=await response.json();
  if(editing!==edit||!$('dialog').open)return;
  $('fields').innerHTML='<h3>最近 7 天 · 按环节统计</h3>'+
   (weekly.length?'<ul class="feedback-counts">'+weekly.map(row=>'<li>'+esc([row.stage,row.import_type].filter(Boolean).join(' · '))+' <strong>'+esc(row.count)+' 条</strong></li>').join('')+'</ul>':empty('最近 7 天还没有反馈。'))+
   '<h3>最新反馈</h3>'+(entries.length?entries.map(row=>{
    const title=[row.stage,row.import_type,new Date(row.created_at).toLocaleString('zh-CN')].filter(Boolean).map(esc).join(' · ');
    return '<details class="feedback-entry"><summary>'+title+'</summary><p>'+esc(row.message)+'</p>'+
     (row.error_text?'<p><strong>错误提示</strong><br>'+esc(row.error_text)+'</p>':'')+
     (row.attachment?'<a class="link" href="/api/feedback/'+encodeURIComponent(row.id)+'" download>下载 '+esc(row.attachment)+'</a>':'')+'</details>';
   }).join(''):empty('还没有收到反馈。'));
 }catch{if(editing===edit)$('fields').textContent='暂时无法读取反馈，请稍后重试。';}
}
function openForm(type,id){
 let record=id?(type==='tabula'?tabulaCourses():data[type]).find(x=>x.id===id):type==='profile'?currentProfile():type==='balance'?data.balance:['goal','budget'].includes(type)?{value:data[type]}:null;
 if(type==='classes' && record && !record.date){
  record={...record,date:shift(Number(record.day)-weekday),repeat:'weekly'};
 }
 editing={type,id,record};
 saveButton.textContent=t('保存');
 $('formTitle').textContent=type==='profile'?t(singular[type]):t(record?'编辑':'添加')+(appLanguage()==='en-GB'?' ':'')+t(singular[type]);
 const note=type==='timetable-subscription'?'<p class="hint">支持 Tabula、Google 日历的 iCal 地址，以及 Outlook 发布的 ICS 链接。链接会保存在你的账号下。</p>':type==='balance'?'<p class="hint">填入已包含当天全部已入账交易的余额。App 会从次日开始加减已记录的收支。</p>':'';
 $('fields').innerHTML=note+fields[type].map(f=>control(f,record??(type==='notes'?{term:data.currentCourseTerm??''}:null))).join('');
 if((type==='work'||type==='exams')&&record?.notesCourseId){
  $('fields').insertAdjacentHTML('beforeend',linkedCourseFolderButton(record));
 }
 if(type==='work')$('fields').insertAdjacentHTML('beforeend','<p class="hint">可粘贴自己学校的 Moodle 或其他教学平台的作业提交链接。撰写进度填 100% 会标为待提交，交完后再手动勾选「已提交」。</p>');
 if(type==='money'){
  const category=$('form').elements.category;
  category.closest('label').insertAdjacentHTML('afterend','<button type="button" class="link" data-inline-ledger-category aria-expanded="false" aria-controls="inlineLedgerCategory">'+t('＋ 自定义分类')+'</button>'+
   '<label id="inlineLedgerCategory" hidden>'+t('新分类名称')+'<input name="newLedgerCategory" maxlength="30" placeholder="例如：洗护、洗衣、购物" disabled></label>');
  const toggle=$('fields').querySelector('[data-inline-ledger-category]');
  const field=$('inlineLedgerCategory');
  const input=field.querySelector('input');
  toggle.addEventListener('click',()=>{
   const open=field.hidden;
   field.hidden=!open;
   input.disabled=!open;
   input.required=open;
   category.disabled=open;
   toggle.setAttribute('aria-expanded',String(open));
   toggle.textContent=open?'使用已有分类':'＋ 自定义分类';
   (open?input:category).focus();
  });
  $('fields').insertAdjacentHTML('beforeend','<details class="settling-template original-money"'+(record?.originalCurrency?' open':'')+'><summary>'+t('原币金额（可选）')+'</summary>'+
   '<p class="hint">上方的英镑金额填银行卡实际扣款。分类预算和旅行总额按英镑计算。</p>'+
   '<label>原币币种<input name="originalCurrency" maxlength="3" list="originalCurrencies" value="'+esc(record?.originalCurrency??'')+'" placeholder="例如 EUR"></label>'+
   '<datalist id="originalCurrencies">'+['EUR','USD','CNY','JPY','HKD','KRW','CHF','CAD','AUD','SGD'].map(code=>'<option value="'+code+'"></option>').join('')+'</datalist>'+
   control(['originalAmount','原币金额',{type:'number',step:'any',min:0,optional:true}],record)+'</details>');
 }
 if(type==='todos'){
  const followUp=$('fields').querySelector('[name="followUp"]');
  followUp.closest('label').insertAdjacentHTML('afterend','<p class="hint">设定日期后，到跟进当天才会出现在「今天做」。</p><button type="button" class="link" data-clear-todo-follow-up>'+t('取消等回复')+'</button>');
  const clear=$('fields').querySelector('[data-clear-todo-follow-up]');
  const syncClear=()=>{clear.hidden=!followUp.value;};
  followUp.addEventListener('input',syncClear);
  clear.addEventListener('click',()=>{followUp.value='';syncClear();followUp.focus();});
  syncClear();
  const repeat=$('fields').querySelector('[name="repeat"]');
  const due=$('fields').querySelector('[name="due"]');
  const syncRequired=()=>{due.required=repeat.value!=='none';};
  repeat.addEventListener('change',syncRequired);
  syncRequired();
  $('fields').insertAdjacentHTML('beforeend','<p class="hint">重复待办需要截止日期。完成本次后，会按原定日期生成下一次。</p>');
 }
 if(type==='trips'){
  $('fields').insertAdjacentHTML('beforeend','<details class="settling-template trip-location"><summary>地图位置（可选）</summary>'+
   '<p class="hint">一般会按城市和国家自动定位。也可以点击地图标记，或填写经纬度。</p>'+
   footprintMarkup('','id="tripLocationPicker" aria-hidden="true"')+
   '<div class="trip-coordinates"><label>纬度<input type="number" step="any" min="-90" max="90" name="latitude" value="'+esc(record?.latitude??'')+'"></label>'+
   '<label>经度<input type="number" step="any" min="-180" max="180" name="longitude" value="'+esc(record?.longitude??'')+'"></label></div></details>');
  $('fields').insertAdjacentHTML('beforeend','<label>照片（可选，JPG、PNG 或 WebP，最多 8 MB）<input type="file" name="tripPhoto" accept="image/jpeg,image/png,image/webp"></label>'+
   (record?.photo?control(['removeTripPhoto','移除现有照片',{type:'checkbox'}],null):''));
 }
 if(type==='profile'){
  const owner=document.querySelector('meta[name="journal-feedback-owner"]')?.content==='true';
  $('fields').insertAdjacentHTML('beforeend','<div class="feedback-settings"><button type="button" class="link" data-open-data-export>'+t('导出我的数据')+'</button><button type="button" class="link" data-feedback-form>'+t('反馈问题 / 提建议')+'</button>'+
   (owner?'<button type="button" class="link" data-feedback-inbox>'+t('反馈收件箱')+'</button><button type="button" class="link" data-registration-page="0">'+t('注册用户')+'</button>':'')+ '<button type="button" class="link delete" data-open-account-deletion>'+t('删除我的账号数据')+'</button></div>');
  $('fields').insertAdjacentHTML('beforeend','<p class="hint">日历、课程状态和新导入的 .ics 使用这个时区。更改时区会保留已存记录的日期和钟点；如需换算旧日历，请重新导入原文件。</p>');
  const presets=[['华威紫',defaultTheme],['海军蓝','#244c98'],['森林绿','#237550'],['莓果红','#a13a56'],['暖橙','#c46a32'],['石板灰','#596275']];
  $('fields').insertAdjacentHTML('beforeend','<div class="theme-presets" role="group" aria-label="主题色快捷选项">'+presets.map(([label,color])=>'<button type="button" class="link" data-theme-color="'+color+'" style="--swatch:'+color+'"><span aria-hidden="true"></span>'+label+'</button>').join('')+'</div>');
 }
 $('remove').hidden=!id;
 $('remove').textContent=type==='notes'?t('移除资料夹'):t('删除');
 actions.hidden=false;
 if(!$('dialog').open)$('dialog').showModal();
 else $('fields').querySelector('input,select')?.focus();
}
function toast(message){
 clearTimeout(toastTimer);
 $('toast').textContent=t(message);
 toastTimer=setTimeout(()=>$('toast').textContent='',2600);
}
const recordCollections=new Set(['classes','work','career','money','food','exams','notes','trips','todos','schoolLinks']);
const timetableSyncKeys=['tabula','tabulaChanges','timetableSubscription','timetableImport','timetableAlerts'];
function sameJournalValue(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&sameJournalValue(a[key],b[key]));
}
function mergeJournal(base,draft,cloud){
 const merged={...cloud};
 const conflicts=[];
 function mergeValue(key,previous,local,remote,apply){
  if(sameJournalValue(previous,local))return;
  if(sameJournalValue(previous,remote)||sameJournalValue(local,remote)){apply(local);return;}
  conflicts.push({key,local,remote,apply});
 }
 const assign=(target,key,value)=>{if(value===undefined)delete target[key];else target[key]=value;};
 const timetable=journal=>Object.fromEntries(timetableSyncKeys.filter(key=>Object.hasOwn(journal,key)).map(key=>[key,journal[key]]));
 mergeValue('timetableSubscription',timetable(base),timetable(draft),timetable(cloud),value=>{
  for(const key of timetableSyncKeys)assign(merged,key,value[key]);
 });
 for(const key of new Set([...Object.keys(base),...Object.keys(draft),...Object.keys(cloud)])){
  if(timetableSyncKeys.includes(key))continue;
  const versions=[base[key],draft[key],cloud[key]];
  if(recordCollections.has(key)&&versions.every(list=>list===undefined||Array.isArray(list)&&
   list.every(item=>item&&typeof item.id==='string')&&new Set(list.map(item=>item.id)).size===list.length)){
   const [before,local,remote]=versions.map(list=>new Map((list??[]).map(item=>[item.id,item])));
   const records=new Map(remote);
   const update=()=>{merged[key]=[...records.values()];};
   for(const id of new Set([...before.keys(),...local.keys()])){
    mergeValue(key,before.get(id),local.get(id),remote.get(id),value=>{
     if(value===undefined)records.delete(id);else records.set(id,value);
     update();
    });
   }
  }else mergeValue(key,...versions,value=>assign(merged,key,value));
 }
 return {merged,conflicts};
}
const syncNames={profile:'个人设置',timetableSubscription:'课表订阅',schoolLinks:'学校常用链接',goal:'职业目标',
 moneyCategories:'自定义分类',budget:'月预算',laundryRoom:'洗衣房',name:'名称',amount:'金额（GBP）',kind:'类型',
 category:'分类',due:'截止日期',dueTime:'截止时间',details:'备注',place:'地点',done:'已完成',progress:'进度',
 start:'开始时间',end:'结束时间',photo:'照片'};
function syncValue(value,key){
 if(value===undefined||value===null||value==='')return '—';
 if(key==='photo')return t('有附件');
 if(typeof value==='boolean')return t(value?'是':'否');
 return typeof value==='object'?JSON.stringify(value,null,2):String(value);
}
function syncDifference({local,remote}){
 if([local,remote].every(value=>value===undefined||value&&typeof value==='object'&&!Array.isArray(value))){
  const keys=[...new Set([...Object.keys(local??{}),...Object.keys(remote??{})])].filter(key=>key!=='id'&&key!=='kept'&&!sameJournalValue(local?.[key],remote?.[key]));
  if(keys.length)return keys.map(key=>'<tr><th scope="row">'+esc(t(syncNames[key]??key))+'</th><td>'+esc(syncValue(local?.[key],key))+'</td><td>'+esc(syncValue(remote?.[key],key))+'</td></tr>').join('');
 }
 return '<tr><th scope="row">'+t('内容')+'</th><td>'+esc(syncValue(local))+'</td><td>'+esc(syncValue(remote))+'</td></tr>';
}
function reviewSyncConflict(conflicts){
 const dialog=$('syncReview');
 const form=$('syncReviewForm');
 const caption=side=>t(side==='local'?'我的修改':'云端版本');
 $('syncReviewTitle').textContent=t('核对同步冲突');
 $('syncReviewHint').textContent=t('另一台设备也改了这些内容。你的填写还在，请核对差异后选择保留本次修改，或放弃本次修改并使用云端版本。');
 $('syncReviewCancel').textContent=t('返回继续编辑');
 $('syncReviewSave').textContent=t('保留我的修改');
 $('syncReviewCloud').textContent=t('放弃本次修改，使用云端');
 $('syncReviewItems').innerHTML=conflicts.map(item=>{
  const heading=t(labels[item.key]??syncNames[item.key]??item.key);
  const name=item.local?.name??item.remote?.name;
  return '<fieldset><legend>'+esc(heading)+(name?' · '+esc(name):'')+'</legend>'+
   '<div class="sync-comparison"><table><thead><tr><th scope="col">'+t('字段')+'</th><th scope="col">'+caption('local')+'</th><th scope="col">'+caption('remote')+'</th></tr></thead><tbody>'+
   syncDifference(item)+'</tbody></table></div></fieldset>';
 }).join('');
 return new Promise(resolve=>{
  let choice=null;
  form.onsubmit=event=>{
   event.preventDefault();
   choice=event.submitter?.value??null;
   dialog.close();
  };
  dialog.addEventListener('close',()=>{form.onsubmit=null;resolve(choice);},{once:true});
  dialog.showModal();
 });
}
async function persist(next,message,subscriptionUrl){
 if(!ready||saving){toast('请等待当前同步完成');return false;}
 saving=true;
 let base=data;
 let expectedRevision=revision;
 try{
  delete $('syncStatus').dataset.readFailed;
  syncStatus('正在保存…');
  next=withCourseFolders(next);
  for(let attempt=0;attempt<5;attempt++){
   const response=await writeJournal(next,expectedRevision,subscriptionUrl);
   if(response.status===401||response.status===403){location.reload();return false;}
   if(response.ok){
    revision=(await response.json()).revision;
    data=next;
    render();
    markSynced();
    if(message)toast(message);
    return true;
   }
   if(response.status!==409)throw Error('save failed');
   const latest=await fetch('/api/journal',{headers:journalHeaders,cache:'no-store'});
   if(!latest.ok)throw Error('read failed');
   const remote=await latest.json();
   if(!remote.data||remote.revision<=expectedRevision)throw Error('unexpected revision');
   const cloud=normalizeJournal(remote.data);
   const {merged,conflicts}=mergeJournal(base,next,cloud);
   if(conflicts.length){
    syncStatus('有同步冲突待处理');
    const choice=await reviewSyncConflict(conflicts);
    if(!choice){
     syncStatus('修改尚未保存');
     $('formSyncError').textContent=t('修改尚未保存');
     return false;
    }
    if(choice==='remote'){
     data=cloud;
     revision=remote.revision;
     render();
     markSynced();
     if($('dialog').open)$('dialog').close();
     toast('已使用云端版本');
     return false;
    }
    for(const conflict of conflicts)conflict.apply(conflict.local);
   }
   if(sameJournalValue(merged,cloud)&&subscriptionUrl===undefined){
    data=cloud;
    revision=remote.revision;
    render();
    markSynced();
    if(message)toast(message);
    return true;
   }
   base=cloud;
   expectedRevision=remote.revision;
   next=withCourseFolders(merged);
   syncStatus('正在保存…');
  }
  syncStatus('修改尚未保存');
  $('formSyncError').textContent=t('其他设备仍在更新，请再试一次。');
  return false;
 }catch{
  syncStatus('保存失败，请重试');
  $('formSyncError').textContent=t('保存失败，请检查网络后重试。');
  toast('保存失败，请重试');
  return false;
 }finally{saving=false;}
}
function showConflict(){
 syncStatus('修改尚未保存');
 $('formSyncError').textContent=t('修改尚未保存');
}
function preserveCourseNames(next){
 for(const x of next.work.filter(x=>x.course && !next.classes.some(c=>c.id===x.course))){
  x.courseName=coursework(x);
  x.course='';
 }
}
async function toggleStudyReminder(type,id){
 if(!Object.hasOwn(studyReminderRules,type))return;
 const item=data[type].find(record=>record.id===id);
 if(!item)return;
 const remind=!item.remind;
 const collection=data[type].map(record=>record.id===id?{...record,remind,kept:true}:record);
 if(await persist({...data,[type]:collection},remind?'已开启'+studyReminderRules[type].label+'提醒':'已关闭提醒')){
  [...document.querySelectorAll('[data-remind-id]')].find(button=>button.dataset.remindId===id&&button.dataset.remindType===type)?.focus({preventScroll:true});
 }
}
document.addEventListener('click',e=>{
 const deletionButton=e.target.closest('[data-open-account-deletion]');
 if(deletionButton&&((ready&&revision>0)||accountRemovalState==='pending')){
  openAccountDeletion();
  return;
 }
 if(!ready)return;
 const pin=e.target.closest('[data-footprint-city]');
 if(pin){openFootprintCity(pin.dataset.footprintCity);return;}
 const picker=e.target.closest('#tripLocationPicker');
 if(picker){
  const bounds=picker.getBoundingClientRect();
  const form=$('form');
  form.elements.latitude.value=(90-(e.clientY-bounds.top)*180/bounds.height).toFixed(4);
  form.elements.longitude.value=((e.clientX-bounds.left)*360/bounds.width-180).toFixed(4);
  return;
 }
 const b=e.target.closest('button');
 if(!b)return;
 if(revision===0){
  if(b.hasAttribute('data-onboarding-back')){
   onboardingStep=1;
   renderOnboarding();
   $('onboardingForm').querySelector('input')?.focus({preventScroll:true});
  }
  return;
 }
 const {go,add,edit,id,pick}=b.dataset;
 if(b.hasAttribute('data-pin-laundry')){toggleLaundryPin(b);return;}
 if(b.hasAttribute('data-edit-laundry')){openLaundryEditor();return;}
 if(b.hasAttribute('data-remove-laundry')){
  if(confirm('移除保存的洗衣房链接？'))persist({...data,laundryRoom:null,laundryPinned:false},'已移除洗衣房链接').then(saved=>{if(saved)$('dialog').close();});
  return;
 }
 if(b.hasAttribute('data-laundry-reminder')){openLaundryReminder(b.dataset.laundryReminder);return;}
 if(b.hasAttribute('data-refresh-laundry')){refreshLaundry(true);return;}
 if(b.hasAttribute('data-download-week')){openWeekImage();return;}
 if(b.hasAttribute('data-manage-school-links')){openSchoolLinks();return;}
 if(b.hasAttribute('data-add-school-link')){openSchoolLinkEditor();return;}
 if(b.dataset.editSchoolLink){openSchoolLinkEditor(b.dataset.editSchoolLink);return;}
 if(b.dataset.pinSchoolLink){updateSchoolLink(b.dataset.pinSchoolLink,b);return;}
 if(b.dataset.deleteSchoolLink){updateSchoolLink(b.dataset.deleteSchoolLink,b,true);return;}
 if(b.hasAttribute('data-subscription-file')){
  $('dialog').close();
  const input=$('tabulaFile');
  if(input)input.click();
  else location.hash='classes';
  return;
 }
 if(b.dataset.addShoppingFood){addFoodToShopping(b.dataset.addShoppingFood,b);return;}
 if(b.hasAttribute('data-open-shopping')){openShoppingList();return;}
 if(b.hasAttribute('data-add-shopping-todo')){openFastEntry('todos',{shopping:true});return;}
 if(b.dataset.workReady){toggleWorkReady(b.dataset.workReady,b);return;}
 if(b.dataset.categoryBudgetReminder){toggleBudgetReminder(b.dataset.categoryBudgetReminder,b);return;}
 if(b.hasAttribute('data-current-course-term')){openCurrentCourseTerm();return;}
 if(b.dataset.courseTermToggle){toggleCourseTerm(b.dataset.courseTermToggle,b);return;}
 if(b.hasAttribute('data-search-past-courses')){searchPastCourses();return;}
 if(b.dataset.editWorkSteps){openWorkSteps(b.dataset.editWorkSteps);return;}
 if(b.hasAttribute('data-add-work-step')){changeWorkStepDraft(null);return;}
 if(b.hasAttribute('data-remove-work-step')){changeWorkStepDraft(Number(b.dataset.removeWorkStep));return;}
 if(b.hasAttribute('data-home-card-order')){openHomeCardOrder();return;}
 if(b.dataset.homeCard){moveHomeCard(b.dataset.homeCard,Number(b.dataset.homeMove));return;}
 if(b.hasAttribute('data-reset-ledger-filters')){
  Object.assign(ledgerFilters,{month:'',category:'',kind:'',search:''});
  render();
  $('ledgerSearch')?.focus({preventScroll:true});
  return;
 }
 if(b.dataset.followUpTodo){
  openForm('todos',b.dataset.followUpTodo);
  $('form').elements.followUp.focus();
  return;
 }
 if(b.dataset.planTodo){toggleTodoToday(b.dataset.planTodo,b);return;}
 if(b.hasAttribute('data-review-month')){
  const step=Number(b.dataset.reviewMonth);
  const current=date.slice(0,7);
  const target=step?shiftReviewMonth(reviewRange().month,step):current;
  reviewMonth=target<current?target:null;
  render();
  const buttons=$('content').querySelectorAll('[data-review-month]');
  (Array.from(buttons).find(button=>Number(button.dataset.reviewMonth)===step&&!button.disabled)??buttons[0])?.focus({preventScroll:true});
  return;
 }
 if(b.hasAttribute('data-edit-category-budget')){openCategoryBudget(b.dataset.editCategoryBudget);return;}
 if(b.hasAttribute('data-new-ledger-category')){openLedgerCategory();return;}
 if(b.dataset.suggestLedgerCategory&&editing?.type==='ledger-category'){
  const field=$('fields').querySelector('[name="name"]');
  field.value=b.dataset.suggestLedgerCategory;
  field.focus();
  return;
 }
 if(b.hasAttribute('data-undo-bulk-ledger')){undoBulkLedger(b);return;}
 if(b.hasAttribute('data-bulk-ledger')){openBulkLedger();return;}
 if(b.dataset.studyCalendar){openStudyCalendar(b.dataset.studyCalendar,b.dataset.studyId);return;}
 if(b.hasAttribute('data-download-study-calendar')){downloadStudyCalendar();return;}
 if(Object.hasOwn(quickEntryLabels,b.dataset.fastEntry)){openFastEntry(b.dataset.fastEntry);return;}
 if(b.hasAttribute('data-export-before-deletion')){saveButton.classList.remove('permanent-delete');openDataExport({returnToDelete:true});return;}
 if(b.hasAttribute('data-open-data-export')){openDataExport();return;}
 if(b.dataset.downloadExport&&editing?.type==='data-export'){downloadDataExport(b.dataset.downloadExport);return;}
 if(b.hasAttribute('data-mobile-more')){openMobileMore();return;}
 if(go&&editing?.type==='mobile-more'&&$('dialog').open)$('dialog').close();
 if(b.hasAttribute('data-verify-week')){
  weekOffset=0;
  $('dialog').close();
  if(page==='classes'){
   render();
   document.querySelector('[data-week="0"]')?.focus({preventScroll:true});
  }else location.hash='classes';
  return;
 }
 if(b.hasAttribute('data-report-import')&&editing?.importIssue){
  const {type,items,importIssue}=editing;
  if(items){
   const selected=new Set(new FormData($('form')).getAll('importItem'));
   const {skipped,duplicates}=editing;
   importIssue.back=()=>previewImport(type,{items,skipped,duplicates},selected);
  }
  openFeedback(importIssue);
  return;
 }
 if(b.hasAttribute('data-back-import')&&editing?.back){editing.back();return;}
 if(b.dataset.retryImport){
  const input=$(b.dataset.retryImport);
  if(input){$('dialog').close();input.click();}
  return;
 }
 if(b.dataset.tripExpenses){openTripExpenses(b.dataset.tripExpenses);return;}
 if(b.hasAttribute('data-trip-ledger')){$('dialog').close();location.hash='money';return;}
 if(b.hasAttribute('data-settling-checklist')){openSettlingChecklist();return;}
 if(b.hasAttribute('data-feedback-form')){openFeedback();return;}
 if(b.hasAttribute('data-registration-page')){openRegistrations(Number(b.dataset.registrationPage));return;}
 if(b.hasAttribute('data-feedback-inbox')){openFeedbackInbox();return;}
 if(b.dataset.upcomingWeek!==undefined)weekOffset=Number(b.dataset.upcomingWeek);
 if(go)location.hash=go;
 if(b.dataset.remindType){toggleStudyReminder(b.dataset.remindType,b.dataset.remindId);return;}
 if(b.dataset.themeColor && editing?.type==='profile')$('fields').querySelector('input[type=color]').value=b.dataset.themeColor;
 if(b.dataset.noteCourse){
  if(!data.notes.some(folder=>folder.id===b.dataset.noteCourse&&!folder.archived))return;
  if($('dialog').open)$('dialog').close();
  selectedCourse=b.dataset.noteCourse;
  noteSearch=b.dataset.noteSearchFile??'';
  noteFiles=noteFileCache.get(selectedCourse)??null;
  expandedNoteGroups.clear();
  notesError='';
  activePageMotion?.cancel();
  if(page!=='notes'){
   location.hash='notes';
   return;
  }
  render();
  refreshNotes();
 }
 if(b.hasAttribute('data-notes-back')){
  selectedCourse='';
  notesRequest++;
  render();
  animatePage(-1);
 }
 if(b.dataset.restoreFolder)setCourseArchived(b.dataset.restoreFolder,false);
 if(b.hasAttribute('data-note-refresh'))refreshNotes();
 if(b.dataset.noteUpload)showNoteUpload(b.dataset.noteUpload);
 if(b.hasAttribute('data-add-note-category')||b.dataset.noteAddChild){
  const course=courseForNotes();
  if(course){
   openForm('note-category');
   editing.course=course.id;
   editing.parentId=b.dataset.noteAddChild??null;
   if(editing.parentId)$('formTitle').textContent='添加子分类';
  }
 }
 if(b.dataset.hideCategory)setCategoryRemoved(b.dataset.hideCategory,true);
 if(b.dataset.restoreCategory)setCategoryRemoved(b.dataset.restoreCategory,false);
 if(b.dataset.noteMove)showNoteMove(b.dataset.noteMove);
 if(b.dataset.noteDownload)actOnNote(b.dataset.noteDownload,false);
 if(b.dataset.noteDelete)actOnNote(b.dataset.noteDelete,true);
 if(b.hasAttribute('data-mark-timetable-alerts')){persist({...data,timetableAlerts:[]},'课表变更已标记为已看');return;}
 if(b.hasAttribute('data-refresh-timetable'))refreshTimetable();
 if(b.hasAttribute('data-stop-timetable'))stopTimetableSubscription();
 if(b.hasAttribute('data-add-first-todo')){
  openFastEntry('todos',{fromStartGuide:true});
  return;
 }
 if(b.hasAttribute('data-dismiss-start-guide')){
  dismissStartGuide(b);
  return;
 }
 if(b.hasAttribute('data-import'))$('tabulaFile').click();
 if(b.dataset.spendingPeriod || b.dataset.spendingOffset!==undefined){
  if(b.dataset.spendingPeriod){
   spendingPeriod=b.dataset.spendingPeriod;
   spendingOffset=0;
  }else{
   const step=Number(b.dataset.spendingOffset);
   spendingOffset=step?spendingOffset+step:0;
  }
  render();
  animatePage();
  const attr=b.dataset.spendingPeriod?'spending-period':'spending-offset';
  const value=b.dataset.spendingPeriod??b.dataset.spendingOffset;
  document.querySelector('[data-'+attr+'="'+value+'"]')?.focus({preventScroll:true});
 }
 if(b.hasAttribute('data-exam-import'))$('examFile').click();
 if(b.dataset.deleteExam)removeRecord('exams',b.dataset.deleteExam);
 if(b.dataset.deleteTodo)removeRecord('todos',b.dataset.deleteTodo);
 if(b.dataset.bankAction){bankCommand(b.dataset.bankAction);return;}
 if(b.hasAttribute('data-bank-import'))$('bankFile').click();
 if(b.hasAttribute('data-moodle-import'))$('moodleFile').click();
 if(b.dataset.week!==undefined){
  weekOffset=Number(b.dataset.week)===0?0:weekOffset+Number(b.dataset.week);
  render();
  animatePage();
  document.querySelector('[data-week="'+b.dataset.week+'"]')?.focus({preventScroll:true});
 }
 if(add||pick)openForm(add||pick);
 if(edit)openForm(edit,id);
 if(b.dataset.deleteCourse)removeRecord('tabula',b.dataset.deleteCourse);
 if(b.hasAttribute('data-clear') && confirm('清空尚未编辑的示例记录？')){
  const next=structuredClone(data);
  for(const type of Object.keys(labels).filter(key=>Object.hasOwn(fields,key))){
   next[type]=next[type].filter(x=>x.kept);
  }
  preserveCourseNames(next);
  if(!next.goalEdited)next.goal='';
  if(!next.budgetEdited)next.budget=0;
  next.demo=false;
  persist(next,'示例已清空');
 }
});
document.addEventListener('toggle',event=>{
 if(event.target.id==='pastCourses'&&event.target.isConnected)pastCoursesOpen=event.target.open;
},true);
document.addEventListener('keydown',event=>{
 if(event.target.id==='pastCourseSearch'&&event.key==='Enter'){event.preventDefault();searchPastCourses();}
});
document.addEventListener('input',event=>{
 if(event.target.id==='ledgerSearch'){
  ledgerFilters.search=event.target.value;
  updateLedgerResults();
  return;
 }
 if(event.target.id==='bulkLedgerSearch'){
  const term=event.target.value.trim().toLowerCase();
  let matched=false;
  for(const row of $('bulkLedgerList').querySelectorAll('label')){
   row.hidden=!row.textContent.toLowerCase().includes(term);
   if(!row.hidden)matched=true;
  }
  $('bulkLedgerEmpty').hidden=matched;
  return;
 }
 if(event.target.id==='tripExpenseSearch'){
  const query=event.target.value.trim().toLowerCase();
  let matches=0;
  for(const label of $('tripExpenseList').querySelectorAll('label')){
   label.hidden=!label.textContent.toLowerCase().includes(query);
   if(!label.hidden)matches++;
  }
  $('tripExpenseNoMatch').hidden=Boolean(matches);
  return;
 }
 if(event.target.id==='homeSearch'){
  homeSearchQuery=event.target.value;
  $('homeSearchResults').innerHTML=homeSearchMarkup(homeSearchQuery);
  return;
 }
 if(event.target.id==='pastCourseSearch'){pastSearchQuery=event.target.value;return;}
 if(event.target.id!=='noteSearch')return;
 noteSearch=event.target.value;
 updateCourseCategories();
});
document.addEventListener('change',async e=>{
 const checkbox=e.target;
 if(checkbox.dataset.workStep){await toggleWorkStep(checkbox);return;}
 if(checkbox.matches('.ledger-filters select')){
  ledgerFilters[checkbox.name]=checkbox.value;
  updateLedgerResults();
  return;
 }
 if(checkbox.name==='bulkTransaction'){
  const checked=$('bulkLedgerList').querySelectorAll('input:checked').length;
  $('bulkLedgerCount').textContent='已选 '+checked+' 笔';
  $('formSyncError').textContent='';
  return;
 }
 const overdue=checkbox.closest('#overdueRows');
 const homeToday=checkbox.closest('#homeToday');
 const shoppingList=checkbox.closest('.shopping-list-panel');
 const todoId=checkbox.dataset.todoDone;
 if(todoId){
  const todo=data.todos.find(item=>item.id===todoId);
  if(!todo)return;
  const done=checkbox.checked;
  checkbox.disabled=true;
  const {todos,next:following}=saveTodoOccurrence(data.todos,{...todo,done,kept:true},todo);
  if(await persist({...data,todos},following?'待办已完成，下次 '+following.due:done?'待办已完成':'已恢复待办')){
   const next=[...document.querySelectorAll('[data-todo-done]')].find(input=>input.dataset.todoDone===todoId);
   (next??(overdue?$('overdueSummary'):homeToday?$('homeToday')?.querySelector('button'):shoppingList?$('shoppingListHeading'):$('weekAgenda')?.querySelector('button')))?.focus({preventScroll:true});
  }else{checkbox.checked=Boolean(todo.done);checkbox.disabled=false;}
  return;
 }
 const assignmentId=checkbox.dataset.workDone;
 if(assignmentId){
  const assignment=data.work.find(x=>x.id===assignmentId);
  if(!assignment)return;
  const done=checkbox.checked;
  const target=done?'submitted':assignment.wasReadyBeforeSubmitting?'ready':'writing';
  const updated=updateWorkSubmission(assignment,target);
  const work=data.work.map(x=>x.id===assignmentId?updated:x);
  if(await persist({...data,work},done?'已确认提交':'已恢复待办')){
   const next=[...document.querySelectorAll('[data-work-done]')].find(input=>input.dataset.workDone===assignmentId);
   (overdue?$('overdueSummary'):next)?.focus({preventScroll:true});
  }else checkbox.checked=workIsSubmitted(assignment);
  return;
 }
 const moodle=e.target.id==='moodleFile';
 const bank=e.target.id==='bankFile';
 const exam=e.target.id==='examFile';
 if(!moodle && !bank && !exam && e.target.id!=='tabulaFile')return;
 const file=e.target.files[0];
 if(!file)return;
 try{
  if(file.size>5*1024*1024)throw Error('文件超过 5 MB');
  const text=await file.text();
  if(moodle||bank||exam){
   e.target.value='';
   const preview=exam?examImport(text,/\.csv$/i.test(file.name)||file.type==='text/csv'):bank?bankTransactions(text):moodleAssignments(text);
   if(!preview.items.length)throw Error(exam?(preview.duplicates?'可读取的考试已导入':'文件中没有可识别的考试日期和时间'):bank?(preview.duplicates&&!preview.skipped?'这些交易已导入':'文件中没有可导入的新英镑交易'):'文件中没有可导入的 Moodle 截止事项');
   previewImport(exam?'exam-import':bank?'bank':'moodle',preview);
   return;
  }
  e.target.value='';
  if(subscriptionBusy){toast('请等待课表订阅刷新完成。');return;}
  showTimetablePreview(importTimetable(text,'preview'));
 }catch(error){
  e.target.value='';
  showImportIssue(e.target.id,error.message||'无法读取文件。');
 }
});
const quickEntryLabels={todos:'记待办',money:'记支出'};
function openFastEntry(kind,{fromStartGuide=false,shopping=false}={}){
 const todayDate=zonedParts(new Date(),journalTimeZone()).due;
 editing={type:'fast-entry',kind,todayDate,fromStartGuide,shopping};
 $('formTitle').textContent=shopping?'添加采购项':t(quickEntryLabels[kind]);
 $('formSyncError').textContent='';
 const money=kind==='money';
 const title=money?'用途':'事项';
 const name='<label>'+title+'<input name="name" maxlength="'+(money?160:100)+'" placeholder="'+(money?'例如：火车票':shopping?'例如：牛奶':'例如：周五交房租')+'" required></label>';
 $('fields').innerHTML=money?control(['amount','金额（GBP）',{type:'number',min:.01,step:.01}],null)+name+
  '<p class="hint">日期默认今天（'+esc(todayDate)+'）。</p>':
  name+control(['due','截止日期（可选）',calendar(true)],null);
 $('remove').hidden=true;
 saveButton.textContent=t('保存');
 saveButton.disabled=false;
 actions.hidden=false;
 if(!$('dialog').open)$('dialog').showModal();
 $('fields').querySelector('input').focus();
}
async function saveFastEntry(values,edit){
 if(saveButton.disabled)return;
 const name=String(values.get('name')??'').trim();
 const error=$('formSyncError');
 const money=edit.kind==='money';
 if(!name||name.length>(money?160:100)){error.textContent=money?'请填写支出用途。':'请填写待办事项。';return;}
 const record={id:crypto.randomUUID(),name,kept:true};
 if(money){
  const amount=Number(values.get('amount'));
  const cents=Math.round(amount*100);
  if(!Number.isSafeInteger(cents)||cents<1||Math.abs(amount-cents/100)>1e-9){
   error.textContent='请输入大于零的金额，最多两位小数。';
   return;
  }
  Object.assign(record,{amount:cents/100,due:edit.todayDate,kind:'支出',category:'其他'});
 }else{
  Object.assign(record,{due:String(values.get('due')??''),category:'生活',done:false,repeat:'none',details:''});
  if(edit.shopping)record.shopping=true;
 }
 saveButton.disabled=true;
 try{
  if(await persist({...data,[edit.kind]:[...data[edit.kind],record]},money?'支出已记下':'待办已添加')){
   if(editing===edit&&$('dialog').open){
    $('dialog').close();
    if(edit.fromStartGuide)location.hash='todos';
   }
  }
 }finally{if(editing===edit)saveButton.disabled=false;}
}
$('add').onclick=()=>{
 if(Object.hasOwn(quickEntryLabels,page)){openFastEntry(page);return;}
 editing=null;
 $('formTitle').textContent='快速添加';
 $('formSyncError').textContent='';
 $('fields').innerHTML='<div class="quick-entry-grid">'+Object.entries(quickEntryLabels).map(([key,label])=>
  '<button type="button" class="link" data-fast-entry="'+key+'">'+icon(key)+'<strong>'+label+'</strong></button>').join('')+'</div>'+
  '<details class="settling-template"><summary>其他记录</summary>'+Object.keys(labels).filter(key=>Object.hasOwn(fields,key)).map(key=>
   '<button type="button" class="row" data-pick="'+key+'">'+icon(key)+'<span class="row-label">'+singular[key]+'</span><span>＋</span></button>').join('')+'</details>';
 actions.hidden=true;
 $('dialog').showModal();
};
$('syncReviewCancel').onclick=()=>$('syncReview').close();
$('close').onclick=()=>$('dialog').close();
$('dialog').addEventListener('close',()=>{
 if(weekImageUrl){
  const url=weekImageUrl;
  weekImageUrl=null;
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 $('dialog').classList.remove('mobile-more');
 saveButton.classList.remove('permanent-delete');
 $('mobileMore')?.setAttribute('aria-expanded','false');
 $('formSyncError').textContent='';
 saveButton.disabled=false;
 if(notesNeedRender)updateCourseCategories();
});
async function removeRecord(type,id){
 const course=type==='tabula'?tabulaCourses().find(x=>x.id===id):type==='classes'?data.classes.find(x=>x.id===id):null;
 const repeats=course && (course.repeat?course.repeat!=='once':!course.date);
 const todo=type==='todos'?data.todos.find(item=>item.id===id):null;
 if(type==='todos'&&!todo)return;
 if(!confirm(todo?'删除待办「'+todo.name+'」？':repeats?'删除这门课及其所有重复安排？':'删除这条'+singular[type]+'记录？'))return;
 const next=structuredClone(data);
 if(type==='tabula')next.tabulaChanges={...next.tabulaChanges,[id]:null};
 else next[type]=next[type].filter(x=>x.id!==id);
 if(type==='money')forgetLedgerUndoItem(next,id);
 if(type==='trips')next.money=next.money.map(item=>{
  if(item.tripId!==id)return item;
  const {tripId,...expense}=item;
  return expense;
 });
 if(type==='classes')preserveCourseNames(next);
 const photo=type==='trips'?data.trips.find(trip=>trip.id===id)?.photo:null;
 if(await persist(next,'记录已删除')){if(photo&&!data.trips.some(trip=>trip.photo===photo))removeTripPhoto(photo);$('dialog').close();}
}
$('remove').onclick=()=>editing.type==='notes'?setCourseArchived(editing.id,true):removeRecord(editing.type,editing.id);
$('form').addEventListener('submit',async e=>{
 e.preventDefault();
 if(!editing)return;
 const {type,id}=editing;
 if(type==='account-deletion'){
  await submitAccountDeletion(new FormData(e.currentTarget),editing);
  return;
 }
 if(!ready)return;
 if(type==='home-card-order'){await saveHomeCardOrder(editing);return;}
 const values=new FormData(e.currentTarget);
 if(type==='laundry-reminder'){downloadLaundryReminder(values,editing);return;}
 if(type==='laundry-room'){await saveLaundryRoom(values,editing);return;}
 if(type==='school-link'){await saveSchoolLink(values,editing);return;}
 if(type==='school-links')return;
 if(type==='current-course-term'){await saveCurrentCourseTerm(values,editing);return;}
 if(type==='work-steps'){await saveWorkSteps(values,editing);return;}
 if(type==='category-budget'){await saveCategoryBudget(values,editing);return;}
 if(type==='ledger-category'){await saveLedgerCategory(values,editing);return;}
 if(type==='bulk-ledger'){await saveBulkLedger(values,editing);return;}
 if(type==='fast-entry'){await saveFastEntry(values,editing);return;}
 if(type==='trip-expenses'){await saveTripExpenses(id,values);return;}
 if(type==='feedback'){await submitFeedback(values,editing);return;}
 if(type==='settling-checklist'){await importSettlingItems(values);return;}
 if(type==='feedback-inbox'||type==='registrations'||type==='import-issue'||type==='footprint-city'||type==='timetable-verification'||type==='mobile-more'||type==='data-export'||type==='study-calendar'||type==='week-image')return;
 if(type==='timetable-preview'){await confirmTimetablePreview(editing);return;}
 if(type==='timetable-subscription'){
  if(subscriptionBusy)return;
  const url=String(values.get('url')??'').trim();
  if(!url)return;
  saveButton.disabled=true;
  $('formSyncError').textContent='正在读取课表…';
  if(!await refreshTimetable({url})){
   if($('formSyncError').textContent==='正在读取课表…')$('formSyncError').textContent='未能读取订阅，请重试。';
   saveButton.disabled=false;
  }
  return;
 }
 if(type==='note-upload'){await uploadNote(values,editing);return;}
 if(type==='note-move'){await moveNote(values,editing);return;}
 if(type==='note-category'){
  const name=String(values.get('name')??'').trim();
  const course=data.notes.find(x=>x.id===editing.course&&!x.archived);
  if(!course)return;
  if(!name||name.length>48){$('formSyncError').textContent='请输入 1 到 48 个字符的分类名称。';return;}
  const parentId=editing.parentId??null;
  const {categories}=courseCategoryTree(course);
  if(parentId&&!categories.some(node=>node.id===parentId&&!node.archived))return;
  if(categories.some(node=>node.parentId===parentId&&categoryKey(node.name)===categoryKey(name))){
   $('formSyncError').textContent='这个位置已有同名分类。若已移除，可以恢复。';return;
  }
  const node={id:crypto.randomUUID(),parentId,name};
  if(parentId)expandedNoteGroups.add(noteGroupKey(course.id,parentId));
  if(await saveCategoryTree(course,[...categories,node],'分类已添加'))$('dialog').close();
  return;
 }
 if(type==='moodle'||type==='bank'||type==='exam-import'){
  const selected=values.getAll('importItem').map(index=>editing.items[Number(index)]);
  if(!selected.length){$('fields').querySelector('.hint').textContent='请至少勾选一条要导入的记录。';return;}
  if(type==='exam-import'){
   const known=new Set(data.exams.map(examKey));
   const added=selected.filter(x=>!known.has(examKey(x))).map(x=>({...x,id:crypto.randomUUID(),kept:true}));
   if(await persist({...data,exams:[...data.exams,...added]},'已导入 '+added.length+' 场考试'))$('dialog').close();
   return;
  }
  if(type==='bank'){
   const known=new Set(data.money.map(x=>x.bankKey));
   const added=selected.filter(x=>!known.has(x.bankKey)).map(x=>({...x,id:crypto.randomUUID(),kept:true}));
   if(await persist({...data,money:[...data.money,...added]},'已导入 '+added.length+' 条收支'))$('dialog').close();
   return;
  }
  const work=new Map(data.work.map(x=>[x.id,x]));
  const existing=new Map(data.work.filter(x=>x.moodleUid).map(x=>[x.moodleUid,x]));
  for(const {moodleUid,name,due,dueTime,courseName} of selected){
   const previous=existing.get(moodleUid);
   const id=previous?.id??crypto.randomUUID();
   work.set(id,{name,course:'',courseName,progress:0,...previous,id,moodleUid,due,dueTime,kept:true});
  }
  if(await persist({...data,work:[...work.values()]},'已导入或更新 '+selected.length+' 条作业'))$('dialog').close();
  return;
 }
 const record=Object.fromEntries(fields[type].map(([k,,o])=>[k,o?.type==='number'?Number(values.get(k)):o?.type==='checkbox'?values.has(k):String(values.get(k)).trim()]));
 if(record.name===''){toast('请输入名称');return;}
 if(type==='work'&&record.submissionUrl){
  const url=safeExternalHttpsUrl(record.submissionUrl);
  if(!url){$('formSyncError').textContent='请输入学校教学平台的 https:// 链接。';return;}
  record.submissionUrl=url;
 }
 const newLedgerCategory=type==='money'&&values.has('newLedgerCategory')?String(values.get('newLedgerCategory')).trim():null;
 if(type==='money'){
  if(newLedgerCategory!==null){
   const categoryError=ledgerCategoryNameError(newLedgerCategory);
   if(categoryError){$('formSyncError').textContent=categoryError;return;}
   record.category=newLedgerCategory;
  }
  const error=readOriginalMoney(values,record);
  if(error){$('formSyncError').textContent=error;return;}
 }
 if(type==='trips'){await saveTrip(record,values,editing);return;}
 if((type==='classes'||type==='tabula') && record.end<=record.start){toast('结束时间应晚于开始时间');return;}
 const next=structuredClone(data);
 if(newLedgerCategory!==null)next.moneyCategories=[...(next.moneyCategories??[]),newLedgerCategory];
 let saveMessage='已保存';
 if(type==='tabula'){
  const source=next.tabula.find(x=>tabulaId(x)===id);
  const changes=Object.fromEntries(Object.entries(record).filter(([k,v])=>v!==source[k]));
  next.tabulaChanges={...next.tabulaChanges,[id]:changes};
 }else if(type==='profile'){
  if(!languageChoices.some(([lang])=>lang===record.language)||!validTheme(record.theme)||!validTimeZone(record.timeZone)||record.username.length>40||record.school.length>70||record.major.length>70||record.year.length>30){
   $('formSyncError').textContent='请检查个人资料长度、时区和主题色。';
   return;
  }
  next.profile=record;
 }else if(type==='balance'){
  next.balance=record;
 }else if(type==='goal'||type==='budget'){
  next[type]=record.value;
  next[type+'Edited']=true;
 }else{
  if(type==='work'){
   const previous=data.work.find(x=>x.id===id);
   record.moodleUid=previous?.moodleUid;
   if(previous?.steps)record.steps=previous.steps;
   if(record.progress===100){
    record.submissionStatus=workIsSubmitted(previous)?'submitted':'ready';
    if(previous){
     record.previousProgress=writingProgress(previous);
     record.wasReadyBeforeSubmitting=previous.wasReadyBeforeSubmitting;
    }
   }else record.submissionStatus='writing';
   if(!record.course)record.courseName=previous?.courseName;
  }
  if(type==='notes'){
   const name=normalizedCourseName(record.name);
   const code=normalizedCourseCode(record.code);
   const duplicate=data.notes.find(x=>x.id!==id&&courseTermKey(x.term)===courseTermKey(record.term) && ((code&&normalizedCourseCode(x.code)===code)||
    ((!code||!x.code)&&normalizedCourseName(x.name)===name)));
   if(duplicate){
    $('formSyncError').textContent=duplicate.archived?'这个资料夹已移除，可以回到课程列表恢复。':'这门课已有资料夹。';
    return;
   }
   if(id)Object.assign(record,{...data.notes.find(x=>x.id===id),...record});
  }
  if(type==='exams' && id)record.examUid=data.exams.find(x=>x.id===id)?.examUid;
  if(type==='money' && id){
   const previous=data.money.find(x=>x.id===id);
   record.bankKey=previous?.bankKey;
   record.openBankKey=previous?.openBankKey;
   if(previous&&record.category!==previous.category)forgetLedgerUndoItem(next,id);
   if(record.kind==='支出'&&previous?.tripId)record.tripId=previous.tripId;
  }
  const item={...record,id:id||crypto.randomUUID(),kept:true};
  if(type==='classes' && editing.record?.day!==undefined && record.repeat==='weekly' && record.date===editing.record.date){
   item.day=editing.record.day;
   delete item.date;
  }
  if(type==='todos'){
   const previous=editing.record;
   if(item.repeat!=='none'&&!item.due){$('formSyncError').textContent='请为重复待办填写截止日期。';return;}
   if(item.repeat==='monthly'){
    item.repeatDay=previous?.repeat==='monthly'&&previous.due===item.due
     ?previous.repeatDay||Number(item.due.slice(-2)):Number(item.due.slice(-2));
   }
   if(previous?.templateKey)item.templateKey=previous.templateKey;
   if(previous?.todayPlan&&!item.followUp)item.todayPlan=previous.todayPlan;
   if(!item.followUp)delete item.followUp;
   if(previous?.shopping)item.shopping=true;
   if(previous?.shoppingFoodId)item.shoppingFoodId=previous.shoppingFoodId;
   if(previous?.nextCreated)item.nextCreated=true;
   const occurrence=saveTodoOccurrence(next.todos,item,previous);
   next.todos=occurrence.todos;
   if(occurrence.next)saveMessage='已保存，下次 '+occurrence.next.due;
  }else if(id)next[type]=next[type].map(x=>x.id===id?item:x);
  else next[type].push(item);
 }
 if(await persist(next,saveMessage)){
  $('dialog').close();
  if(type==='notes'&&!id){
   selectedCourse=next.notes.at(-1).id;
   noteSearch='';
   noteFiles=null;
   notesError='';
   render();
   refreshNotes();
  }
 }
});
document.addEventListener('submit',async event=>{
 if(event.target.id!=='bankConnectForm'&&event.target.id!=='bankSelectForm')return;
 event.preventDefault();
 const values=new FormData(event.target);
 const submit=event.target.querySelector('button.primary');
 submit.disabled=true;
 if(event.target.id==='bankConnectForm')await bankCommand('connect',{name:String(values.get('name')??'').trim()});
 else await bankCommand('select',{index:Number(values.get('index'))});
 submit.disabled=false;
});
document.addEventListener('change',event=>{
 if(event.target.name!=='language'||event.target.form?.id!=='onboardingForm')return;
 onboardingUsername=event.target.form.elements.username.value;
 onboardingLanguage=event.target.value==='en-GB'?'en-GB':'zh-CN';
 render();
 $('onboardingForm').elements.language.focus();
});
document.addEventListener('submit',async event=>{
 if(event.target.id!=='onboardingForm')return;
 event.preventDefault();
 if(!ready||revision!==0||saving)return;
 const values=new FormData(event.target);
 const error=$('onboardingError');
 const first=onboardingStep===1;
 const selected=first?onboardingFields.slice(0,1):onboardingFields.slice(1);
 const entries=selected.map(([key,,options])=>[key,String(values.get(key)??'').trim(),options.maxlength]);
 if(entries.some(([,value,max])=>!value||value.length>max)){
  error.textContent=t('请填写所有资料，并检查输入长度。');
  return;
 }
 if(first){
  onboardingUsername=entries[0][1];
  onboardingStep=2;
  renderOnboarding();
  $('onboardingForm').querySelector('input')?.focus({preventScroll:true});
  return;
 }
 const profile={username:onboardingUsername,theme:defaultTheme,language:onboardingLanguage,...Object.fromEntries(entries.map(([key,value])=>[key,value]))};
 const submit=event.target.querySelector('button[type=submit]');
 submit.disabled=true;
 if(!await persist({...data,profile},'个人空间已建立')){
  submit.disabled=false;
  error.textContent=t('暂时无法保存，请重试。');
 }
});
window.addEventListener('resize',()=>{if(ready&&revision)syncNavigation();});
window.addEventListener('hashchange',()=>{
 const next=Object.hasOwn(labels,params())?params():'home';
 if(next===page)return;
 const order=Object.keys(labels);
 const direction=Math.sign(order.indexOf(next)-order.indexOf(page));
 page=next;
 if(!ready||revision===0)return;
 window.scrollTo({top:0,behavior:'instant'});
 render();
 animatePage(direction);
 const heading=$('content').querySelector('h1');
 if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
 if(openShoppingOnNavigation){
  openShoppingOnNavigation=false;
  if(page==='todos')focusShoppingList();
 }
 refreshNotes();
 if(page==='money')loadBankPanel({auto:true});
 refreshTimetable({automatic:true});
});
setInterval(()=>{if(document.visibilityState==='visible'&&!$('dialog').open)refreshNotes();},15000);
setInterval(()=>{if(document.visibilityState==='visible')refreshCourseClock();},15000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshCourseClock();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')loadBankPanel({auto:true});});
setInterval(()=>{if(document.visibilityState==='visible'&&page==='money')loadBankPanel({auto:true});},60000);
readJournal();
