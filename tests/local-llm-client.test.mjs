// Controller fixtures only. These do not replace the real browser inference proofs.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLocalLLMClient} from '../web/local-llm/llm-client.mjs';
const MODEL='smollm2-135m-q8';
class WorkerFixture{
 messages=[];terminated=false;
 postMessage(value){this.messages.push(value);}
 terminate(){this.terminated=true;}
 emit(value){this.onmessage?.({data:value});}
 last(){return this.messages.at(-1);}
 ready(){this.emit({type:'ready',id:this.last().id,model:MODEL,device:'WASM CPU',cacheEnabled:false,loadMs:7});}
 complete(extra={}){this.emit({type:'complete',id:this.last().id,model:MODEL,text:'Actual outputs use the real model.',inputTokens:20,outputTokens:8,elapsedMs:10,device:'WASM CPU',localInference:true,...extra});}
}
function fixture(callbacks={}){
 const workers=[],states=[];const client=createLocalLLMClient({...callbacks,onState:value=>{states.push(value);callbacks.onState?.(value);},workerFactory:(url,options)=>{assert.ok(url.pathname.endsWith('/llm-worker.mjs'));assert.deepEqual(options,{type:'module'});const worker=new WorkerFixture();workers.push(worker);return worker;}});
 return {client,workers,states,async ready(){const pending=client.load();workers.at(-1).ready();await pending;return workers.at(-1);}};
}
test('construction is inert and model download requires explicit load',async()=>{
 const f=fixture();assert.equal(f.workers.length,0);assert.equal(f.client.state.status,'unloaded');await assert.rejects(f.client.generate('Question'),/Load the model/);await assert.rejects(f.client.load('unapproved-model'),/Unknown/);assert.equal(f.workers.length,0);
});
test('load stays busy until matching real-worker readiness metadata is received',async()=>{
 const f=fixture(),pending=f.client.load();assert.equal(f.client.state.status,'loading');assert.equal(f.client.state.busy,true);f.workers[0].ready();const result=await pending;assert.equal(result.modelId,MODEL);assert.equal(result.cacheEnabled,false);assert.equal(f.client.state.status,'ready');assert.equal(f.client.state.busy,false);assert.ok(Object.isFrozen(f.client.state));
});
test('progress callback excludes arbitrary file URLs and invalid size fields',async()=>{
 const progress=[],f=fixture({onProgress:value=>progress.push(value)}),pending=f.client.load(),worker=f.workers[0];worker.emit({type:'progress',id:worker.last().id,status:'progress',file:'https://private.example/?token=EXCLUDED',loaded:-1,total:Infinity});assert.deepEqual(progress[0],{status:'progress',file:null,loaded:null,total:null});worker.ready();await pending;
});
test('prompt and output-token bounds fail before posting to loaded worker',async()=>{
 const f=fixture(),worker=await f.ready();
 for(const [prompt,options]of [['',{}],['x'.repeat(2049),{}],['Question',{maxNewTokens:128}],['Question',{maxNewTokens:'16'}]])await assert.rejects(f.client.generate(prompt,options));
 assert.equal(worker.messages.length,1);assert.equal(f.client.state.status,'ready');
});
test('generation is explicit, bounded and exposes streamed text as text only',async()=>{
 const streamed=[],f=fixture({onToken:text=>streamed.push(text)}),worker=await f.ready();const pending=f.client.generate('Explain the selected result',{maxNewTokens:8});assert.deepEqual(worker.last(),{type:'generate',id:'2',prompt:'Explain the selected result',maxNewTokens:8});worker.emit({type:'token',id:'2',text:'<b>text, not HTML</b>'});assert.deepEqual(streamed,['<b>text, not HTML</b>']);worker.complete();const result=await pending;assert.equal(result.localInference,true);assert.equal(result.outputTokens,8);assert.equal(f.client.state.status,'ready');
});
test('concurrent generation is refused without replacing active work',async()=>{
 const f=fixture(),worker=await f.ready(),pending=f.client.generate('First');await assert.rejects(f.client.generate('Second'),/wait until/);assert.equal(worker.messages.length,2);worker.complete();await pending;
});
test('same-worker stale or unknown request IDs cannot alter current generation',async()=>{
 const f=fixture(),worker=await f.ready(),pending=f.client.generate('Question');worker.emit({type:'ready',id:'1',model:MODEL,device:'WASM CPU',cacheEnabled:false});worker.emit({type:'complete',id:'wrong',text:'EXCLUDED'});assert.equal(f.client.state.status,'generating');worker.complete();await pending;
});
test('cancel rejects active load, terminates worker and ignores late old-session readiness',async()=>{
 const f=fixture(),oldPending=f.client.load(),old=f.workers[0];f.client.cancel();await assert.rejects(oldPending,{name:'AbortError'});assert.equal(old.terminated,true);const nextPending=f.client.load();old.ready();assert.equal(f.client.state.status,'loading');f.workers[1].ready();await nextPending;assert.equal(f.client.state.status,'ready');
});
test('new load replaces busy generation and old tokens/results cannot leak into new session',async()=>{
 const streamed=[],f=fixture({onToken:text=>streamed.push(text)}),old=await f.ready(),oldPending=f.client.generate('Old prompt'),nextPending=f.client.load();await assert.rejects(oldPending,{name:'AbortError'});old.emit({type:'token',id:'2',text:'EXCLUDED'});old.complete();assert.deepEqual(streamed,[]);f.workers[1].ready();await nextPending;
});
test('invalid completion metadata fails closed and terminates model',async()=>{
 for(const extra of [{outputTokens:65},{model:'other'},{localInference:false},{inputTokens:257},{text:''}]){const f=fixture(),worker=await f.ready(),pending=f.client.generate('Question');worker.complete(extra);await assert.rejects(pending,/Invalid local model/);assert.equal(worker.terminated,true);assert.equal(f.client.state.status,'error');}
});
test('oversized token stream fails closed without passing unsafe output to consumer',async()=>{
 const streamed=[],f=fixture({onToken:text=>streamed.push(text)}),worker=await f.ready(),pending=f.client.generate('Question');worker.emit({type:'token',id:'2',text:'x'.repeat(8193)});await assert.rejects(pending,/Invalid/);assert.deepEqual(streamed,[]);assert.equal(worker.terminated,true);
});
test('tokenized input-too-long keeps existing model ready rather than silently truncating metrics',async()=>{
 const f=fixture(),worker=await f.ready(),pending=f.client.generate('A prompt within character limit');worker.emit({type:'error',id:'2',code:'INPUT_TOO_LONG',error:'The limit is 256 tokens.'});await assert.rejects(pending,/256 tokens/);assert.equal(worker.terminated,false);assert.equal(f.client.state.status,'ready');const retry=f.client.generate('Shorter');worker.complete();await retry;
});
test('runtime worker failure rejects active request and releases the model',async()=>{
 const f=fixture(),worker=await f.ready(),pending=f.client.generate('Question');worker.onerror({message:'EXCLUDED_INTERNAL_ERROR'});await assert.rejects(pending,/worker stopped/);assert.equal(worker.terminated,true);assert.equal(f.client.state.status,'error');
});
test('unload and dispose release workers; disposed controller cannot restart',async()=>{
 const f=fixture(),worker=await f.ready();f.client.unload();assert.equal(worker.terminated,true);assert.equal(f.client.state.status,'unloaded');const next=await f.ready();f.client.dispose();assert.equal(next.terminated,true);assert.equal(f.client.state.status,'disposed');next.ready();assert.equal(f.client.state.status,'disposed');await assert.rejects(f.client.load(),/disposed/);
});
test('incorrect model/device/cache readiness fails without granting ready state',async()=>{
 for(const extra of [{model:'other'},{device:'API'},{cacheEnabled:true}]){const f=fixture(),pending=f.client.load(),worker=f.workers[0];worker.emit({type:'ready',id:'1',model:MODEL,device:'WASM CPU',cacheEnabled:false,...extra});await assert.rejects(pending,/Invalid/);assert.equal(worker.terminated,true);assert.equal(f.client.state.status,'error');}
});
test('postMessage failure does not orphan a request or leave busy state',async()=>{
 const client=createLocalLLMClient({workerFactory:()=>({postMessage(){throw Error('EXCLUDED');},terminate(){}})});await assert.rejects(client.load(),/Could not start/);assert.equal(client.state.status,'error');assert.equal(client.state.busy,false);
});

test('consumer cancellation during loading callback cannot post to a terminated worker',async()=>{
 let client,worker;client=createLocalLLMClient({onState:s=>{if(s.status==='loading')client.cancel();},workerFactory:()=>worker=new WorkerFixture()});await assert.rejects(client.load(),{name:'AbortError'});assert.equal(worker.messages.length,0);assert.equal(worker.terminated,true);assert.equal(client.state.status,'unloaded');
});
test('consumer unload during ready callback invalidates the just-completed load promise',async()=>{
 let client,worker;client=createLocalLLMClient({onState:s=>{if(s.status==='ready')client.unload();},workerFactory:()=>worker=new WorkerFixture()});const pending=client.load();worker.ready();await assert.rejects(pending,{name:'AbortError'});assert.equal(client.state.status,'unloaded');assert.equal(worker.terminated,true);
});
