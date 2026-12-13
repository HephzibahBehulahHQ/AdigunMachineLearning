import {runWorkbench} from './workbench-run.mjs';
let current=null;
self.onmessage=async({data})=>{
 const {id,type}=data??{};
 try{
  if(type==='run'){
   current=null;const run=runWorkbench(data.table,data.configuration,(stage,completed,total)=>self.postMessage({id,type:'progress',stage,completed,total}));
   const bytes=new TextEncoder().encode(JSON.stringify({features:run.result.features,target:run.result.target,rows:run.selection.rows}));
   const hash=await crypto.subtle.digest('SHA-256',bytes);run.result.datasetSHA256=[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('');current=run;self.postMessage({id,type:'result',result:run.result});
  }else if(type==='predict'){
   if(!current)throw new RangeError('Train a model before predicting new rows.');self.postMessage({id,type:'prediction',predictions:current.predict(data.rows)});
  }else throw new RangeError('Unsupported local worker operation.');
 }catch(error){self.postMessage({id,type:'error',message:error instanceof RangeError?error.message:'This local calculation failed. Inspect the selected data and model configuration.'});}
};
