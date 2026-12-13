import {LOCAL_LLM_MODELS} from './llm-model-registry.mjs';
const limits=new Set([8,16,32,64]);
const files=new Set(['config.json','generation_config.json','tokenizer_config.json','tokenizer.json','onnx/model_quantized.onnx']);
const noOp=()=>{};
export function createLocalLLMClient({onState=noOp,onProgress=noOp,onToken=noOp,workerFactory=(url,options)=>new Worker(url,options)}={}){
 let worker=null,epoch=0,sequence=0,active=null,status='unloaded',modelId=null,disposed=false;
 const snapshot=()=>Object.freeze({status,modelId,busy:active!==null});
 const emit=(callback,value)=>{try{callback(value);}catch{/* Consumer rendering must not retain an orphan model request. */}};
 function publish(next){status=next;emit(onState,snapshot());}
 function abort(reason='Cancelled',next='unloaded'){
  epoch++;const old=worker;worker=null;modelId=null;
  const pending=active;active=null;old?.terminate();
  publish(next);pending?.reject(reason instanceof Error?reason:new DOMException(reason,'AbortError'));
 }
 function finish(data){const pending=active,finishedEpoch=epoch;active=null;publish('ready');if(disposed||epoch!==finishedEpoch)pending.reject(new DOMException('The model session changed.','AbortError'));else pending.resolve(data);}
 function attach(){
  const owned=workerFactory(new URL('./llm-worker.mjs',import.meta.url),{type:'module'}),ownedEpoch=++epoch;
  worker=owned;
  owned.onmessage=({data})=>{
   if(disposed||owned!==worker||ownedEpoch!==epoch||!active||data?.id!==active.id)return;
   if(data.type==='progress'&&active.type==='load'){
    const progress={status:['initiate','download','progress','done','ready'].includes(data.status)?data.status:'loading',file:files.has(data.file)?data.file:null,
     loaded:Number.isFinite(data.loaded)&&data.loaded>=0?data.loaded:null,total:Number.isFinite(data.total)&&data.total>0?data.total:null};
    emit(onProgress,Object.freeze(progress));return;
   }
   if(data.type==='token'&&active.type==='generate'){
    if(typeof data.text!=='string'||active.streamed+data.text.length>8192){abort(new Error('Invalid local model output.'),'error');return;}
    active.streamed+=data.text.length;emit(onToken,data.text);return;
   }
   if(data.type==='ready'&&active.type==='load'){
    if(data.model!==modelId||data.device!=='WASM CPU'||data.cacheEnabled!==false){abort(new Error('Invalid local model readiness response.'),'error');return;}
    finish(Object.freeze({modelId,device:'WASM CPU',loadMs:Number.isFinite(data.loadMs)?data.loadMs:null,cacheEnabled:false}));return;
   }
   if(data.type==='complete'&&active.type==='generate'){
    if(data.model!==modelId||data.localInference!==true||data.device!=='WASM CPU'||typeof data.text!=='string'||!data.text.trim()||data.text.length>8192||
     !Number.isSafeInteger(data.inputTokens)||data.inputTokens<1||data.inputTokens>256||!Number.isSafeInteger(data.outputTokens)||data.outputTokens<1||data.outputTokens>active.maxNewTokens||!Number.isFinite(data.elapsedMs)||data.elapsedMs<0){abort(new Error('Invalid local model generation response.'),'error');return;}
    finish(Object.freeze({modelId,text:data.text,inputTokens:data.inputTokens,outputTokens:data.outputTokens,elapsedMs:data.elapsedMs,device:'WASM CPU',localInference:true}));return;
   }
   if(data.type==='error'){
    const message=typeof data.error==='string'?data.error.slice(0,600):'The local model could not finish.';
    if(active.type==='generate'&&['INVALID_INPUT','INVALID_TOKEN_LIMIT','INPUT_TOO_LONG'].includes(data.code)){
     const pending=active;active=null;publish('ready');pending.reject(new Error(message));
    }else abort(new Error(message),'error');
    return;
   }
   abort(new Error('Unexpected local model response.'),'error');
  };
  owned.onerror=()=>{if(!disposed&&owned===worker&&ownedEpoch===epoch)abort(new Error('The local model worker stopped. Reload it to retry.'),'error');};
 }
 function request(type,payload){
  const id=String(++sequence);
  return new Promise((resolve,reject)=>{
   const owned=worker,startedEpoch=epoch;active={id,type,resolve,reject,streamed:0,maxNewTokens:payload.maxNewTokens};
   publish(type==='load'?'loading':'generating');
   if(owned!==worker||startedEpoch!==epoch||active?.id!==id)return;
   try{owned.postMessage({type,id,...payload});}catch{abort(new Error('Could not start the local model request.'),'error');}
  });
 }
 return Object.freeze({
  get models(){return LOCAL_LLM_MODELS;},get state(){return snapshot();},
  async load(id=LOCAL_LLM_MODELS[0].id){
   if(disposed)throw Error('Local model controller is disposed.');
   if(!LOCAL_LLM_MODELS.some(model=>model.id===id))throw Error('Unknown local model.');
   if(worker||active)abort('Replaced by a new model load.');
   modelId=id;
   try{attach();}catch{modelId=null;publish('error');throw Error('This browser could not create the local model worker.');}
   return request('load',{model:id});
  },
  async generate(prompt,{maxNewTokens=16}={}){
   if(disposed)throw Error('Local model controller is disposed.');
   if(status!=='ready'||!worker||active)throw Error('Load the model and wait until it is ready.');
   if(typeof prompt!=='string'||!prompt.trim()||prompt.length>2048)throw Error('Use 1–2048 characters.');
   if(!limits.has(maxNewTokens))throw Error('Choose 8, 16, 32 or 64 output tokens.');
   return request('generate',{prompt:prompt.trim(),maxNewTokens});
  },
  cancel(){if(!disposed)abort('Cancelled.');},
  unload(){if(!disposed)abort('Unloaded.');},
  dispose(){if(!disposed){disposed=true;abort('Disposed.','disposed');}}
 });
}
