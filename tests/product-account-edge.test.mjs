import {test, mock} from 'node:test';
import assert from 'node:assert/strict';
import core from '../supabase/functions/adigunmachinelearning-accounts/account-core.mjs';
import {createEdgeAccountHandler, PRODUCT_ORIGIN} from '../supabase/functions/adigunmachinelearning-accounts/edge-transport.mjs';
const endpoint='https://fqcbfnktdvqojyezxeis.supabase.co/functions/v1/adigunmachinelearning-accounts';
const installationId='ffb7a09c-afbe-4c09-9bad-40dc2159e8ee';
function fixture() {
  const leases=new Map();let now=Date.now(),claims=0,reads=0;
  const env={SUPABASE_URL:'https://fqcbfnktdvqojyezxeis.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-public',ACCOUNT_SECRET:'test-only-encryption-key',ACCOUNT_RPC_PROOF:'test-only-proof',ACCOUNT_LIMITER:{limit:async()=>({success:true})},GUEST_TRIALS:{
    async claim(key){claims++;if(!leases.has(key))leases.set(key,{startedAt:now,expiresAt:now+240000});return {...leases.get(key),serverNow:now};},
    async read(key){reads++;return leases.has(key)?{...leases.get(key),serverNow:now}:null;}}};
  const handler=createEdgeAccountHandler({core,env});
  const post=async(body,origin=PRODUCT_ORIGIN,identity=true)=>{
    const response=await handler(new Request(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(identity?{Accept:'application/json;hb-account-identity=1, application/json;q=0.9'}:{})},body:JSON.stringify(body)}));
    return {response,data:await response.json()};
  };
  return {env,handler,post,leases,advance:ms=>{now+=ms;},stats:()=>({claims,reads})};
}
test('public landing/status/preflight never starts a guest trial',async()=>{
  const f=fixture();let r=await f.post({step:'guest'});assert.equal(r.data.trialAvailable,true);assert.equal(r.data.remainingMs,0);assert.deepEqual(f.stats(),{claims:0,reads:0});
  const preflight=await f.handler(new Request(endpoint,{method:'OPTIONS',headers:{Origin:PRODUCT_ORIGIN,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),PRODUCT_ORIGIN);assert.equal(preflight.headers.has('Access-Control-Allow-Credentials'),false);
  assert.equal((await f.handler(new Request(endpoint,{headers:{Origin:PRODUCT_ORIGIN}}))).status,405);assert.deepEqual(f.stats(),{claims:0,reads:0});
});
test('real encrypted trial is exactly240000ms and tabs, reload and expiry never remint the lease',async()=>{
  const f=fixture();const first=await f.post({step:'guest',allowStart:true,installationId});
  assert.equal(first.response.status,200);assert.equal(first.data.expiresAt-first.data.startedAt,240000);assert.equal(first.data.remainingMs,240000);assert.match(first.data.leaseId,/^[a-f0-9]{64}$/);
  assert.match(first.data.ticketUpdates.trial,/^[0-9a-f]{24}\./);assert.equal(first.response.headers.has('Set-Cookie'),false);
  assert.equal(first.response.headers.get('Cache-Control'),'no-store');
  const tickets={trial:first.data.ticketUpdates.trial};f.advance(1);
  const replay=await f.post({step:'guest',allowStart:true,installationId,tickets});assert.equal(replay.data.remainingMs,239999);assert.equal(replay.data.expiresAt,first.data.expiresAt);assert.equal(replay.data.leaseId,first.data.leaseId);
  const otherTab=await f.post({step:'guest',allowStart:true,installationId});assert.equal(otherTab.data.expiresAt,first.data.expiresAt);assert.equal(f.leases.size,1);
  f.advance(239999);
  for(const payload of [{step:'guest',tickets},{step:'guest',tickets,allowStart:true,installationId:'f02f2343-50ab-4492-a83b-88cc832a5244'},{step:'guest',allowStart:true,installationId}]){
    const expired=await f.post(payload);assert.equal(expired.data.remainingMs,0);assert.equal(expired.data.trialAvailable,false);assert.equal(expired.data.expiresAt,first.data.expiresAt);
  }
  assert.equal(f.leases.size,1);
});
test('strict origin, route, envelope and request-size checks do not invoke the account core',async()=>{
  const f=fixture();const calls=[];const handler=createEdgeAccountHandler({core:{fetch:async()=>{calls.push(1);throw Error('must not run');}},env:f.env});
  for(const origin of ['https://another-product.example', 'null','']) assert.equal((await handler(new Request(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'}))).status,403);
  const request=(body,path=endpoint)=>new Request(path,{method:'POST',headers:{Origin:PRODUCT_ORIGIN,'Content-Type':'application/json'},body});
  for(const body of ['[]','null','{"step":"guest","provider":"evil"}',JSON.stringify({step:'guest',leaseId:'not-an-access-credential'}),JSON.stringify({step:'guest',tickets:{session:'fake'}}),JSON.stringify({step:'guest',tickets:{another:'fake'}}),JSON.stringify({step:'guest',password:'x'.repeat(17000)})])assert.equal((await handler(request(body))).status,400);
  assert.equal((await handler(request('{}',endpoint+'?token=forbidden'))).status,404);assert.equal(calls.length,0);
});
test('missing store, invalid DB deadlines and unavailable throttle fail closed without local trial fallback',async()=>{
  const f=fixture();delete f.env.GUEST_TRIALS;assert.equal((await f.post({step:'guest',allowStart:true,installationId})).response.status,503);
  const g=fixture();g.env.GUEST_TRIALS.claim=async()=>({startedAt:1000,expiresAt:240999,serverNow:1000});assert.equal((await g.post({step:'guest',allowStart:true,installationId})).response.status,503);
  const h=fixture();h.env.ACCOUNT_LIMITER.limit=async()=>({success:false});assert.equal((await h.post({step:'guest',allowStart:true,installationId})).response.status,429);assert.equal(h.leases.size,0);
});
test('syntactically valid forged encrypted ticket cannot create a fresh trial',async()=>{
  const f=fixture();const bad='00'.repeat(12)+'.'+'00'.repeat(32);const r=await f.post({step:'guest',allowStart:true,installationId,tickets:{trial:bad}});assert.equal(r.data.remainingMs,0);assert.equal(r.data.trialAvailable,false);assert.equal(f.leases.size,0);
});
test('native product password plus email verification issues a real session; it overrides expired guest and signout clears only its ticket',async()=>{
  const f=fixture();const first=await f.post({step:'guest',allowStart:true,installationId});f.advance(240000);let sends=0,checks=0;
  const stub=mock.method(globalThis,'fetch',async(url,init)=>{
    const payload=init.body?JSON.parse(init.body):null;
    if(url.pathname==='/auth/v1/user')return Response.json({id:'11111111-1111-4111-8111-111111111111',email_confirmed_at:'2026-01-01'});
    if(url.pathname==='/rest/v1/rpc/adigunmachinelearning_has_verified_product_session'){checks++;return Response.json(true);}
    if(url.pathname==='/auth/v1/logout'){checks++;return new Response(null,{status:204});}
    if(url.pathname==='/auth/v1/otp'){sends++;return Response.json({});}
    if(url.pathname==='/auth/v1/verify')return Response.json({access_token:'synthetic-provider-access',expires_at:Math.floor(Date.now()/1000)+43200,refresh_token:'synthetic-refresh',user:{id:'11111111-1111-4111-8111-111111111111',email:'synthetic@example.test',email_confirmed_at:'2026-01-01'}});
    assert.equal(url.hostname,'fqcbfnktdvqojyezxeis.supabase.co');assert.ok(url.pathname.startsWith('/rest/v1/rpc/adigunmachinelearning_'));assert.equal(payload.worker_proof,'test-only-proof');checks++;return Response.json(true);
  });
  try{
    const begin=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Only synthetic product password'});assert.equal(begin.data.step,'verify');
    const verified=await f.post({step:'verify',code:'123456',tickets:{challenge:begin.data.ticketUpdates.challenge}});assert.equal(verified.data.step,'signed-in');assert.equal(verified.data.ticketUpdates.challenge,null);assert.ok(verified.data.ticketUpdates.session);assert.equal(verified.data.expiresAt-verified.data.serverNow,8*60*60*1000);assert.equal(verified.data.remainingMs,8*60*60*1000);
    const tickets={session:verified.data.ticketUpdates.session,trial:first.data.ticketUpdates.trial};const active=await f.post({step:'guest',tickets});assert.equal(active.data.step,'signed-in');assert.ok(active.data.remainingMs>240000);
    const out=await f.post({step:'sign-out',tickets});assert.deepEqual(out.data.ticketUpdates,{session:null,challenge:null});assert.equal(sends,1);assert.equal(checks,4);for(const privateValue of ['synthetic-provider-access','synthetic-refresh','test-only-proof','test-only-encryption-key'])assert.ok(!JSON.stringify(verified.data).includes(privateValue));
    // No requests left this process; all provider responses above are explicit fixtures.
  }finally{stub.mock.restore();}
});

test('valid trial tampering and another product signing secret cannot unlock or remint',async()=>{
  const owner=fixture();const first=await owner.post({step:'guest',allowStart:true,installationId});
  const original=first.data.ticketUpdates.trial,last=original.at(-1),tampered=original.slice(0,-1)+(last==='0'?'1':'0');
  const changed=await owner.post({step:'guest',allowStart:true,installationId,tickets:{trial:tampered}});
  assert.equal(changed.data.remainingMs,0);assert.equal(changed.data.trialAvailable,false);assert.equal(owner.leases.size,1);
  const other=fixture();other.env.ACCOUNT_SECRET='independently-scoped-other-product-secret';
  const rejected=await other.post({step:'guest',allowStart:true,installationId,tickets:{trial:original}});
  assert.equal(rejected.data.remainingMs,0);assert.equal(rejected.data.trialAvailable,false);assert.equal(other.leases.size,0);
});
test('concurrent transport claims share the same first-entry deadline; provider DB atomicity is a separate acceptance gate',async()=>{
  const f=fixture();const replies=await Promise.all(Array.from({length:8},()=>f.post({step:'guest',allowStart:true,installationId})));
  assert.equal(new Set(replies.map(r=>r.data.expiresAt)).size,1);assert.equal(new Set(replies.map(r=>r.data.leaseId)).size,1);assert.equal(f.leases.size,1);
});
test('all other named product origins are denied and browser cookies are not a bearer transport',async()=>{
  const f=fixture();for(const product of ['oscilloscope','drawsheet','multieditor','iot','cyberspace'])assert.equal((await f.post({step:'guest'},'https://adigun'+product+'.hephzibahbehulah.com')).response.status,403);
  const first=await f.post({step:'guest',allowStart:true,installationId});const before=f.stats();
  const response=await f.handler(new Request(endpoint,{method:'POST',headers:{Origin:PRODUCT_ORIGIN,'Content-Type':'application/json',Cookie:'__Host-adigunmachinelearning-trial='+first.data.ticketUpdates.trial},body:JSON.stringify({step:'guest'})}));
  const data=await response.json();assert.equal(data.remainingMs,0);assert.equal(data.trialAvailable,true);assert.deepEqual(f.stats(),before);assert.equal(response.headers.has('Set-Cookie'),false);
});
test('unavailable Deno-compatible getSetCookie response contract fails closed without leaking a session',async()=>{
  const response=Response.json({step:'signed-in',remainingMs:1000});Object.defineProperty(response.headers,'getSetCookie',{value:undefined});
  const f=fixture(),handler=createEdgeAccountHandler({core:{fetch:async()=>response},env:f.env});
  const result=await handler(new Request(endpoint,{method:'POST',headers:{Origin:PRODUCT_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify({step:'guest'})}));
  assert.equal(result.status,503);assert.deepEqual(await result.json(),{error:'account-unavailable'});
});


test('another product crypto purpose rejects even a valid foreign ticket using the same synthetic key',async()=>{
 const f=fixture();const encoder=new TextEncoder();const digest=await crypto.subtle.digest('SHA-256',encoder.encode('adigunoscilloscope:challenge:'+f.env.ACCOUNT_SECRET));
 const key=await crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt']);const iv=crypto.getRandomValues(new Uint8Array(12));
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify({kind:'guest',installationKey:'a'.repeat(64),expiresAt:Date.now()+240000})));
 const hex=b=>Buffer.from(b).toString('hex');const foreign=hex(iv)+'.'+hex(ciphertext);
 const result=await f.post({step:'guest',allowStart:true,installationId,tickets:{trial:foreign}});
 assert.equal(result.data.remainingMs,0);assert.equal(result.data.trialAvailable,false);assert.equal(f.leases.size,0);
});
test('clock-delayed and missing DB lease responses cannot be synthesized from a browser ticket',async()=>{
 const f=fixture(),first=await f.post({step:'guest',allowStart:true,installationId});const tickets={trial:first.data.ticketUpdates.trial};
 f.env.GUEST_TRIALS.read=async()=>null;assert.equal((await f.post({step:'guest',tickets})).response.status,503);
 const g=fixture();g.env.GUEST_TRIALS.claim=async()=>({startedAt:2000,expiresAt:242000,serverNow:1999});assert.equal((await g.post({step:'guest',allowStart:true,installationId})).response.status,503);
});

test('legacy v4 clients negotiate no identity envelope; new clients get revocation-aware verified UUID',async()=>{
 const f=fixture();let revoke=false,outage=false,userChecks=0;const stub=mock.method(globalThis,'fetch',async(url,init)=>{
  if(url.pathname==='/auth/v1/otp')return Response.json({});
  if(url.pathname==='/auth/v1/verify')return Response.json({access_token:'synthetic-provider-access',expires_at:Math.floor(Date.now()/1000)+43200,refresh_token:'synthetic-refresh',user:{id:'11111111-1111-4111-8111-111111111111',email:'synthetic@example.test',email_confirmed_at:'2026-01-01'}});
  if(url.pathname==='/auth/v1/user'){userChecks++;return outage?new Response(null,{status:503}):revoke?new Response(null,{status:401}):Response.json({id:'11111111-1111-4111-8111-111111111111',email_confirmed_at:'2026-01-01'})}
  if(url.pathname==='/rest/v1/rpc/adigunmachinelearning_has_verified_product_session')return Response.json(true);
  return Response.json(true);
 });
 try{
  let begin=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Only synthetic product password'},PRODUCT_ORIGIN,false);const legacy=await f.post({step:'verify',code:'123456',tickets:{challenge:begin.data.ticketUpdates.challenge}},PRODUCT_ORIGIN,false);assert.equal(legacy.data.privateSessionReady,false);assert.equal(legacy.data.userId,null);assert(legacy.data.ticketUpdates.session.length<2074);assert.equal((await f.post({step:'guest',tickets:{session:legacy.data.ticketUpdates.session}},PRODUCT_ORIGIN,false)).data.step,'signed-in');assert.equal(userChecks,0);
  begin=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Only synthetic product password'});const identified=await f.post({step:'verify',code:'123456',tickets:{challenge:begin.data.ticketUpdates.challenge}});assert.equal(identified.data.privateSessionReady,true);assert.equal(identified.data.userId,'11111111-1111-4111-8111-111111111111');const tickets={session:identified.data.ticketUpdates.session};outage=true;const transient=await f.post({step:'guest',tickets});assert.equal(transient.response.status,503);assert.deepEqual(transient.data.ticketUpdates,{});outage=false;revoke=true;const expired=await f.post({step:'guest',tickets});assert.equal(expired.response.status,401);assert.equal(expired.data.error,'private-session-expired');assert.equal(expired.data.ticketUpdates.session,null);assert.notEqual(expired.data.step,'signed-in');
 }finally{stub.mock.restore()}
});

test('new private identity deadline never exceeds numeric provider expiry and missing/expired metadata cannot issue a session',async()=>{
 for(const expiry of [Math.floor(Date.now()/1000)+90,Math.floor(Date.now()/1000)+43200,undefined,null,'4102444800',Infinity,1]){
  const f=fixture();let identityStatus=200;const stub=mock.method(globalThis,'fetch',async url=>url.pathname==='/auth/v1/user'?Response.json(identityStatus===200?{id:'11111111-1111-4111-8111-111111111111',email_confirmed_at:'confirmed'}:{},{status:identityStatus,headers:identityStatus===429?{'Retry-After':'17'}:{}}):url.pathname==='/auth/v1/otp'?Response.json({}):url.pathname==='/auth/v1/verify'?Response.json({access_token:'provider-expiry-fixture',refresh_token:'provider-refresh-fixture',expires_at:expiry,user:{id:'11111111-1111-4111-8111-111111111111',email:'synthetic@example.test',email_confirmed_at:'confirmed'}}):Response.json(true));
  try{const first=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Synthetic fixture password'});const result=await f.post({step:'verify',code:'123456',tickets:{challenge:first.data.ticketUpdates.challenge}});
   if(Number.isSafeInteger(expiry)&&expiry*1000>Date.now()){assert.equal(result.response.status,200);assert(result.data.expiresAt<=expiry*1000);assert(result.data.remainingMs>0&&result.data.remainingMs<=8*60*60*1000);assert.equal(result.data.remainingMs,result.data.expiresAt-result.data.serverNow);assert(result.data.ticketUpdates.session);assert(!JSON.stringify(result.data).includes('provider-expiry-fixture'));const tickets={session:result.data.ticketUpdates.session};const restored=await f.post({step:'guest',tickets});assert.equal(restored.response.status,200);assert(restored.data.expiresAt<=expiry*1000);identityStatus=503;const retry=await f.post({step:'guest',tickets});assert.equal(retry.response.status,503);assert.equal(retry.data.ticketUpdates.session,undefined);identityStatus=429;const limited=await f.post({step:'guest',tickets});assert.equal(limited.response.status,429);assert.equal(limited.response.headers.get('Retry-After'),'17');assert.equal(limited.response.headers.get('Access-Control-Expose-Headers'),'Retry-After');assert.equal(limited.data.ticketUpdates.session,undefined);identityStatus=401;const revoked=await f.post({step:'guest',tickets});assert.equal(revoked.response.status,401);assert.equal(revoked.data.ticketUpdates.session,null);}
   else{assert.equal(result.response.status,401);assert.equal(result.data.ticketUpdates.session,null);assert.equal(result.data.userId,undefined);}
  }finally{stub.mock.restore();}
 }
});

test('legacy entitlement-only clients stay compatible without provider expiry metadata and never receive private ownership',async()=>{const f=fixture();const stub=mock.method(globalThis,'fetch',async url=>url.pathname==='/auth/v1/otp'?Response.json({}):url.pathname==='/auth/v1/verify'?Response.json({access_token:'legacy-provider-fixture',refresh_token:'legacy-refresh',user:{id:'11111111-1111-4111-8111-111111111111',email:'synthetic@example.test',email_confirmed_at:'confirmed'}}):Response.json(true));try{const begin=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Synthetic fixture password'},PRODUCT_ORIGIN,false);const signed=await f.post({step:'verify',code:'123456',tickets:{challenge:begin.data.ticketUpdates.challenge}},PRODUCT_ORIGIN,false);assert.equal(signed.response.status,200);assert.equal(signed.data.privateSessionReady,false);assert.equal(signed.data.userId,null);assert(signed.data.ticketUpdates.session.length<2074);assert(!JSON.stringify(signed.data).includes('legacy-provider-fixture'));}finally{stub.mock.restore()}});
