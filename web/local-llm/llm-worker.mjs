import {LOCAL_LLM_MODELS} from './llm-model-registry.mjs';
let generator=null,runtime=null,busy=false,model=null;
const send=(type,id,extra={})=>postMessage({type,id,...extra});
const problem=(code,message)=>Object.assign(new Error(message),{code});
self.onmessage=async({data})=>{
 if(!data||typeof data.id!=='string'||!['load','generate'].includes(data.type))return;
 const id=data.id;if(busy){send('error',id,{error:'The local model is busy.'});return;}busy=true;
 try{
  if(data.type==='load'){
   if(generator)throw Error('Unload before loading another model.');
   model=LOCAL_LLM_MODELS.find(item=>item.id===data.model);if(!model)throw Error('Unknown local model.');
   runtime=await import('./runtime/transformers.min.js');
   runtime.env.allowLocalModels=false;runtime.env.allowRemoteModels=true;runtime.env.useBrowserCache=false;
   runtime.env.backends.onnx.wasm.numThreads=1;runtime.env.backends.onnx.wasm.proxy=false;
   runtime.env.backends.onnx.wasm.wasmPaths=new URL('./runtime/',import.meta.url).href;
   const started=performance.now();
   generator=await runtime.pipeline('text-generation',model.repository,{revision:model.revision,device:'wasm',dtype:model.dtype,
    progress_callback:progress=>send('progress',id,{status:progress.status,file:progress.file??null,loaded:progress.loaded??null,total:progress.total??null})});
   send('ready',id,{model:model.id,device:'WASM CPU',loadMs:Math.round(performance.now()-started),cacheEnabled:false});
  }else{
   if(!generator||!runtime||!model)throw Error('Load the model first.');
   if(typeof data.prompt!=='string'||!data.prompt.trim()||data.prompt.length>2048)throw problem('INVALID_INPUT','Use 1–2048 characters.');
   const maxNewTokens=data.maxNewTokens??16;if(![8,16,32,64].includes(maxNewTokens))throw problem('INVALID_TOKEN_LIMIT','Choose 8, 16, 32 or 64 output tokens.');
   const messages=[{role:'system',content:'You are a small local language model. Answer briefly and honestly.'},{role:'user',content:data.prompt.trim()}];
   const prompt=generator.tokenizer.apply_chat_template(messages,{tokenize:false,add_generation_prompt:true});
   const inputs=generator.tokenizer(prompt);
   const inputTokens=inputs.input_ids.dims[1];if(inputTokens>model.maxInputTokens)throw problem('INPUT_TOO_LONG','Shorten the prompt: the limit is 256 tokens including the chat instructions.');
   const started=performance.now();
   const streamer=new runtime.TextStreamer(generator.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:text=>send('token',id,{text})});
   const output=await generator.model.generate({...inputs,max_new_tokens:maxNewTokens,do_sample:false,streamer});
   const tokens=output.tolist()[0].slice(inputTokens),text=generator.tokenizer.decode(tokens,{skip_special_tokens:true});
   if(!text.trim())throw Error('The model produced no readable output.');
   send('complete',id,{text,model:model.id,inputTokens,outputTokens:tokens.length,elapsedMs:Math.round(performance.now()-started),device:'WASM CPU',localInference:true});
  }
 }catch(error){send('error',id,{code:error?.code??(data.type==='load'?'MODEL_LOAD_FAILED':'GENERATION_FAILED'),error:String(error?.message??'Local model failed.').slice(0,600)});}
 finally{busy=false;}
};
