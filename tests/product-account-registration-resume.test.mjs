// Real own client/adapter/lifecycle, edge, core crypto and provider adapter.
// Upstream Auth/PostgREST responses ONLY are synthetic: no provider or email calls.
import {test} from 'node:test';import assert from 'node:assert/strict';
import core from '../supabase/functions/adigunmachinelearning-accounts/account-core.mjs';
import {createEdgeAccountHandler,PRODUCT_ORIGIN} from '../supabase/functions/adigunmachinelearning-accounts/edge-transport.mjs';
import {productServerEnvironment} from '../supabase/functions/adigunmachinelearning-accounts/provider-adapter.mjs';
import {createAccountClient,createAccessClock,ACCOUNT_ENDPOINT} from '../web/account-candidate/account-client.mjs';
import {createNativeAccountAdapter} from '../web/account-candidate/native-adapter.mjs';
import {withResetCleanup} from '../web/account-candidate/lifecycle-client.mjs';
const email='synthetic@example.invalid',password='SYNTHETIC_ONLY_password',otp='12345678';
const product='adigunmachinelearning_',base='https://fqcbfnktdvqojyezxeis.supabase.co';
async function fixture(fn){
 const prior=globalThis.fetch,calls=[],state={proof:null,otpUsed:true,denySession:false,denyReset:false,crossEmail:false,crossUID:false,throwSession:false};
 let record={version:1,installationId:'ffb7a09c-afbe-4c09-9bad-40dc2159e8ee',revision:0,tickets:{}};
 const store={read:async()=>structuredClone(record),apply:async(snapshot,updates)=>{if(snapshot.revision!==record.revision)return{record:structuredClone(record),conflict:true};const tickets={...record.tickets};for(const[k,v]of Object.entries(updates)){if(v===null)delete tickets[k];else tickets[k]=v;}const changed=JSON.stringify(tickets)!==JSON.stringify(record.tickets);record={...record,tickets,revision:record.revision+Number(changed)};return{record:structuredClone(record),changed,conflict:false};}};
 const upstream=async(input,options)=>{
  const url=new URL(input),body=options.body?JSON.parse(options.body):null;assert.equal(url.origin,base);assert.equal(options.redirect,'error');calls.push({path:url.pathname,body,headers:options.headers});
  if(url.pathname==='/rest/v1/rpc/'+product+'account_rate_limit')return Response.json(true);
  if(url.pathname==='/auth/v1/user')return Response.json({id:'11111111-1111-4111-8111-111111111111',email_confirmed_at:'2026-01-01'});
  if(url.pathname==='/rest/v1/rpc/'+product+'has_verified_product_session')return Response.json(true);
  if(url.pathname==='/auth/v1/logout')return new Response(null,{status:204});
  if(url.pathname==='/auth/v1/otp'){assert.equal(body.email,email);state.otpUsed=false;return Response.json({});}
  if(url.pathname==='/auth/v1/verify'){
   if(state.otpUsed||body.token!==otp)return Response.json({error:'SYNTHETIC_INVALID_OR_REPLAYED_OTP'},{status:401});
   state.otpUsed=true;return Response.json({access_token:'SYNTHETIC_FRESH_ACCESS',expires_at:Math.floor(Date.now()/1000)+43200,refresh_token:'SYNTHETIC_REFRESH',user:{id:state.crossUID?'22222222-2222-4222-8222-222222222222':'11111111-1111-4111-8111-111111111111',email:state.crossEmail?'other@example.invalid':email,email_confirmed_at:'2026-01-01',is_anonymous:false}});
  }
  assert.equal(body.worker_proof,'b'.repeat(72));assert.match(body.password_proof,/^[0-9a-f]{64}$/);assert.equal(body.email_address,email);assert.equal(options.headers['Content-Profile'],'public');
  if(url.pathname==='/rest/v1/rpc/'+product+'check_product_password')return Response.json(body.password_proof===state.proof);
  assert.equal(options.headers.Authorization,'Bearer SYNTHETIC_FRESH_ACCESS');
  if(url.pathname==='/rest/v1/rpc/'+product+'activate_product_account'){if(state.proof!==null||state.crossUID)return Response.json(false);state.proof=body.password_proof;return Response.json(true);}
  if(url.pathname==='/rest/v1/rpc/'+product+'reset_product_password'){if(state.denyReset||state.crossUID)return Response.json(false);state.proof=body.password_proof;return Response.json(true);}
  if(url.pathname==='/rest/v1/rpc/'+product+'verify_product_session')return state.throwSession?Response.json({error:'SYNTHETIC_DB_FAILURE'},{status:503}):Response.json(!state.denySession&&!state.crossUID&&body.password_proof===state.proof);
  throw Error('UNEXPECTED_TEST_UPSTREAM');
 };
 globalThis.fetch=upstream;
 const env=productServerEnvironment({providerURL:base,publicKey:'SYNTHETIC_ANON',accountSecret:'a'.repeat(72),workerProof:'b'.repeat(72),fetcher:upstream});
 const handler=createEdgeAccountHandler({core,env});
 const raw=body=>handler(new Request(ACCOUNT_ENDPOINT,{method:'POST',headers:{Origin:PRODUCT_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify(body)}));
 const client=createAccountClient({store,fetcher:(url,options)=>{assert.equal(url,ACCOUNT_ENDPOINT);return handler(new Request(url,{...options,headers:{...options.headers,Origin:PRODUCT_ORIGIN}}));}});
 const adapter=createNativeAccountAdapter({client:withResetCleanup({client,store}),clock:createAccessClock(),endpoint:ACCOUNT_ENDPOINT});
 const begin=async(mode='register',pass=password)=>{assert.equal((await adapter.request({step:'begin',mode,email,password:pass})).step,'verify');return(await store.read()).tickets.challenge;};
 const verify=()=>adapter.request({step:'verify',code:otp});
 const noAuthority=async()=>{assert.equal(adapter.mode(),'locked');assert.equal((await store.read()).tickets.session,undefined);};
 try{await fn({adapter,store,state,calls,raw,begin,verify,noAuthority});}finally{adapter.dispose();globalThis.fetch=prior;record=null;}
}
test('registration verifies account without signing in; separate fresh OTP issues private identity',()=>fixture(async f=>{
 await f.begin();assert.equal((await f.verify()).step,'registered');await f.noAuthority();await f.begin('sign-in');const signed=await f.verify();assert.equal(signed.step,'signed-in');assert.equal(signed.userId,'11111111-1111-4111-8111-111111111111');assert.equal(signed.privateSessionReady,true);assert.equal(signed.expiresAt-signed.serverNow,28800000);assert.equal(f.adapter.mode(),'member');assert((await f.store.read()).tickets.session);assert.equal((await f.store.read()).tickets.challenge,undefined);
 const operations=f.calls.filter(c=>/activate_product_account|verify_product_session/.test(c.path));assert.equal(operations.length,3);assert.equal(operations[0].body.password_proof,operations[1].body.password_proof);assert.equal(operations[0].headers.Authorization,operations[1].headers.Authorization);
 for(const secret of ['SYNTHETIC_FRESH_ACCESS','SYNTHETIC_REFRESH','b'.repeat(72),'a'.repeat(72)])assert(!JSON.stringify(signed).includes(secret));
}));
test('previous activation plus same current password resumes via fresh OTP, with no password overwrite',()=>fixture(async f=>{
 await f.begin();await f.verify();const proof=f.state.proof;await f.adapter.request({step:'sign-out'});await f.begin();assert.equal((await f.verify()).step,'registered');await f.noAuthority();await f.begin('sign-in');assert.equal((await f.verify()).step,'signed-in');assert.equal(f.state.proof,proof);assert.equal(f.calls.filter(c=>c.path.endsWith('verify_product_session')).length,3);
}));
test('existing product password mismatch cannot use duplicate registration to overwrite password or gain authority',()=>fixture(async f=>{
 await f.begin();await f.verify();const proof=f.state.proof;await f.adapter.request({step:'sign-out'});await f.begin('register','SYNTHETIC_DIFFERENT_password');await assert.rejects(f.verify(),/invalid/);await f.noAuthority();assert.equal(f.state.proof,proof);
}));
test('activation true but session authorization false/throw must not issue a session',async()=>{
 for(const property of ['denySession','throwSession'])await fixture(async f=>{f.state[property]=true;await f.begin();await assert.rejects(f.verify());await f.noAuthority();assert(f.state.proof);});
});
test('bad/replayed OTP cannot activate or reuse prior successful challenge',()=>fixture(async f=>{
 const challenge=await f.begin();await assert.rejects(f.adapter.request({step:'verify',code:'00000000'}),/invalid/);assert.equal(f.calls.some(c=>c.path.endsWith('activate_product_account')),false);await f.verify();await f.adapter.request({step:'sign-out'});const priorRPCs=f.calls.filter(c=>c.path.includes('/rest/')).length;const replay=await f.raw({step:'verify',code:otp,tickets:{challenge}});assert.equal(replay.status,401);assert.equal(f.calls.filter(c=>c.path.includes('/rest/')).length,priorRPCs+1);await f.noAuthority();
}));
test('cross-email provider user is rejected before activation; existing same-email cross-UID session denial stays closed',async()=>{
 await fixture(async f=>{f.state.crossEmail=true;await f.begin();await assert.rejects(f.verify());await f.noAuthority();assert.equal(f.calls.some(c=>c.path.endsWith('activate_product_account')),false);});
 await fixture(async f=>{await f.begin();await f.verify();await f.adapter.request({step:'sign-out'});f.state.crossUID=true;await f.begin();await assert.rejects(f.verify());await f.noAuthority();});
});
test('password reset requires verification, then separate fresh sign-in OTP',()=>fixture(async f=>{
 await f.begin();await f.verify();await f.adapter.request({step:'sign-out'});const count=f.calls.filter(c=>c.path==='/auth/v1/otp').length;await f.begin('reset-password','SYNTHETIC_NEW_password');assert.equal((await f.verify()).step,'password-reset');await f.noAuthority();await f.begin('sign-in','SYNTHETIC_NEW_password');assert.equal((await f.verify()).step,'signed-in');assert.equal(f.calls.filter(c=>c.path==='/auth/v1/otp').length,count+2);
}));
test('reset false cannot grant session even when old password would match; reset true/session false stays closed',async()=>{
 await fixture(async f=>{await f.begin();await f.verify();await f.adapter.request({step:'sign-out'});f.state.denyReset=true;const count=f.calls.filter(c=>c.path.endsWith('verify_product_session')).length;await f.begin('reset-password');await assert.rejects(f.verify());await f.noAuthority();assert.equal(f.calls.filter(c=>c.path.endsWith('verify_product_session')).length,count);});
 await fixture(async f=>{f.state.denySession=true;await f.begin('reset-password','SYNTHETIC_NEW_password');await assert.rejects(f.verify());await f.noAuthority();});
});
