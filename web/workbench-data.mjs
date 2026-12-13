// Product-owned, bounded local data. No network, evaluation or persistence APIs.
import {parseCSV} from './csv-import.mjs';
import {randomGenerator} from './lab.mjs';
export const DATA_LIMITS=Object.freeze({bytes:2_000_000,rows:2000,columns:32,features:16,field:512});
const decimal=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
export const missing=value=>value===null||value===undefined||(typeof value==='string'&&value.trim()==='');
export function numeric(value){if(missing(value))return null;if(typeof value!=='number'&&(typeof value!=='string'||!decimal.test(value.trim())))throw new RangeError('Selected features must be numeric; categorical encoding is not automatic.');const n=Number(value);if(!Number.isFinite(n)||Math.abs(n)>1e12)throw new RangeError('Use finite numbers with magnitude at most 10¹².');return n;}
function checkedTable(headers,rows){
 if(!Array.isArray(headers)||!headers.length||headers.length>DATA_LIMITS.columns||headers.some(h=>typeof h!=='string'||!h.trim()||h.length>128||['__proto__','constructor','prototype'].includes(h))||new Set(headers).size!==headers.length)throw new RangeError('Use 1–32 unique, nonempty column names of at most128 characters.');
 if(!Array.isArray(rows)||rows.length<8||rows.length>DATA_LIMITS.rows)throw new RangeError('The workbench supports8–2,000 rows. No rows are silently sampled.');
 for(const row of rows){if(!Array.isArray(row)||row.length!==headers.length)throw new RangeError('Every row must have exactly the declared columns.');for(const cell of row)if(cell!==null&&!['number','string','boolean'].includes(typeof cell)||typeof cell==='string'&&cell.length>DATA_LIMITS.field||typeof cell==='number'&&!Number.isFinite(cell))throw new RangeError('Cells must be finite scalar values or null; no nested objects, arrays or fields over512 characters.');}
 return {headers:[...headers],rows:rows.map(r=>[...r]),columns:headers.map((name,index)=>{let numericCount=0,missingCount=0,invalid=0;for(const row of rows){if(missing(row[index]))missingCount++;else{try{numeric(row[index]);numericCount++;}catch{invalid++;}}}return {name,numeric:numericCount>0&&invalid===0,missing:missingCount};})};
}
export function parseLocalDataset(text,format='csv'){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>DATA_LIMITS.bytes)throw new RangeError('Choose a UTF-8 CSV or JSON file no larger than2 MB.');
 if(format==='csv'){try{const p=parseCSV(text,{maxRows:DATA_LIMITS.rows,maxColumns:DATA_LIMITS.columns,maxField:DATA_LIMITS.field});return checkedTable(p.headers,p.rows);}catch(error){throw new RangeError(error.message.replace('10,000','2,000').replace('64 columns','32 columns').replace('4,096','512'));}}
 if(format!=='json')throw new RangeError('Choose CSV or JSON.');let value;try{value=JSON.parse(text.replace(/^\uFEFF/,''));}catch{throw new RangeError('JSON is not valid. Use an array of flat objects, or {"headers":[...],"rows":[[...] ]}.');}
 if(Array.isArray(value)){
  if(!value.length||!value.every(r=>r!==null&&typeof r==='object'&&!Array.isArray(r)))throw new RangeError('JSON rows must be flat objects.');const headers=Object.keys(value[0]);
  if(value.some(row=>Object.keys(row).length!==headers.length||headers.some(key=>!Object.hasOwn(row,key))))throw new RangeError('All JSON objects must have the same columns.');return checkedTable(headers,value.map(row=>headers.map(key=>row[key])));
 }
 if(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===2&&Object.hasOwn(value,'headers')&&Object.hasOwn(value,'rows'))return checkedTable(value.headers,value.rows);
 throw new RangeError('JSON must be an array of flat objects, or an object containing only headers and rows.');
}
export function seededOrder(length,seed){const random=randomGenerator(seed),order=Array.from({length},(_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}return order;}
export function prepareSelection(table,{features,target,task,missingPolicy='reject',trainPercent=70,seed=17}){
 if(!table||!Array.isArray(table.headers)||!Array.isArray(table.rows))throw new RangeError('Load a local table or an example first.');checkedTable(table.headers,table.rows);
 if(!['regression','classification','clustering','projection'].includes(task))throw new RangeError('Choose a supported task.');
 if(!Array.isArray(features)||!features.length||features.length>DATA_LIMITS.features||new Set(features).size!==features.length||features.some(name=>!table.headers.includes(name)))throw new RangeError('Select1–16 distinct numeric features.');
 const supervised=['regression','classification'].includes(task);if(supervised&&(!table.headers.includes(target)||features.includes(target)))throw new RangeError('Choose a target distinct from every selected feature.');
 if(!['reject','drop','median'].includes(missingPolicy))throw new RangeError('Choose an explicit missing-value policy.');if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw new RangeError('Seed must be an integer from0 to4294967295.');
 if(!Number.isInteger(trainPercent)||trainPercent<50||trainPercent>85)throw new RangeError('Use a training share of50–85%.');
 const indexes=features.map(name=>table.headers.indexOf(name)),targetIndex=supervised?table.headers.indexOf(target):-1,rows=[];let dropped=0,imputedCells=0;
 for(let index=0;index<table.rows.length;index++){
  const raw=table.rows[index],values=indexes.map(column=>numeric(raw[column])),targetMissing=supervised&&missing(raw[targetIndex]);
  if((values.includes(null)||targetMissing)&&missingPolicy==='drop'){dropped++;continue;}
  if(targetMissing)throw new RangeError(`Row${index+1} has no target. Targets are never imputed; choose complete-case removal or repair the file.`);
  if(values.includes(null)&&missingPolicy==='reject')throw new RangeError(`Row${index+1} has a missing feature. Choose an explicit missing-value policy.`);
  imputedCells+=values.filter(v=>v===null).length;
  let y=null;if(task==='regression')y=numeric(raw[targetIndex]);else if(task==='classification'){y=String(raw[targetIndex]).trim();if(!y||y.length>80)throw new RangeError('Class labels must contain1–80 characters.');}
  rows.push({id:index+1,values,target:y});
 }
 if(rows.length<8)throw new RangeError('At least8 usable rows must remain after missing-value removal.');
 let trainIndexes=[],testIndexes=[],classes=[];
 if(supervised){
  if(task==='classification'){
   classes=[...new Set(rows.map(r=>r.target))].sort();if(classes.length<2||classes.length>12)throw new RangeError('Classification supports2–12 classes, each with at least3 rows.');
   const random=randomGenerator(seed);
   for(const label of classes){const group=rows.map((r,i)=>r.target===label?i:-1).filter(i=>i>=0);if(group.length<3)throw new RangeError(`Every class needs at least3 rows for stratified training and testing.`);for(let i=group.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[group[i],group[j]]=[group[j],group[i]];}const n=Math.max(1,Math.min(group.length-1,Math.floor(group.length*trainPercent/100)));trainIndexes.push(...group.slice(0,n));testIndexes.push(...group.slice(n));}
  }else{const order=seededOrder(rows.length,seed),n=Math.floor(rows.length*trainPercent/100);trainIndexes=order.slice(0,n);testIndexes=order.slice(n);}
 }else trainIndexes=rows.map((_,i)=>i);
 return {rows,features:[...features],target:supervised?target:null,task,classes,trainIndexes,testIndexes,seed,trainPercent,missingPolicy,droppedRows:dropped,imputedCells,sourceRows:table.rows.length};
}
const median=values=>{const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;};
export function fitPreprocessor(matrix){
 if(!matrix.length)throw new RangeError('Training rows cannot be empty.');const p=matrix[0].length,medians=[],means=[],scales=[],constant=[];
 for(let j=0;j<p;j++){
  const present=matrix.map(r=>r[j]).filter(v=>v!==null);if(!present.length)throw new RangeError(`Feature${j+1} is entirely missing in training data. No median can be learned.`);const m=median(present);medians.push(m);let mean=0,m2=0,n=0;
  for(const row of matrix){const x=row[j]??m;n++;const delta=x-mean;mean+=delta/n;m2+=delta*(x-mean);}const sd=Math.sqrt(Math.max(0,m2/n));means.push(mean);scales.push(sd>0?sd:1);if(sd===0)constant.push(j);
 }
 return {medians,means,scales,constantFeatures:constant};
}
export function transform(matrix,preprocessor){return matrix.map(row=>{if(row.length!==preprocessor.means.length)throw new RangeError('Prediction feature count differs from training.');return row.map((value,j)=>{const n=numeric(value)??preprocessor.medians[j],out=(n-preprocessor.means[j])/preprocessor.scales[j];if(!Number.isFinite(out))throw new RangeError('Feature scaling overflowed. Inspect the selected values.');return out;});});}
export function exportCSV(headers,rows){const quote=value=>{let s=value===null||value===undefined?'':String(value);if(/^(?:[\u0000-\u0020]*[=+\-@]|[\t\r\n])/.test(s)&&typeof value!=='number')s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;};return [headers,...rows].map(row=>row.map(quote).join(',')).join('\n')+'\n';}
