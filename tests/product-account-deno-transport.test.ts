// Loopback-only Deno acceptance candidate. No real provider, users, emails or credentials.
// deno test --allow-net=127.0.0.1 tests/product-account-deno-transport.test.ts
import core from '../supabase/functions/adigunmachinelearning-accounts/account-core.mjs';
import {createEdgeAccountHandler, PRODUCT_ORIGIN} from '../supabase/functions/adigunmachinelearning-accounts/edge-transport.mjs';
function check(value: unknown, message: string): asserts value {if(!value)throw Error(message);}
Deno.test('actual Deno HTTP preserves exact CORS, opaque lease updates and no browser cookies',async()=>{
 const leases=new Map<string,{startedAt:number;expiresAt:number}>();const now=Date.now();
 const env={SUPABASE_URL:'https://fqcbfnktdvqojyezxeis.supabase.co',SUPABASE_PUBLISHABLE_KEY:'explicit-fixture-public',ACCOUNT_SECRET:'a'.repeat(72),ACCOUNT_RPC_PROOF:'b'.repeat(72),ACCOUNT_LIMITER:{limit:async()=>({success:true})},GUEST_TRIALS:{
  async claim(key:string){if(!leases.has(key))leases.set(key,{startedAt:now,expiresAt:now+240000});return {...leases.get(key),serverNow:now};},
  async read(key:string){return leases.has(key)?{...leases.get(key),serverNow:now}:null;}}};
 // Actual loopback Request is passed unchanged to the handler; no canonical URL rewrite.
 const handler=createEdgeAccountHandler({core,env});
 const controller=new AbortController();const server=Deno.serve({hostname:'127.0.0.1',port:0,onListen:()=>{},signal:controller.signal},handler);
 const endpoint='http://127.0.0.1:'+(server.addr as Deno.NetAddr).port+'/functions/v1/adigunmachinelearning-accounts';
 try{
  const preflight=await fetch(endpoint,{method:'OPTIONS',headers:{Origin:PRODUCT_ORIGIN,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}});
  check(preflight.status===204,'Exact product preflight must pass');check(preflight.headers.get('Access-Control-Allow-Origin')===PRODUCT_ORIGIN,'Exact CORS origin');check(!preflight.headers.has('Access-Control-Allow-Credentials'),'No third-party cookie credential mode');await preflight.body?.cancel();
  // Pass actual loopback Request.url through unchanged; route/origin/query checks
  // must not rely on rewriting the incoming URL to the public provider hostname.
  for(const path of ['/functions/v1/adigunoscilloscope-accounts','/functions/v1/adigunmachinelearning-accounts?unexpected=1']){
   const denied=await fetch('http://127.0.0.1:'+(server.addr as Deno.NetAddr).port+path,{method:'POST',headers:{Origin:PRODUCT_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify({step:'guest',allowStart:false})});
   check(denied.status===404,'Foreign path and query remain rejected');await denied.body?.cancel();
  }
  const post=async(body:unknown,origin=PRODUCT_ORIGIN)=>{const response=await fetch(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Accept:'application/json;hb-account-identity=1, application/json;q=0.9'},body:JSON.stringify(body)});return {response,data:await response.json()};};
  const first=await post({step:'guest',allowStart:true,installationId:'ffb7a09c-afbe-4c09-9bad-40dc2159e8ee'});
  check(first.response.status===200,'Deno getSetCookie/core adaptation must succeed, not503');check(!first.response.headers.has('Set-Cookie'),'No browser Set-Cookie');check(first.data.expiresAt-first.data.startedAt===240000,'Exact immutable deadline');check(typeof first.data.ticketUpdates?.trial==='string','Actual encrypted trial ticket returned');
  const replay=await post({step:'guest',tickets:{trial:first.data.ticketUpdates.trial}});check(replay.data.expiresAt===first.data.expiresAt,'Ticket replay must preserve deadline');check(leases.size===1,'One first-entry ledger record');
  const denied=await post({step:'guest'},'https://adigundrawsheet.hephzibahbehulah.com');check(denied.response.status===403,'Other product Origin denied');check(!denied.response.headers.has('Access-Control-Allow-Origin'),'No CORS grant to other product');
 }finally{controller.abort();await server.finished.catch(()=>{});}
});

