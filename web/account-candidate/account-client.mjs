// Product-owned opaque transport. Copy source independently; never import another product at runtime.
export const ACCOUNT_ENDPOINT = 'https://fqcbfnktdvqojyezxeis.supabase.co/functions/v1/adigunmachinelearning-accounts';
const databaseName='adigunmachinelearning-account-v1', storeName='state';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const sealed=/^[0-9a-f]{24}\.(?:[0-9a-f]{2}){17,8192}$/;
const kinds=['trial','challenge','session'];
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function validTickets(value){return plain(value)&&Object.entries(value).every(([key,v])=>kinds.includes(key)&&typeof v==='string'&&sealed.test(v));}
function validUpdates(value){return plain(value)&&Object.entries(value).every(([key,v])=>kinds.includes(key)&&(v===null||(typeof v==='string'&&sealed.test(v))));}
function validRecord(value){return plain(value)&&value.version===1&&uuid.test(value.installationId)&&Number.isSafeInteger(value.revision)&&value.revision>=0&&validTickets(value.tickets);}

// ID creation and ticket merges are single read/write transactions across same-origin tabs.
// No lifetime or entitlement is stored, and denied/corrupt storage is never reset silently.
export function createAccountStore({indexedDB=globalThis.indexedDB,randomUUID=()=>globalThis.crypto.randomUUID()}={}){
 let connection;
 async function open(){
  if(!connection)connection=new Promise((resolve,reject)=>{
   if(!indexedDB){reject(Error('storage-unavailable'));return;}
   const request=indexedDB.open(databaseName,1);
   request.onupgradeneeded=()=>request.result.createObjectStore(storeName);
   request.onerror=request.onblocked=()=>reject(Error('storage-unavailable'));
   request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();connection=null;};resolve(request.result);};
  });return connection;
 }
 async function transaction(change){
  const db=await open();return new Promise((resolve,reject)=>{
   const tx=db.transaction(storeName,'readwrite'),store=tx.objectStore(storeName);let result;
   tx.onabort=tx.onerror=()=>reject(Error('storage-unavailable'));tx.oncomplete=()=>resolve(result);
   const request=store.get('current');
   request.onsuccess=()=>{try{
    let record=request.result;
    if(record===undefined){record={version:1,installationId:randomUUID(),revision:0,tickets:{}};if(!validRecord(record))throw Error();store.put(record,'current');}
    if(!validRecord(record))throw Error();
    result=change(record);
    if(result.write){if(!validRecord(result.record))throw Error();store.put(result.record,'current');}
   }catch{tx.abort();}};
  });
 }
 return {
  async read(){return (await transaction(record=>({record,write:false}))).record;},
  async apply(snapshot,updates){
   if(!validUpdates(updates))throw Error('invalid-response');
   return transaction(current=>{
    if(current.installationId!==snapshot.installationId||current.revision!==snapshot.revision)return {record:current,write:false,conflict:true};
    const tickets={...current.tickets};for(const[key,value]of Object.entries(updates)){if(value===null)delete tickets[key];else tickets[key]=value;}
    const changed=kinds.some(key=>tickets[key]!==current.tickets[key]);
    return {record:{...current,tickets,revision:current.revision+(changed?1:0)},write:changed,changed,conflict:false};
   });
  },
  async close(){if(connection)(await connection).close();connection=null;}
 };
}

// The clock can only consume a verified response. A same-deadline refresh never adds time.
// Production clocks stay independent: compare total elapsed, never sum sampled deltas.
// Explicit fake monotonic-only clocks retain deterministic fixture behavior.
function clocks(monotonic,wall){return {mono:monotonic??(()=>performance.now()),wall:wall??(monotonic??(()=>Date.now()))};}
export function createAccessClock(monotonic,wallNow){
 const time=clocks(monotonic,wallNow);let current=null,mode='locked';const ceilings=new Map();
 function remaining(){if(!current)return 0;current.remaining=Math.max(0,Math.min(current.remaining,current.mono-time.mono(),current.wall-time.wall()));return current.remaining;}
 return {
  accept(data,elapsed){
   if(!plain(data)||!['guest','signed-in'].includes(data.step)||!Number.isSafeInteger(data.serverNow)||!Number.isSafeInteger(data.remainingMs)||data.remainingMs<0||!Number.isFinite(elapsed)||elapsed<0)throw Error('invalid-response');
   if(mode==='member'&&remaining()>0&&data.step==='guest')return;
   if(data.step==='guest'&&data.remainingMs===0&&data.expiresAt===undefined){current=null;mode='locked';return;}
   if(!Number.isSafeInteger(data.expiresAt)||data.remainingMs!==Math.max(0,data.expiresAt-data.serverNow))throw Error('invalid-response');
   if(data.step==='guest'&&(!Number.isSafeInteger(data.startedAt)||data.startedAt<=0||data.expiresAt-data.startedAt!==240000||data.serverNow<data.startedAt||typeof data.leaseId!=='string'||!/^[a-f0-9]{64}$/.test(data.leaseId)))throw Error('invalid-response');
   if(data.step==='signed-in'&&data.remainingMs>8*60*60*1000)throw Error('invalid-response');
   const identity=data.step+':'+data.expiresAt,duration=Math.max(0,data.remainingMs-elapsed),mono=time.mono(),wall=time.wall(),old=ceilings.get(identity);
   if(!Number.isFinite(mono)||!Number.isFinite(wall))throw Error('invalid-clock');
   current={mono:Math.min(old?.mono??Infinity,mono+duration),wall:Math.min(old?.wall??Infinity,wall+duration),remaining:Math.min(old?.remaining??Infinity,duration)};
   ceilings.set(identity,current);mode=data.step==='signed-in'?'member':'guest';remaining();
  },
  lock(){remaining();current=null;mode='locked';},
  remaining,
  mode(){return remaining()>0?mode:'locked';}
 };
}

