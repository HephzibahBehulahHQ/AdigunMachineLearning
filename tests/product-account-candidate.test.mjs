import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import core from '../supabase/functions/adigunmachinelearning-accounts/account-core.mjs';
import {createEdgeAccountHandler,PRODUCT_ORIGIN} from '../supabase/functions/adigunmachinelearning-accounts/edge-transport.mjs';
import {productServerEnvironment} from '../supabase/functions/adigunmachinelearning-accounts/provider-adapter.mjs';
const base='https://fqcbfnktdvqojyezxeis.supabase.co';
const endpoint=base+'/functions/v1/adigunmachinelearning-accounts';
const read=path=>fs.readFile(new URL('../'+path,import.meta.url),'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
const post=(handler,body)=>handler(new Request(endpoint,{method:'POST',headers:{Origin:PRODUCT_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify(body)}));
test('hardened core, opaque transport and unchanged SQL preserve exact reviewed product-owned source',async()=>{
 for(const [path,expected]of [
 ['supabase/functions/adigunmachinelearning-accounts/account-core.mjs','fc0e21a6b55d0bcec69ac661dc7d88637e7f84fd3b88bb7575e8878b7e939b6e'],
 ['supabase/functions/adigunmachinelearning-accounts/edge-transport.mjs','66b276df28e74757d72535c3c156b38a30c6d3c9cc438a7c0a7b68d6dea5f5a5'],
 ['supabase/migrations/20261213000300_adigunmachinelearning_product_accounts.sql','6c863141501c058011fe27245e71e43337a1a0dadc7b18bdf6855bcea7993f2c']])
  assert.equal(hash((await read(path)).replaceAll('adigunmachinelearning','adigunoscilloscope')),expected);
});
test('migration has only seven exact ML public RPCs and private ACL/immutable first-entry API boundaries',async()=>{
 const sql=await read('supabase/migrations/20261213000300_adigunmachinelearning_product_accounts.sql');
 const names=[...sql.matchAll(/create(?: or replace)? function public\.([a-z_]+)\(/g)].map(x=>x[1]);
 assert.deepEqual([...new Set(names)].sort(),['account_rate_limit','activate_product_account','check_product_password','guest_trial_status','has_verified_product_session','reset_product_password','verify_product_session'].map(s=>'adigunmachinelearning_'+s).sort());
 assert.doesNotMatch(sql,/(?:create|alter|drop)\s+(?:schema|table|function)\s+(?:auth|extensions|adigunsps|adigunoscilloscope_private|adiguncabinlighting_private)[.\s]/i);
 assert.match(sql,/expires_ms bigint generated always as \(started_ms \+ 240000\) stored/);
 assert.match(sql,/values\(installation_key,current_ms\) on conflict do nothing/);
 assert.doesNotMatch(sql,/(?:update|delete from|truncate)\s+adigunmachinelearning_private\.guest_trials/i);
 for(const table of['product_accounts','verified_sessions','account_worker_key','guest_trials','account_rate_buckets'])assert.match(sql,new RegExp('alter table adigunmachinelearning_private\\.'+table+' enable row level security'));
 assert.match(sql,/set search_path = ''/);assert.match(sql,/proof_hash = pg_catalog\.sha256/);assert.match(sql,/factor->>'method' = 'otp'/);
 // These are DDL source guards, not a claim that SQL has executed in PostgreSQL/fqcb.
});
test('real core plus fqcb adapter uses DB clock, exact ML RPCs/proof and immutable restoration without cookie transport',async()=>{
 const secret='a'.repeat(72),proof='b'.repeat(72),calls=[],leases=new Map();let dbNow=1800000000000;
 const env=productServerEnvironment({providerURL:base,publicKey:'synthetic-publishable',accountSecret:secret,workerProof:proof,fetcher:async(url,init)=>{
  assert.equal(new URL(url).origin,base);assert.equal(init.redirect,'error');assert.equal(init.headers['Content-Profile'],'public');assert.equal(init.headers.Authorization,undefined);const body=JSON.parse(init.body);assert.equal(body.worker_proof,proof);calls.push({url,body});
  if(url.endsWith('/adigunmachinelearning_account_rate_limit'))return Response.json(true);
  assert(url.endsWith('/adigunmachinelearning_guest_trial_status'));assert.match(body.installation_key,/^[a-f0-9]{64}$/);
  if(body.allow_start&&!leases.has(body.installation_key))leases.set(body.installation_key,{startedAt:dbNow,expiresAt:dbNow+240000});
  return Response.json(leases.has(body.installation_key)?{...leases.get(body.installation_key),serverNow:dbNow}:null);
 }});
 const handler=createEdgeAccountHandler({core,env}),clock=mock.method(Date,'now',()=>1);
 try{
  const first=await post(handler,{step:'guest',allowStart:true,installationId:'ffb7a09c-afbe-4c09-9bad-40dc2159e8ee'});const a=await first.json();assert.equal(a.startedAt,dbNow);assert.equal(a.remainingMs,240000);assert.equal(first.headers.has('Set-Cookie'),false);
  dbNow+=245000;const expired=await post(handler,{step:'guest',allowStart:true,tickets:{trial:a.ticketUpdates.trial}});const b=await expired.json();assert.equal(b.remainingMs,0);assert.equal(b.expiresAt,a.expiresAt);assert.equal(leases.size,1);
  assert.deepEqual(calls.map(x=>new URL(x.url).pathname),['/rest/v1/rpc/adigunmachinelearning_account_rate_limit','/rest/v1/rpc/adigunmachinelearning_guest_trial_status','/rest/v1/rpc/adigunmachinelearning_account_rate_limit','/rest/v1/rpc/adigunmachinelearning_guest_trial_status']);
  const publicJSON=JSON.stringify([a,b]);for(const value of[secret,proof,'synthetic-publishable'])assert(!publicJSON.includes(value));
 }finally{clock.mock.restore()}
});
test('provider failures cannot expose server data or mint an offline lease',async()=>{
 const env=productServerEnvironment({providerURL:base,publicKey:'synthetic-public',accountSecret:'a'.repeat(72),workerProof:'b'.repeat(72),fetcher:async()=>{throw Error('private-provider-error')}});
 const r=await post(createEdgeAccountHandler({core,env}),{step:'guest',allowStart:true,installationId:'ffb7a09c-afbe-4c09-9bad-40dc2159e8ee'});assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'account-unavailable',ticketUpdates:{}});
});
test('server entrypoint keeps independent ML secrets and backend assets private with exact approved frontend endpoint',async()=>{
 const entry=await read('supabase/functions/adigunmachinelearning-accounts/index.ts'),config=await read('supabase/config.toml');
 assert.match(entry,/ADIGUNMACHINELEARNING_ACCOUNT_SECRET/);assert.match(entry,/ADIGUNMACHINELEARNING_ACCOUNT_RPC_PROOF/);assert.match(entry,/SUPABASE_ANON_KEY/);assert.doesNotMatch(entry,/SERVICE_ROLE|ADIGUNOSCILLOSCOPE|vncko/);
 assert.match(config,/project_id = "fqcbfnktdvqojyezxeis"/);assert.match(config,/functions\.adigunmachinelearning-accounts/);assert.match(config,/verify_jwt = false/);
 const html=await read('web/index.html'),build=await read('scripts/build.mjs');
 assert.match(html,/https:\/\/fqcbfnktdvqojyezxeis\.supabase\.co\/functions\/v1\/adigunmachinelearning-accounts/);
 assert.doesNotMatch(html.replaceAll('https://fqcbfnktdvqojyezxeis.supabase.co/functions/v1/adigunmachinelearning-accounts',''),/supabase|functions\/v1/);
 assert.doesNotMatch(html,/account-core|edge-transport|provider-adapter|ACCOUNT_SECRET|ACCOUNT_RPC_PROOF/);
 assert.doesNotMatch(build,/account-core|edge-transport|provider-adapter|supabase\/functions|supabase\/migrations|SUPABASE_ANON_KEY|ACCOUNT_SECRET|ACCOUNT_RPC_PROOF/);
});

test("historical canonical backend bytes remain recorded independently of hardening",async()=>{
 for(const [name,expected]of [["account-core.mjs","c745232a47b0750fe118c372b1a4bf676d549a76cf8dd53204042b3e801f8bf8"],["edge-transport.mjs","2c164b5042b0860a0ccbb661858783ddd78d84ebb967db055e9c6ae0210dd230"]])assert.equal(hash((await read("tests/product-account-original-"+name+".txt")).replaceAll("adigunmachinelearning","adigunoscilloscope")),expected);
});
