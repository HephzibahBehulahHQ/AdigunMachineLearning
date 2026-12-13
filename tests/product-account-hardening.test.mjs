// Local fixtures only. No provider request, user, email, secret or SQL installation.
import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import core from '../supabase/functions/adigunmachinelearning-accounts/account-core.mjs';
import {createEdgeAccountHandler,PRODUCT_ORIGIN,PROVIDER_ORIGIN} from '../supabase/functions/adigunmachinelearning-accounts/edge-transport.mjs';
const env=()=>({SUPABASE_URL:PROVIDER_ORIGIN,SUPABASE_PUBLISHABLE_KEY:'fixture-public',ACCOUNT_SECRET:'a'.repeat(72),ACCOUNT_RPC_PROOF:'b'.repeat(72),ACCOUNT_LIMITER:{limit:async()=>({success:true})}});
const begin={step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'fixture-password-only'};
const request=(url,body,origin=PRODUCT_ORIGIN,mime='application/json')=>new Request(url,{method:'POST',headers:{Origin:origin,'Content-Type':mime},body:JSON.stringify(body)});
test('core denies alternate provider, internal origin, JSON suffix and preview namespace without privileged fetch',async()=>{
 let calls=0;const f=mock.method(globalThis,'fetch',async()=>{calls++;throw Error('must not fetch')});
 try{
  assert.equal((await core.fetch(request(PRODUCT_ORIGIN+'/api/account',begin),{...env(),SUPABASE_URL:'https://another.supabase.co'})).status,503);
  assert.equal((await core.fetch(request('https://another.example/api/account',begin,'https://another.example'),env())).status,403);
  assert.equal((await core.fetch(request(PRODUCT_ORIGIN+'/api/account',begin,'https://another.example'),env())).status,403);
  assert.equal((await core.fetch(request(PRODUCT_ORIGIN+'/api/account',begin,PRODUCT_ORIGIN,'application/jsonx'),env())).status,415);
  for(const prefix of ['adigunmachinelearning_preview','adigunoscilloscope',''])assert.equal((await core.fetch(request(PRODUCT_ORIGIN+'/api/account',begin),{...env(),PRODUCT_ACCOUNT_PREFIX:prefix})).status,503);
  assert.equal(calls,0);
 }finally{f.mock.restore()}
});
test('Edge accepts gateway routing origins but keeps exact product Origin, owned route, query and MIME boundaries',async()=>{
 let calls=0;const handler=createEdgeAccountHandler({env:env(),core:{fetch:async internal=>{calls++;assert.equal(internal.url,PRODUCT_ORIGIN+'/api/account');assert.equal(internal.headers.get('Origin'),PRODUCT_ORIGIN);return Response.json({step:'signed-out'})}}});
 const path='/functions/v1/adigunmachinelearning-accounts';
 // Synthetic routing contexts only; no observed hosted internal hostname is assumed.
 const routingOrigins=[PROVIDER_ORIGIN,'http://127.0.0.1:8787','https://gateway-routing.example'];
 for(const origin of routingOrigins){
  assert.equal((await handler(request(origin+path,begin,'https://another-product.example'))).status,403);
  assert.equal((await handler(request(origin+'/functions/v1/adigunoscilloscope-accounts',begin))).status,404);
  assert.equal((await handler(request(origin+path+'?redirect=forbidden',begin))).status,404);
 }
 assert.equal((await handler(request(PROVIDER_ORIGIN+path,begin,PRODUCT_ORIGIN,'application/jsonx'))).status,415);
 assert.equal(calls,0);
 for(const origin of routingOrigins)assert.equal((await handler(request(origin+path,begin,PRODUCT_ORIGIN,'Application/JSON; charset=utf-8'))).status,200);
 assert.equal(calls,3);
});
test('gateway routing context cannot override fixed outbound provider or cause privileged fetch',async()=>{
 let calls=0;const f=mock.method(globalThis,'fetch',async()=>{calls++;throw Error('must not fetch')});
 try{
  const handler=createEdgeAccountHandler({core,env:{...env(),SUPABASE_URL:'https://another.supabase.co'}});
  const response=await handler(request('http://127.0.0.1:8787/functions/v1/adigunmachinelearning-accounts',begin));
  assert.equal(response.status,503);assert.equal(calls,0);
 }finally{f.mock.restore()}
});
test('actual local fetch rejects privileged redirect and never reaches destination',async()=>{
 let targetHits=0,sourceHits=0;const realFetch=globalThis.fetch;
 const target=createServer((req,res)=>{targetHits++;res.end('{}')});await new Promise(r=>target.listen(0,'127.0.0.1',r));
 const source=createServer((req,res)=>{sourceHits++;res.writeHead(302,{Location:'http://127.0.0.1:'+target.address().port+'/capture'});res.end()});await new Promise(r=>source.listen(0,'127.0.0.1',r));
 const f=mock.method(globalThis,'fetch',async(url,init)=>{
  assert.equal(new URL(url).origin,PROVIDER_ORIGIN);assert.equal(init.redirect,'error');
  // Explicit local transport substitution; no request is sent to fqcb.
  return realFetch('http://127.0.0.1:'+source.address().port+'/redirect',init);
 });
 try{const response=await core.fetch(request(PRODUCT_ORIGIN+'/api/account',begin),env());assert.equal(response.status,503);assert.equal(sourceHits,1);assert.equal(targetHits,0);assert(!JSON.stringify(await response.json()).includes('fixture-public'));}
 finally{f.mock.restore();await Promise.all([new Promise(r=>source.close(r)),new Promise(r=>target.close(r))])}
});
test('SQL acceptance fixture remains pre-proof rollback-only and bootstrap is explicit disposable CI',async()=>{
 const {readFile}=await import('node:fs/promises');const sql=await readFile(new URL('../supabase/tests/adigunmachinelearning_account_isolation.sql',import.meta.url),'utf8');
 assert.match(sql,/^begin;/m);assert.match(sql,/rollback;\s*$/);assert.match(sql,/Fixture requires an unprovisioned product proof table/);assert.match(sql,/set local role anon/);assert.match(sql,/set local role authenticated/);assert.match(sql,/first is null or second is null/);assert.match(sql,/second->>'serverNow' is null/);assert.match(sql,/pg_catalog.jsonb_typeof\(expired\) <> 'object'/);assert.match(sql,/Correct-proof throttle insert\/upsert/);assert.match(sql,/Anon correct-proof wrapper failed to read/);assert.doesNotMatch(sql,/create.*auth\.(?:users|sessions)|insert into auth\./i);
});