export function createAccountClient({store=createAccountStore(),fetcher=globalThis.fetch,now:monotonic,wallNow,onTicketChange=()=>{},onStorageFailure=()=>{}}={}){
 const time=clocks(monotonic,wallNow);
 let queue=Promise.resolve(),generation=0;
 async function readResponse(response){
  if(!response.body||response.headers.get('Content-Type')?.split(';',1)[0].trim().toLowerCase()!=='application/json')throw Error();const reader=response.body.getReader(),parts=[];let size=0;
  try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>32768)throw Error();parts.push(r.value);}}finally{await reader.cancel().catch(()=>{});}
  const data=JSON.parse(new TextDecoder().decode(new Uint8Array(parts.flatMap(p=>[...p]))));
  if(!plain(data)||!validUpdates(data.ticketUpdates))throw Error();return data;
 }
 function request(body){
  if(!plain(body)||!['guest','begin','verify','sign-out'].includes(body.step)||Object.keys(body).some(k=>!['step','allowStart','mode','email','password','code'].includes(k)))return Promise.reject(Error('invalid'));
  if(body.step==='sign-out')generation++;
  // Capture identity when the caller enqueues the operation, before either queue.
  const requestGeneration=generation,startMono=time.mono(),startWall=time.wall();
  const current=()=>{if(requestGeneration!==generation)throw Error('stale');};
  const task=async()=>{
   current();
   let snapshot;try{snapshot=await store.read();}catch{onStorageFailure();throw Error('storage');}
   current();const outgoingTickets={...snapshot.tickets};
   if(body.step==='sign-out'){const cleared=await store.apply(snapshot,{session:null,challenge:null});current();if(cleared.conflict)throw Error('stale');snapshot=cleared.record;if(cleared.changed)onTicketChange();current();}
   const response=await fetcher(ACCOUNT_ENDPOINT,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',Accept:'application/json;hb-account-identity=1, application/json;q=0.9'},body:JSON.stringify({...body,...(body.allowStart?{installationId:snapshot.installationId}:{}),tickets:outgoingTickets}),signal:AbortSignal.timeout(15000)});
   if(requestGeneration!==generation){await response.body?.cancel().catch(()=>{});throw Error('stale');}
   const data=await readResponse(response);
   if(requestGeneration!==generation)throw Error('stale');
   const saved=await store.apply(snapshot,data.ticketUpdates);
   // Invalidation can occur while the atomic IndexedDB transaction is pending.
   // Its completion must not return an old authority response to the caller.
   if(requestGeneration!==generation||saved.conflict)throw Error('stale');
   if(saved.changed)onTicketChange();
   if(requestGeneration!==generation)throw Error('stale');
   if(!response.ok)throw Error(response.status===429?'wait':[400,401,409].includes(response.status)?'invalid':'unavailable');
   // Storage wait is part of response age, including a queued/slow IDB commit.
   const elapsed=Math.max(0,time.mono()-startMono,time.wall()-startWall);
   return {data,elapsed,record:saved.record,pendingChallenge:!!saved.record.tickets.challenge};
  };
  const operation=()=>{current();return globalThis.navigator?.locks?.request?globalThis.navigator.locks.request(databaseName,task):task();};
  const pending=queue.then(operation);queue=pending.catch(()=>{});return pending;
 }
 return {request,async clearChallenge(){const turn=++generation,snapshot=await store.read();if(turn!==generation)throw Error('stale');const saved=await store.apply(snapshot,{challenge:null});if(turn!==generation||saved.conflict)throw Error('stale');if(saved.changed)onTicketChange();},invalidate(){generation++;}};
}