Deno.test('actual Deno registration requires a separate fresh sign-in and sealed verified identity',async()=>{
 const originalFetch=globalThis.fetch;const upstream:string[]=[];let issued=0,used=0;
 const provider='https://fqcbfnktdvqojyezxeis.supabase.co';
 const env={SUPABASE_URL:provider,SUPABASE_PUBLISHABLE_KEY:'explicit-fixture-public',ACCOUNT_SECRET:'a'.repeat(72),ACCOUNT_RPC_PROOF:'b'.repeat(72),ACCOUNT_LIMITER:{limit:async()=>({success:true})}};
 globalThis.fetch=async(input,init)=>{
  const url=new URL(input instanceof Request?input.url:String(input));
  check(url.origin===provider,'Only explicit fixed provider may enter this interceptor');upstream.push(url.pathname);
  if(url.pathname==='/auth/v1/user'){check(init?.method==='GET','Identity lookup uses GET');return Response.json({id:'11111111-1111-4111-8111-111111111111',email_confirmed_at:'2026-01-01'});}
  check(init?.method==='POST','Only owned identity lookup may use GET');const body=JSON.parse(String(init?.body));
  if(url.pathname==='/rest/v1/rpc/adigunmachinelearning_has_verified_product_session'){check(new Headers(init?.headers).get('Authorization')==='Bearer synthetic-provider-access','Private restore uses server-held JWT');check(Object.keys(body).length===0,'Existing helper accepts no caller owner/proof args');return Response.json(true);}
  if(url.pathname==='/auth/v1/otp'){
   issued++;check(body.email==='synthetic@example.invalid'&&body.create_user===(issued===1),'Registration then separate sign-in OTP request');
   check(url.searchParams.get('redirect_to')===PRODUCT_ORIGIN,'Exact product redirect');return Response.json({});
  }
  if(url.pathname==='/auth/v1/verify'){
   check(body.email==='synthetic@example.invalid'&&body.token==='12345678'&&body.type==='email'&&issued>used,'Fresh ordinary eight-digit email-code verification');used=issued;
   return Response.json({access_token:'synthetic-provider-access',expires_at:Math.floor(Date.now()/1000)+43200,refresh_token:'synthetic-refresh',user:{id:'11111111-1111-4111-8111-111111111111',email:'synthetic@example.invalid',email_confirmed_at:'2026-01-01',is_anonymous:false}});
  }
  check(['/rest/v1/rpc/adigunmachinelearning_activate_product_account','/rest/v1/rpc/adigunmachinelearning_verify_product_session','/rest/v1/rpc/adigunmachinelearning_check_product_password'].includes(url.pathname),'Only fixed own registration/sign-in RPCs');
  if(!url.pathname.endsWith('check_product_password'))check(new Headers(init?.headers).get('Authorization')==='Bearer synthetic-provider-access','Same fresh authenticated provider access required');
  check(body.email_address==='synthetic@example.invalid'&&body.worker_proof==='b'.repeat(72)&&/^[a-f0-9]{64}$/.test(body.password_proof),'Fixed own worker proof and password proof binding');return Response.json(true);
 };
 const controller=new AbortController();let server:ReturnType<typeof Deno.serve>|undefined;
 try{
  server=Deno.serve({hostname:'127.0.0.1',port:0,onListen:()=>{},signal:controller.signal},createEdgeAccountHandler({core,env}));
  const endpoint='http://127.0.0.1:'+(server.addr as Deno.NetAddr).port+'/functions/v1/adigunmachinelearning-accounts';
  // The actual loopback Request is untouched. Only public upstream provider
  // responses are synthetic; test HTTP always uses originalFetch directly.
  const post=async(body:unknown,origin=PRODUCT_ORIGIN)=>{
   const response=await originalFetch(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Accept:'application/json;hb-account-identity=1, application/json;q=0.9'},body:JSON.stringify(body)});
   check(!response.headers.has('Set-Cookie'),'Never transport browser cookies');return {response,data:await response.json()};
  };
  const begin=await post({step:'begin',mode:'register',email:'synthetic@example.invalid',password:'Only synthetic product password'});
  check(begin.response.status===200&&begin.data.step==='verify','Registration must return verify challenge');
  check(begin.response.headers.get('Access-Control-Allow-Origin')===PRODUCT_ORIGIN,'Exact product CORS');
  check(/^[0-9a-f]{24}\.(?:[0-9a-f]{2}){17,1024}$/.test(begin.data.ticketUpdates.challenge),'Real opaque AES challenge');
  const registered=await post({step:'verify',code:'12345678',tickets:{challenge:begin.data.ticketUpdates.challenge}});
  check(registered.response.status===200&&registered.data.step==='registered','Registration creates account without signing in');
  check(registered.data.ticketUpdates.challenge===null&&registered.data.ticketUpdates.session===undefined,'Registration clears challenge but grants no session');
  const signin=await post({step:'begin',mode:'sign-in',email:'synthetic@example.invalid',password:'Only synthetic product password'});
  check(signin.data.step==='verify'&&signin.data.ticketUpdates.challenge!==begin.data.ticketUpdates.challenge,'Separate sign-in creates a fresh challenge');
  const verified=await post({step:'verify',code:'12345678',tickets:{challenge:signin.data.ticketUpdates.challenge}});
  check(verified.response.status===200&&verified.data.step==='signed-in','Separate fresh sign-in grants authority');
  check(verified.data.userId==='11111111-1111-4111-8111-111111111111'&&verified.data.privateSessionReady===true,'Verified stable UUID accompanies sealed private session');
  check(verified.data.ticketUpdates.challenge===null,'First Set-Cookie is correctly extracted as challenge removal');
  check(/^[0-9a-f]{24}\.(?:[0-9a-f]{2}){17,8192}$/.test(verified.data.ticketUpdates.session),'Second Set-Cookie becomes real sealed product session');
  check(Object.keys(verified.data.ticketUpdates).length===2,'Exactly the two own ticket updates');
  check(verified.data.expiresAt-verified.data.serverNow===28800000,'Existing eight-hour session duration');
  const replay=await post({step:'guest',allowStart:false,tickets:{session:verified.data.ticketUpdates.session}});
  check(replay.data.step==='signed-in'&&replay.data.expiresAt===verified.data.expiresAt,'Own opaque session replay preserves expiry');
  check(issued===2&&used===2,'Exactly two fresh email-code transactions: registration then sign-in');check(upstream.length===10,'Exactly owned registration/sign-in plus live identity/product-session verification');
  const denied=await post({step:'guest'},'https://adigundrawsheet.hephzibahbehulah.com');
  check(denied.response.status===403&&!denied.response.headers.has('Access-Control-Allow-Origin'),'Other product Origin denied');
  for(const secret of ['synthetic-provider-access','synthetic-refresh','a'.repeat(72),'b'.repeat(72)])check(!JSON.stringify(verified.data).includes(secret),'No provider/server credential in product response');
 }finally{controller.abort();await server?.finished.catch(()=>{});globalThis.fetch=originalFetch;}
});
