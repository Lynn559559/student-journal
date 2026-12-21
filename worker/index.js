const assets = /* SITE_ASSETS */ null;
const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const signIn = '/signin-with-chatgpt';
function signInPage(){
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>留学生活手册</title><link rel="stylesheet" href="/style.css?v=accounts"><meta name="apple-mobile-web-app-title" content="留学手册"><link rel="icon" type="image/png" href="/icon-192.png?v=study-journal"><link rel="apple-touch-icon" href="/icon-192.png?v=study-journal"><link rel="manifest" href="/manifest.webmanifest?v=study-journal"><body class="signin-page"><main><section class="panel signin-panel"><h1>留学生活手册</h1><p>用你自己的邮箱登录或创建 ChatGPT 账号，打开你的个人空间。</p><a class="primary" href="'+signIn+'" target="_top">登录或注册</a></section></main></body></html>';
}
const json=(value,status=200)=>Response.json(value,{status,headers});
function schoolCalendarUrl(raw){
 if(typeof raw!=='string'||raw.length>2048)return null;
 let url;
 try{url=new URL(raw.trim().replace(/^webcal:/i,'https:'));}catch{return null;}
 if(url.protocol!=='https:'||url.port||url.username||url.password||url.hash)return null;
 const path=url.pathname;
 const allowed=(
  (url.hostname==='tabula.warwick.ac.uk'&&/^\/api\/v1\/timetable\/calendar\/[0-9a-f-]{36}\.ics$/i.test(path))||
  (url.hostname==='calendar.google.com'&&/^\/calendar\/ical\/[^/]+\/(?:private-[a-z0-9]+|public)\/basic\.ics$/i.test(path))||
  (['outlook.office365.com','outlook.live.com'].includes(url.hostname)&&/^\/owa\/calendar\/[^\s]+\/calendar\.ics$/i.test(path))
 );
 return allowed?url:null;
}
async function readSubscriptionResponse(url){
 let error='calendar_unavailable';
 for(let attempt=0;attempt<2;attempt++){
  const signal=AbortSignal.timeout(attempt===0?8000:12000);
  let target=url;
  try{
   for(let redirects=0;redirects<=2;redirects++){
    const response=await fetch(target,{redirect:'manual',signal,headers:{Accept:'text/calendar, text/plain'}});
    if(response.ok&&response.body)return {response};
    await response.body?.cancel();
    if([301,302,303,307,308].includes(response.status)){
     const location=response.headers.get('Location');
     const next=location?schoolCalendarUrl(new URL(location,target).href):null;
     if(!next||next.origin!==url.origin||redirects===2)return {error:'calendar_redirect'};
     target=next;
     continue;
    }
    if([401,403].includes(response.status))return {error:'calendar_access_denied'};
    if([404,410].includes(response.status))return {error:'calendar_missing'};
    if(response.status===429)return {error:'calendar_rate_limited'};
    error='calendar_unavailable';
    if(response.status<500&&response.status!==408)return {error};
    break;
   }
  }catch{error=signal.aborted?'calendar_timeout':'calendar_connection_failed';}
 }
 return {error};
}
async function subscriptionCalendar(request,env,id,scope){
 if(!id)return json({error:'login_required'},401);
 if(request.headers.get('X-Journal-Scope')!==scope)return json({error:'account_changed'},403);
 if(request.method!=='POST')return json({error:'method_not_allowed'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'invalid_origin'},403);
 const input=await request.json().catch(()=>null);
 if(!input)return json({error:'invalid_request'},400);
 let raw=input.url;
 if(raw===undefined){
  const record=await env.DB.prepare('SELECT payload FROM journal WHERE user_id = ?').bind(id).first();
  raw=record&&JSON.parse(record.payload).calendarSubscriptionUrl;
  if(!raw)return json({error:'subscription_missing'},404);
 }
 const url=schoolCalendarUrl(raw);
 if(!url)return json({error:'unsupported_calendar_url'},400);
 const limit=2*1024*1024;
 const {response,error}=await readSubscriptionResponse(url);
 if(!response)return json({error},502);
 if(Number(response.headers.get('Content-Length'))>limit){
  await response.body.cancel();
  return json({error:'calendar_too_large'},413);
 }
 const reader=response.body.getReader();
 const decoder=new TextDecoder();
 let text='',length=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   length+=value.byteLength;
   if(length>limit){
    await reader.cancel();
    return json({error:'calendar_too_large'},413);
   }
   text+=decoder.decode(value,{stream:true});
  }
  text+=decoder.decode();
 }finally{reader.releaseLock();}
 if(!/^BEGIN:VCALENDAR\r?$/m.test(text)||!/^END:VCALENDAR\r?$/m.test(text))return json({error:'not_a_calendar'},422);
 return json({calendar:text,host:url.hostname});
}
function registrationEmail(db,id,email){
 const address=email?.trim();
 if(!address||address.length>320||!address.includes('@'))return null;
 return db.prepare(`INSERT INTO registration_emails (user_id, email)
  SELECT user_id, ? FROM journal WHERE user_id = ?
  ON CONFLICT(user_id) DO UPDATE SET email=excluded.email WHERE email<>excluded.email`).bind(address,id);
}
async function registrations(request,env,id,email){
 if(!id)return json({error:'login_required'},401);
 if(!await canReadFeedback(id,email))return json({error:'forbidden'},403);
 if(request.method!=='GET')return json({error:'method_not_allowed'},405);
 const page=Number(new URL(request.url).searchParams.get('page')??0);
 if(!Number.isSafeInteger(page)||page<0||page>1000000)return json({error:'invalid_page'},400);
 const [counts,list]=await env.DB.batch([
  env.DB.prepare('SELECT (SELECT COUNT(*) FROM journal) AS total, (SELECT COUNT(*) FROM registration_emails) AS known'),
  env.DB.prepare('SELECT email FROM registration_emails ORDER BY email COLLATE NOCASE, user_id LIMIT 50 OFFSET ?').bind(page*50)
 ]);
 return json({...counts.results[0],accounts:list.results.map(row=>row.email)});
}
async function accountStorageKey(id){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
function accountDeletionState(db,key){
 return db.prepare('SELECT completed FROM account_deletions WHERE account_key = ?').bind(key).first();
}
async function removeAccountData(request,env,id,scope){
 if(!id)return json({error:'login_required'},401);
 if(request.method!=='POST')return json({error:'method_not_allowed'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin||
    request.headers.get('X-Journal-Scope')!==scope||!request.headers.get('Content-Type')?.startsWith('application/json')){
  return json({error:'forbidden'},403);
 }
 const input=await request.json().catch(()=>null);
 if(input?.confirmation!=='确认删除')return json({error:'confirmation_required'},400);
 if(!env.DB||!env.BUCKET)return json({error:'storage_unavailable'},503);
 const key=await accountStorageKey(id);
 const previous=await accountDeletionState(env.DB,key);
 if(previous?.completed)return json({ok:true});
 await env.DB.prepare('INSERT INTO account_deletions (account_key) VALUES (?) ON CONFLICT DO NOTHING').bind(key).run();
 try{
  for(const prefix of ['notes/'+key+'/','trips/'+key+'/']){
   let cursor;
   do{
    const page=await env.BUCKET.list({prefix,cursor,limit:1000});
    if(page.objects.length)await env.BUCKET.delete(page.objects.map(object=>object.key));
    cursor=page.truncated?page.cursor:undefined;
   }while(cursor);
  }
  await env.DB.batch([
   env.DB.prepare('DELETE FROM note_file_locations WHERE user_id = ?').bind(id),
   env.DB.prepare('DELETE FROM bank_connections WHERE user_id = ?').bind(id),
   env.DB.prepare('DELETE FROM registration_emails WHERE user_id = ?').bind(id),
   env.DB.prepare('DELETE FROM journal WHERE user_id = ?').bind(id),
   env.DB.prepare('UPDATE account_deletions SET completed = 1 WHERE account_key = ?').bind(key)
  ]);
 }catch{return json({error:'cleanup_pending'},503);}
 return json({ok:true});
}
async function journal(request,env,id,scope,email,accountKey){
 if(!id)return json({error:'login_required'},401);
 if(request.headers.get('X-Journal-Scope')!==scope)return json({error:'account_changed'},403);
 if(!env.DB)return json({error:'storage_unavailable'},503);
 if(request.method==='GET'){
  const record=await env.DB.prepare('SELECT revision, payload FROM journal WHERE user_id = ?').bind(id).first();
  if(!record)return json({revision:0,data:null});
  await registrationEmail(env.DB,id,email)?.run();
  const {calendarSubscriptionUrl,...data}=JSON.parse(record.payload);
  return json({revision:record.revision,data});
 }
 if(request.method!=='PUT')return json({error:'method_not_allowed'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin || !request.headers.get('Content-Type')?.startsWith('application/json')){
  return json({error:'invalid_origin'},403);
 }
 const text=await request.text();
 if(new TextEncoder().encode(text).byteLength>750000)return json({error:'too_large'},413);
 let input;
 try{input=JSON.parse(text);}catch{return json({error:'invalid_json'},400);}
 const {revision,data}=input??{};
 const collections=['classes','work','career','money','food'];
 if(data?.notes!==undefined && !Array.isArray(data.notes))return json({error:'invalid_journal'},400);
 if(!Number.isSafeInteger(revision)||revision<0||!data||!collections.every(key=>Array.isArray(data[key])))return json({error:'invalid_journal'},400);
 delete data.calendarSubscriptionUrl;
 const subscription=input.subscriptionUrl;
 if(subscription!==undefined&&subscription!==null){
  const url=schoolCalendarUrl(subscription);
  if(!url)return json({error:'unsupported_calendar_url'},400);
  data.calendarSubscriptionUrl=url.href;
 }else if(subscription===undefined&&revision){
  const existing=await env.DB.prepare('SELECT payload FROM journal WHERE user_id = ? AND revision = ?').bind(id,revision).first();
  if(!existing)return json({error:'version_conflict'},409);
  const {calendarSubscriptionUrl}=JSON.parse(existing.payload);
  if(calendarSubscriptionUrl)data.calendarSubscriptionUrl=calendarSubscriptionUrl;
 }
 const payload=JSON.stringify(data);
 const statement=revision===0
  ?env.DB.prepare('INSERT INTO journal (user_id, revision, payload) SELECT ?, 1, ? WHERE NOT EXISTS (SELECT 1 FROM account_deletions WHERE account_key = ?) ON CONFLICT(user_id) DO NOTHING').bind(id,payload,accountKey)
  :env.DB.prepare('UPDATE journal SET revision = revision + 1, payload = ? WHERE user_id = ? AND revision = ?').bind(payload,id,revision);
 const registration=registrationEmail(env.DB,id,email);
 const result=registration?(await env.DB.batch([statement,registration]))[0]:await statement.run();
 return result.meta.changes?json({revision:revision+1}):json({error:'version_conflict'},409);
}
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const feedbackOwner='79ebee3c-bc87-4ae2-9210-65121b871128';
// Use the verified identity supplied by Sites for this deployment.
const feedbackOwnerEmailHash='1e1a430f373feef170587f948447c03d292d9fc83f83a42169d9f3c443a88963';
async function canReadFeedback(id,email){
 if(!id)return false;
 if(id===feedbackOwner)return true;
 if(!email)return false;
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email.trim().toLowerCase()));
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')===feedbackOwnerEmailHash;
}
const feedbackFileLimit=2*1024*1024;
async function feedback(request,env,id,scope,email,path){
 if(!id)return json({error:'login_required'},401);
 const root=path==='/api/feedback';
 if(request.method==='GET'){
  if(!await canReadFeedback(id,email))return json({error:'forbidden'},403);
  if(root){
   const now=Date.now();
   const [inbox,weekly]=await Promise.all([
    env.DB.prepare('SELECT * FROM feedback ORDER BY created_at DESC LIMIT 100').all(),
    env.DB.prepare('SELECT stage, import_type, COUNT(*) AS count FROM feedback WHERE created_at >= ? GROUP BY stage, import_type ORDER BY count DESC').bind(now-7*86400000).all()
   ]);
   return json({entries:inbox.results,weekly:weekly.results});
  }
  const entryId=path.split('/').at(-1);
  if(!uuidPattern.test(entryId))return json({error:'not_found'},404);
  const row=await env.DB.prepare('SELECT attachment FROM feedback WHERE id = ?').bind(entryId).first();
  const file=row?.attachment&&await env.BUCKET.get('feedback/'+entryId);
  if(!file)return json({error:'not_found'},404);
  return new Response(file.body,{headers:{...headers,'Content-Type':'application/octet-stream',
   'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(row.attachment).replaceAll("'","%27"),
   'Cross-Origin-Resource-Policy':'same-origin'}});
 }
 if(!root||request.method!=='POST')return json({error:'method_not_allowed'},405);
 if(request.headers.get('X-Journal-Scope')!==scope||request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'forbidden'},403);
 const limit=feedbackFileLimit+32768;
 if(Number(request.headers.get('Content-Length'))>limit)return json({error:'too_large'},413);
 if(!request.body)return json({error:'invalid_feedback'},400);
 let bytes=0;
 const bounded=request.body.pipeThrough(new TransformStream({
  transform(chunk,controller){
   bytes+=chunk.byteLength;
   if(bytes>limit)throw Error('too_large');
   controller.enqueue(chunk);
  }
 }));
 const form=await new Response(bounded,{headers:{'Content-Type':request.headers.get('Content-Type')??''}}).formData().catch(()=>null);
 if(bytes>limit)return json({error:'too_large'},413);
 if(!form)return json({error:'invalid_feedback'},400);
 const read=field=>typeof form.get(field)==='string'?form.get(field).trim():'';
 const stage=read('stage'),type=read('importType'),error=read('errorText'),message=read('message');
 if(!['注册与设置','导入','导入后查看','日常使用','其他建议'].includes(stage)||
    !['','课表文件','课表订阅','作业','考试','账单','课程文件','其他'].includes(type)||
    error.length>1000||!message||message.length>3000)return json({error:'invalid_feedback'},400);
 const file=form.get('attachment');
 const attached=file instanceof File&&file.size>0;
 if(attached&&file.size>feedbackFileLimit)return json({error:'too_large'},413);
 const name=attached?(safeFilename(file.name).toWellFormed()||'attachment'):'';
 const entryId=crypto.randomUUID();
 const key='feedback/'+entryId;
 if(attached)await env.BUCKET.put(key,file.stream());
 try{
  await env.DB.prepare('INSERT INTO feedback (id, stage, import_type, error_text, message, attachment, created_at) VALUES (?,?,?,?,?,?,?)')
   .bind(entryId,stage,type,error,message,name,Date.now()).run();
 }catch(error){
  if(attached){
   const existing=await env.DB.prepare('SELECT id FROM feedback WHERE id = ?').bind(entryId).first().catch(()=>true);
   if(!existing)await env.BUCKET.delete(key).catch(()=>{});
  }
  throw error;
 }
 return json({ok:true},201);
}
const tripPhotoLimit=8*1024*1024;
function tripImageType(bytes){
 const starts=(signature,offset=0)=>signature.every((value,index)=>bytes[offset+index]===value);
 if(starts([0xff,0xd8,0xff]))return 'image/jpeg';
 if(starts([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))return 'image/png';
 if(starts([82,73,70,70])&&starts([87,69,66,80],8))return 'image/webp';
 return null;
}
async function tripPhoto(request,env,id,scope,photoId){
 if(!id)return json({error:'login_required'},401);
 if(!uuidPattern.test(photoId))return json({error:'not_found'},404);
 if(!env.BUCKET||!env.DB)return json({error:'storage_unavailable'},503);
 const {method}=request;
 if(!['GET','POST','DELETE'].includes(method))return json({error:'method_not_allowed'},405);
 if(method!=='GET'){
  if(request.headers.get('X-Journal-Scope')!==scope)return json({error:'account_changed'},403);
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'invalid_origin'},403);
 }
 const account=await accountStorageKey(id);
 const key='trips/'+account+'/'+photoId;
 if(method!=='POST'){
  const row=await env.DB.prepare('SELECT payload FROM journal WHERE user_id = ?').bind(id).first();
  const trips=row&&JSON.parse(row.payload).trips;
  const referenced=Array.isArray(trips)&&trips.some(trip=>trip?.photo===photoId);
  if(method==='DELETE'){
   if(referenced)return json({error:'photo_in_use'},409);
   await env.BUCKET.delete(key);
   return json({ok:true});
  }
  const object=referenced?await env.BUCKET.get(key):null;
  if(!object)return json({error:'not_found'},404);
  return new Response(object.body,{headers:{...headers,'Content-Type':object.httpMetadata.contentType,'Cross-Origin-Resource-Policy':'same-origin'}});
 }
 if(!request.body)return json({error:'invalid_photo'},400);
 if(Number(request.headers.get('Content-Length'))>tripPhotoLimit)return json({error:'photo_too_large'},413);
 const reader=request.body.getReader();
 const chunks=[];
 let length=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   length+=value.byteLength;
   if(length>tripPhotoLimit){
    await reader.cancel();
    return json({error:'photo_too_large'},413);
   }
   chunks.push(value);
  }
 }finally{reader.releaseLock();}
 const bytes=new Uint8Array(length);
 let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 const contentType=tripImageType(bytes);
 if(!contentType)return json({error:'unsupported_photo'},415);
 const uploaded=await env.BUCKET.put(key,bytes,{httpMetadata:{contentType},onlyIf:{etagDoesNotMatch:'*'}});
 if(uploaded&&await accountDeletionState(env.DB,account)){
  await env.BUCKET.delete(key);
  return json({error:'account_data_removed'},410);
 }
 return uploaded?json({ok:true},201):json({error:'photo_exists'},409);
}
const fileLimit=15*1024*1024;
const safeFilename=name=>name.replace(/[\u0000-\u001f\u007f/\\]/g,'_').slice(-180);
const previewTypes={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',txt:'text/plain; charset=utf-8'};
function activeCourseCategory(course,categoryId){
 const categories=new Map((course.categoryTree??[]).map(category=>[category.id,category]));
 const visited=new Set();
 for(let current=categoryId;current;){
  const category=categories.get(current);
  if(!category||category.archived||visited.has(current))return null;
  visited.add(current);
  current=category.parentId;
 }
 return categories.get(categoryId)??null;
}
async function courseFiles(request,env,id,scope,courseId,fileId){
 const preview=Boolean(fileId && request.method==='GET' && new URL(request.url).searchParams.get('view')==='1');
 if(!id)return json({error:'login_required'},401);
 if(!preview && request.headers.get('X-Journal-Scope')!==scope)return json({error:'account_changed'},403);
 if(!env.BUCKET||!env.DB)return json({error:'storage_unavailable'},503);
 if(!uuidPattern.test(courseId??'') || (fileId!==undefined&&!uuidPattern.test(fileId)))return json({error:'not_found'},404);
 const record=await env.DB.prepare('SELECT payload FROM journal WHERE user_id = ?').bind(id).first();
 const course=record&&JSON.parse(record.payload).notes?.find(course=>course.id===courseId&&!course.archived);
 if(!course)return json({error:'not_found'},404);
 const account=await accountStorageKey(id);
 const prefix='notes/'+account+'/'+courseId+'/';
 const {method}=request;
 if(method==='GET' && !fileId){
  const {results}=await env.DB.prepare('SELECT file_id, category_id FROM note_file_locations WHERE user_id = ? AND course_id = ?').bind(id,courseId).all();
  const locations=new Map(results.map(row=>[row.file_id,row.category_id]));
  const files=[];
  let cursor;
  do{
   const batch=await env.BUCKET.list({prefix,cursor,include:['customMetadata']});
   for(const object of batch.objects){
    const file=object.key.slice(prefix.length);
    const categoryId=locations.get(file)??object.customMetadata?.categoryId;
    files.push({...object.customMetadata,categoryId,id:file,size:object.size,uploaded:object.uploaded.toISOString()});
   }
   cursor=batch.truncated?batch.cursor:undefined;
  }while(cursor);
  return json({files});
 }
 if(method==='GET'){
  const object=await env.BUCKET.get(prefix+fileId);
  if(!object)return json({error:'not_found'},404);
  const name=object.customMetadata?.name??'download';
  const extension=name.split('.').at(-1).toLowerCase();
  const type=preview && Object.hasOwn(previewTypes,extension)?previewTypes[extension]:null;
  if(preview&&!type){
   await object.body.cancel();
   return json({error:'preview_unsupported'},415);
  }
  return new Response(object.body,{headers:{...headers,'Content-Type':type||'application/octet-stream',
   'Content-Disposition':(type?'inline':'attachment')+"; filename*=UTF-8''"+encodeURIComponent(name).replaceAll("'","%27"),
   'Cross-Origin-Resource-Policy':'same-origin'}});
 }
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'invalid_origin'},403);
 if(method==='DELETE' && fileId){
  await env.BUCKET.delete(prefix+fileId);
  await env.DB.prepare('DELETE FROM note_file_locations WHERE user_id = ? AND course_id = ? AND file_id = ?').bind(id,courseId,fileId).run();
  return json({ok:true});
 }
 if(method==='PATCH'&&fileId){
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'invalid_request'},400);
  const input=await request.json().catch(()=>null);
  const categoryId=input?.categoryId;
  if(typeof categoryId!=='string'||!activeCourseCategory(course,categoryId))return json({error:'invalid_category'},400);
  if(!await env.BUCKET.head(prefix+fileId))return json({error:'not_found'},404);
  await env.DB.prepare('INSERT INTO note_file_locations (user_id, course_id, file_id, category_id) SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM journal WHERE user_id = ?) ON CONFLICT(user_id, course_id, file_id) DO UPDATE SET category_id = excluded.category_id').bind(id,courseId,fileId,categoryId,id).run();
  return json({ok:true,categoryId});
 }
 if(method!=='POST'||fileId)return json({error:'method_not_allowed'},405);
 if(Number(request.headers.get('Content-Length'))>fileLimit+8192)return json({error:'too_large'},413);
 if(!request.headers.get('Content-Type')?.startsWith('multipart/form-data;'))return json({error:'invalid_file'},400);
 const form=await request.formData();
 const file=form.get('file');
 const group=String(form.get('group')??'').trim();
 const unit=String(form.get('unit')??'').trim();
 const subgroup=String(form.get('subgroup')??'').trim();
 const categoryId=String(form.get('categoryId')??'').trim();
 if(categoryId&&!activeCourseCategory(course,categoryId))return json({error:'invalid_category'},400);
 if(!categoryId&&group==='Notes'&&!['Lecture','Chapter'].includes(subgroup))return json({error:'invalid_subgroup'},400);
 if(!(file instanceof File)||!file.size||!group||group.length>48||unit.length>60)return json({error:'invalid_file'},400);
 if(file.size>fileLimit)return json({error:'too_large'},413);
 const name=safeFilename(file.name);
 if(!/\.(pdf|docx|pptx|txt|png|jpe?g)$/i.test(name))return json({error:'unsupported_file'},415);
 const uploadId=String(form.get('uploadId')??'');
 if(!uuidPattern.test(uploadId))return json({error:'invalid_file'},400);
 const uploaded=await env.BUCKET.put(prefix+uploadId,file.stream(),{customMetadata:{name,group,unit,categoryId,subgroup:group==='Notes'?subgroup:''},onlyIf:{etagDoesNotMatch:'*'}});
 if(uploaded&&await accountDeletionState(env.DB,account)){
  await env.BUCKET.delete(prefix+uploadId);
  return json({error:'account_data_removed'},410);
 }
 return json({id:uploadId},201);
}
const bankCallback='/bank/callback';
const bankDay=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'});
const dateAtBank=value=>bankDay.format(value).split('/').reverse().join('-');
function bankConfiguration(env,email){
 const mode=env.TRUELAYER_MODE;
 const pilot=env.TRUELAYER_PILOT_EMAIL?.trim().toLowerCase();
 if(!env.TRUELAYER_CLIENT_ID||!env.TRUELAYER_CLIENT_SECRET||!['live','sandbox'].includes(mode)||
    (pilot&&email?.toLowerCase()!==pilot))return null;
 const suffix=mode==='sandbox'?'-sandbox':'';
 return {mode,auth:'https://auth.truelayer'+suffix+'.com',api:'https://api.truelayer'+suffix+'.com',
  clientId:env.TRUELAYER_CLIENT_ID,clientSecret:env.TRUELAYER_CLIENT_SECRET,provider:env.TRUELAYER_PROVIDER_ID};
}
class BankError extends Error{
 constructor(code,status=502){super(code);this.status=status;}
}
async function providerResponse(response){
 if(!response.ok){
  if(response.status===429)throw new BankError('rate_limited',429);
  const problem=await response.json().catch(()=>null);
  if([403,404].includes(response.status)||problem?.type?.endsWith('#invalid-state'))throw new BankError('authorization_required',409);
  throw new BankError('provider_unavailable');
 }
 return response.json();
}
const bankTokenCache=new Map();
async function bankToken(config){
 const key=config.mode+':'+config.clientId;
 const cached=bankTokenCache.get(key);
 if(cached?.until>Date.now())return cached.token;
 const result=await providerResponse(await fetch(config.auth+'/connect/token',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
  body:new URLSearchParams({grant_type:'client_credentials',scope:'data',client_id:config.clientId,client_secret:config.clientSecret})
 }));
 if(!result.access_token)throw new BankError('provider_unavailable');
 bankTokenCache.set(key,{token:result.access_token,until:Date.now()+Math.max(0,Math.min(Number(result.expires_in)||300,300)-30)*1000});
 return result.access_token;
}
async function bankProvider(config,token,path,connection,body){
 const apiHeaders={Authorization:'Bearer '+token,Accept:'application/json'};
 if(connection)apiHeaders['Connection-Id']=connection;
 if(body)apiHeaders['Content-Type']='application/json';
 return providerResponse(await fetch(config.api+path,{
  method:body?'POST':'GET',headers:apiHeaders,body:body?JSON.stringify(body):undefined,
  redirect:'error',signal:AbortSignal.timeout(10000)
 }));
}
function bankPublicState(state,enabled,mode){
 return {
  enabled,mode,connected:Boolean(state.connection),authorized:Boolean(state.account),
  accounts:(state.accounts??[]).map((x,i)=>({index:i,label:x.label})),
  accountIndex:(state.accounts??[]).findIndex(x=>x.id===state.account),
  syncing:Boolean(state.job),lastSync:state.lastSync??null,pending:state.pending??[],
  reconnect:Boolean(state.reconnect),lastAttempt:state.lastAttempt??null,sandboxSample:state.sandboxSample??[]
 };
}
function safeAuthorisationUri(value,mode){
 const uri=new URL(value);
 const allowed=mode==='sandbox'?['app.truelayer-sandbox.com','auth.truelayer-sandbox.com']:['app.truelayer.com','auth.truelayer.com'];
 if(uri.protocol!=='https:'||uri.port||uri.username||uri.password||!allowed.includes(uri.hostname))throw new BankError('provider_unavailable');
 return uri.href;
}
function normalizedBankTransaction(tx,account){
 const instant=new Date(tx.timestamp);
 const cents=tx.amount_in_minor;
 if(tx.currency!=='GBP'||typeof tx.id!=='string'||!tx.id||tx.id.length>256||!Number.isFinite(+instant)||!Number.isSafeInteger(cents)||!cents)return null;
 return {openBankKey:account+':'+tx.id,name:String(tx.description??'').trim().slice(0,300)||'银行交易',
  amount:Math.abs(cents)/100,kind:cents<0?'支出':'收入',category:'其他',due:dateAtBank(instant),kept:true};
}
const bankFingerprint=x=>JSON.stringify([x.due,x.name.trim().replace(/\s+/g,' ').toUpperCase(),Math.round(x.amount*100)*(x.kind==='支出'?-1:1)]);
async function mergeBankTransactions(db,id,transactions){
 for(let attempt=0;attempt<4;attempt++){
  const record=await db.prepare('SELECT revision, payload FROM journal WHERE user_id = ?').bind(id).first();
  if(!record)throw new BankError('journal_required',409);
  const journal=JSON.parse(record.payload);
  const seen=new Set(journal.bankSyncedKeys??[]);
  const money=journal.money;
  const csv=new Map();
  const csvCounts=new Map();
  let added=0,changed=false;
  for(const item of money){
   if(item.openBankKey)seen.add(item.openBankKey);
   if(item.bankKey){
    const match=bankFingerprint(item);
    if(!item.openBankKey){
     if(!csv.has(match))csv.set(match,[]);
     csv.get(match).push(item);
    }
    csvCounts.set(item.bankKey,true);
   }
  }
  for(const tx of transactions){
   if(seen.has(tx.openBankKey))continue;
   seen.add(tx.openBankKey);
   changed=true;
   const existing=csv.get(bankFingerprint(tx))?.shift();
   if(existing){existing.openBankKey=tx.openBankKey;continue;}
   const raw=JSON.stringify([tx.due,tx.name,Math.round(tx.amount*100)*(tx.kind==='支出'?-1:1)]);
   let ordinal=1,bankKey=JSON.stringify([raw,ordinal]);
   while(csvCounts.has(bankKey))bankKey=JSON.stringify([raw,++ordinal]);
   csvCounts.set(bankKey,true);
   money.push({...tx,bankKey,id:crypto.randomUUID()});
   added++;
  }
  if(!changed)return 0;
  journal.bankSyncedKeys=[...seen];
  const payload=JSON.stringify(journal);
  if(new TextEncoder().encode(payload).byteLength>740000)throw new BankError('ledger_full',413);
  const result=await db.prepare('UPDATE journal SET payload = ?, revision = revision + 1 WHERE user_id = ? AND revision = ?').bind(payload,id,record.revision).run();
  if(result.meta.changes)return added;
 }
 throw new BankError('journal_busy',409);
}
async function pendingBankRequest(config,token,state){
 const job=state.job;
 return bankProvider(config,token,'/v3/connected-accounts/'+encodeURIComponent(state.account)+'/transactions/requests',state.connection,
  {from:job.from,to:job.to,page_size:200,...(job.cursor?{cursor:job.cursor}:{})});
}
async function bankSync(env,id,state,config){
 if(!state.account)throw new BankError('select_account',409);
 if(state.job&&Date.now()-state.job.started>300000)delete state.job;
 if(!state.job&&Date.now()-(state.lastAttempt??0)<60000)throw new BankError('try_later',429);
 const token=await bankToken(config);
 if(!state.job){
  const now=Date.now();
  state.lastAttempt=now;
  const from=Math.max(now-90*86400000,state.lastSync?state.lastSync-7*86400000:now-30*86400000);
  state.job={from:dateAtBank(new Date(from)),to:dateAtBank(new Date(now)),started:now,added:0,pending:[],sample:[]};
 }
 const job=state.job;
 if(!job.request){
  const result=await pendingBankRequest(config,token,state);
  if(typeof result.id!=='string'||!uuidPattern.test(result.id))throw new BankError('provider_unavailable');
  job.request=result.id;
  return {};
 }
 const result=await bankProvider(config,token,'/v3/connected-accounts/'+encodeURIComponent(state.account)+'/transactions/requests/'+job.request,state.connection);
 if(result.status==='pending')return {};
 if(result.status!=='completed'||!Array.isArray(result.result?.items)){
  delete state.job;
  throw new BankError('provider_unavailable');
 }
 const booked=[];
 const pending=new Map(job.pending.map(tx=>[tx.openBankKey,tx]));
 for(const raw of result.result.items){
  const tx=normalizedBankTransaction(raw,state.account);
  if(!tx)continue;
  if(raw.status==='settled'){booked.push(tx);pending.delete(tx.openBankKey);}
  if(raw.status==='pending'&&pending.size<100)pending.set(tx.openBankKey,tx);
 }
 if(config.mode==='live')job.added+=await mergeBankTransactions(env.DB,id,booked);
 else{
  job.added+=booked.length;
  job.sample=[...job.sample,...booked].slice(0,10);
 }
 job.pending=[...pending.values()];
 const cursor=result.result.pagination?.next_cursor;
 if(typeof cursor==='string'&&cursor&&cursor!==job.cursor){
  job.cursor=cursor;
  delete job.request;
  return {};
 }
 state.pending=job.pending.map(({name,amount,kind,due})=>({name,amount,kind,due}));
 state.sandboxSample=config.mode==='sandbox'?job.sample.map(({name,amount,kind,due})=>({name,amount,kind,due})):[];
 state.lastSync=Date.now();
 state.reconnect=false;
 delete state.job;
 return {added:job.added};
}
async function bankAction(request,env,id,scope,email,action){
 if(!id)return json({error:'login_required'},401);
 if(request.headers.get('X-Journal-Scope')!==scope)return json({error:'account_changed'},403);
 if(!env.DB)return json({error:'storage_unavailable'},503);
 const config=bankConfiguration(env,email);
 if(action==='status'&&request.method==='GET'){
  const row=await env.DB.prepare('SELECT state FROM bank_connections WHERE user_id = ?').bind(id).first();
  const state=row?JSON.parse(row.state):{};
  return json(bankPublicState(config&&state.mode===config.mode?state:{},Boolean(config),config?.mode));
 }
 if(request.method!=='POST')return json({error:'method_not_allowed'},405);
 if(!['connect','accounts','select','sync','disconnect'].includes(action))return json({error:'not_found'},404);
 if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'invalid_origin'},403);
 if(!config&&action!=='disconnect')return json({error:'not_configured'},503);
 const body=await request.json().catch(()=>null);
 if(!body)return json({error:'invalid_request'},400);
 await env.DB.prepare("INSERT INTO bank_connections (user_id) SELECT ? WHERE EXISTS (SELECT 1 FROM journal WHERE user_id = ?) ON CONFLICT(user_id) DO NOTHING").bind(id,id).run();
 const lock=crypto.randomUUID();
 const now=Date.now();
 const locked=await env.DB.prepare('UPDATE bank_connections SET lock_id = ?, lock_until = ? WHERE user_id = ? AND lock_until <= ?').bind(lock,now+60000,id,now).run();
 if(!locked.meta.changes)return json({error:'sync_busy'},409);
 let state={};
 try{
  const row=await env.DB.prepare('SELECT state FROM bank_connections WHERE user_id = ?').bind(id).first();
  state=JSON.parse(row.state);
  if(config&&state.mode!==config.mode)state={};
  let extra={};
  if(action==='disconnect')state={};
  else if(action==='connect'){
   const name=typeof body.name==='string'?body.name.trim():'';
   if(!name||name.length>100||!email)return json({error:'missing_identity'},400);
   if(Date.now()-(state.connectedAt??0)<60000)throw new BankError('try_later',429);
   const token=await bankToken(config);
   const selection=config.provider?{type:'preselected',provider_id:config.provider}:{type:'user_selected',filter:config.mode==='live'?{countries:['GB'],customer_segments:['retail']}:undefined};
   const result=await bankProvider(config,token,'/v3/data-connections',null,{
    scopes:['accounts','transactions'],provider_selection:selection,user:{name,email},
    user_consent:{type:'authorization_flow_captured'},data_access_type:'recurring',
    hosted_page:{type:'authorization_flow',return_uri:new URL(bankCallback,request.url).href,country_code:'GB'}
   });
   if(typeof result.id!=='string'||!uuidPattern.test(result.id)||!result.hosted_page?.uri)throw new BankError('provider_unavailable');
   extra={authorizationUrl:safeAuthorisationUri(result.hosted_page.uri,config.mode)};
   state={mode:config.mode,connection:result.id,connectedAt:Date.now()};
  }else if(!state.connection)throw new BankError('not_connected',409);
  else if(action==='accounts'){
   const token=await bankToken(config);
   const result=await bankProvider(config,token,'/v3/connected-accounts?type=account',state.connection);
   if(!Array.isArray(result.items))throw new BankError('provider_unavailable');
   state.accounts=result.items.filter(x=>x.currency==='GBP'&&x.type==='account'&&typeof x.id==='string'&&x.id.length<=256).map((x,i)=>{
    const last=x.account_identifiers?.find(a=>a.type==='sort_code_account_number')?.account_number?.slice(-4);
    return {id:x.id,label:'英镑账户 '+(i+1)+(last?' · 尾号 '+last:'')};
   });
   state.reconnect=false;
  }else if(action==='select'){
   const account=Number.isSafeInteger(body.index)?state.accounts?.[body.index]:null;
   if(!account)throw new BankError('select_account',400);
   if(state.account!==account.id){state.account=account.id;delete state.job;delete state.pending;delete state.sandboxSample;delete state.lastSync;delete state.lastAttempt;}
  }else extra=await bankSync(env,id,state,config);
  return json({...bankPublicState(state,Boolean(config),config?.mode),...extra});
 }catch(error){
  if(error.message==='authorization_required'&&state.account){state.reconnect=true;delete state.job;}
  if(error instanceof BankError)return json({error:error.message},error.status);
  return json({error:'provider_unavailable'},502);
 }finally{
  await env.DB.prepare('UPDATE bank_connections SET state = ?, lock_id = NULL, lock_until = 0 WHERE user_id = ? AND lock_id = ?').bind(JSON.stringify(state),id,lock).run();
 }
}
export default {
 async fetch(request,env){
  const {pathname}=new URL(request.url);
  const body=value=>request.method==='HEAD'?null:value;
  const id=request.headers.get('oai-authenticated-user-id');
  const email=request.headers.get('oai-authenticated-user-email');
  const scope=id?encodeURIComponent(id):null;
  if(pathname==='/api/account-data'){
   try{return await removeAccountData(request,env,id,scope);}
   catch{return json({error:'storage_unavailable'},503);}
  }
  let accountKey;
  if(id&&/^[/]api[/](?:journal$|timetable-subscription$|bank[/]|notes[/]|trip-photo[/])/.test(pathname)){
   try{
    accountKey=await accountStorageKey(id);
    const removal=await accountDeletionState(env.DB,accountKey);
    if(removal)return json({error:removal.completed?'account_data_removed':'cleanup_pending'},410);
   }catch{return json({error:'storage_unavailable'},503);}
  }
  if(pathname==='/api/registrations'){
   try{return await registrations(request,env,id,email);}
   catch{return json({error:'storage_unavailable'},503);}
  }
  if(pathname==='/api/feedback'||pathname.startsWith('/api/feedback/')){
   try{return await feedback(request,env,id,scope,email,pathname);}
   catch{return json({error:'storage_unavailable'},503);}
  }
  const tripMatch=/^\/api\/trip-photo\/([^/]+)$/.exec(pathname);
  if(tripMatch){
   try{return await tripPhoto(request,env,id,scope,tripMatch[1]);}
   catch{return json({error:'storage_unavailable'},503);}
  }
  const match=/^\/api\/notes\/([^/]+)(?:\/([^/]+))?$/.exec(pathname);
  if(match){
   try{return await courseFiles(request,env,id,scope,match[1],match[2]);}
   catch{return json({error:'storage_unavailable'},503);}
  }
  if(pathname===bankCallback&&request.method==='GET'){
   return new Response(null,{status:303,headers:{...headers,Location:'/?bank-return=1#money','Referrer-Policy':'no-referrer'}});
  }
  const bankMatch=/^\/api\/bank\/([a-z]+)$/.exec(pathname);
  if(bankMatch){
   try{return await bankAction(request,env,id,scope,email,bankMatch[1]);}
   catch{return json({error:'storage_unavailable'},503);}
  }
  if(pathname==='/api/timetable-subscription'){
   try{return await subscriptionCalendar(request,env,id,scope);}
   catch{return json({error:'calendar_unavailable'},502);}
  }
  if(pathname==='/api/journal'){
   try{return await journal(request,env,id,scope,email,accountKey);}
   catch{return json({error:'storage_unavailable'},503);}
  }
  if(request.method!=='GET' && request.method!=='HEAD')return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  if(pathname==='/session'){
   return new Response(body(JSON.stringify({scope})),{headers:{...headers,'Content-Type':'application/json'}});
  }
  if(pathname==='/' || pathname==='/index.html'){
   const owner=Boolean(email && env.LEGACY_OWNER_EMAIL && email.toLowerCase()===env.LEGACY_OWNER_EMAIL);
   const html=scope?assets.html.replace('<!-- ACCOUNT_CONTEXT -->',
    '<meta name="journal-account" content="'+scope+'"><meta name="journal-legacy-owner" content="'+owner+'"><meta name="journal-feedback-owner" content="'+(await canReadFeedback(id,email))+'">'):signInPage();
   return new Response(body(html),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
  }
  if(Object.hasOwn(assets.files,pathname)){
   const {type,content,binary}=assets.files[pathname];
   const value=binary?Uint8Array.from(atob(content),char=>char.charCodeAt(0)):content;
   return new Response(body(value),{headers:{...headers,'Content-Type':type}});
  }
  return new Response(body('Not found'),{status:404,headers});
 }
};
