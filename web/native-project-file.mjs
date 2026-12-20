import {encodeProject} from './native-project-codec.mjs?v=4c35f2540893';
import {nativeProjectIO} from './native-project-io.mjs?v=4c35f2540893';
export function saveNativeAnalysisFile(document,{isCurrent,picker=globalThis.showSaveFilePicker,download,beginIO=()=>nativeProjectIO.begin()}={}){
 if(!isCurrent())return Promise.reject(new DOMException('Stale analysis','AbortError'));const text=encodeProject(document),filename=document.name.replace(/[\\/:*?"<>|]/g,'_')+'.adigunml.json';
 if(typeof picker!=='function'){download(new Blob([text],{type:'application/json'}),filename);return Promise.resolve({status:'download-requested'});}
 if(!isCurrent())return Promise.resolve({status:'cancelled'});const finish=beginIO();let choice;try{choice=picker({suggestedName:filename,types:[{description:'AdigunMachineLearning native analysis',accept:{'application/json':['.json']}}]});}catch(error){finish();return error.name==='AbortError'?Promise.resolve({status:'cancelled'}):Promise.reject(error);}
 return (async()=>{let writer;try{const handle=await choice;if(!isCurrent())throw new DOMException('Stale analysis','AbortError');writer=await handle.createWritable();if(!isCurrent())throw new DOMException('Stale analysis','AbortError');await writer.write(text);if(!isCurrent())throw new DOMException('Stale analysis','AbortError');await writer.close();if(!isCurrent())throw new DOMException('Stale analysis','AbortError');return {status:'saved'};}catch(error){try{await writer?.abort?.();}catch{}if(error.name==='AbortError')return {status:'cancelled'};throw error;}finally{finish();}})();
}
