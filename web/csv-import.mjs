// Bounded RFC-style CSV parsing in the browser. No network or storage APIs.
const numeric=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
function numericValue(text){const value=text.trim();if(!value||!numeric.test(value))return null;const number=Number(value);return Number.isFinite(number)&&Math.abs(number)<=1e12?number:null;}
export function parseCSV(text,{maxBytes=2_000_000,maxRows=10_000,maxColumns=64,maxField=4096}={}){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>maxBytes)throw new RangeError('Choose a CSV no larger than 2 MB.');
 if(text.includes('\0'))throw new RangeError('Choose a text CSV file, not a binary workbook or database.');
 text=text.replace(/^\uFEFF/,'');const records=[];let row=[],field='',quoted=false,closed=false;
 const addField=()=>{row.push(field);field='';closed=false;if(row.length>maxColumns)throw new RangeError('Use at most 64 columns.');};
 const addRow=()=>{if(row.some(v=>v.trim()!=='')){records.push(row);if(records.length>maxRows+1)throw new RangeError('Use at most 10,000 data rows.');}row=[];};
 for(let i=0;i<text.length;i++){
  const char=text[i];
  if(quoted){if(char==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=char;}
  else if(closed&&char!==','&&char!=='\n'&&char!=='\r'){if(char!==' '&&char!=='\t')throw new RangeError('Unexpected text after a closing CSV quote.');}
  else if(char==='"'){if(field.length)throw new RangeError('A CSV quote must start a field.');quoted=true;}
  else if(char===',')addField();
  else if(char==='\n'||char==='\r'){if(char==='\r'&&text[i+1]==='\n')i++;addField();addRow();}
  else field+=char;
  if(field.length>maxField)throw new RangeError('A CSV field exceeds the 4,096-character limit.');
 }
 if(quoted)throw new RangeError('A CSV quoted field is not closed.');
 if(field.length||row.length||closed){addField();addRow();}
 if(records.length<2)throw new RangeError('Include a header and data rows.');
 const headers=records.shift().map(value=>value.trim());
 if(headers.some(h=>!h||h.length>128)||new Set(headers).size!==headers.length)throw new RangeError('Use unique, nonempty column names of at most 128 characters.');
 if(records.some(values=>values.length!==headers.length))throw new RangeError('Every CSV row must have the same number of columns as its header.');
 return {headers,rows:records};
}
export function numericColumns(parsed){return parsed.headers.map((name,index)=>({name,index})).filter(column=>parsed.rows.every(row=>numericValue(row[column.index])!==null));}
export function splitNumeric(points,trainPercent=70,seed=17){
 if(!Array.isArray(points)||points.length<3||points.length>10_000)throw new RangeError('Use 3–10,000 numeric observations.');
 if(!Number.isInteger(trainPercent)||trainPercent<50||trainPercent>85)throw new RangeError('Training share must be 50–85%.');
 const output=points.map((point,index)=>{if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||Math.abs(point.x)>1e12||Math.abs(point.y)>1e12)throw new RangeError('Selected values must be finite numbers no larger than 10¹² in magnitude.');return{id:index+1,x:point.x,y:point.y,partition:'train'};});
 let state=seed>>>0;const random=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296;},order=output.map((_,i)=>i);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 for(const index of order.slice(Math.floor(output.length*trainPercent/100)))output[index].partition='test';return output;
}
export function selectNumeric(parsed,xColumn,yColumn,{trainPercent=70,seed=17}={}){
 if(!Number.isInteger(xColumn)||!Number.isInteger(yColumn)||xColumn< -1||xColumn>=parsed.headers.length||yColumn<0||yColumn>=parsed.headers.length||xColumn===yColumn)throw new RangeError('Choose two different numeric columns, or use row position for x.');
 const points=parsed.rows.map((row,index)=>{const x=xColumn===-1?index+1:numericValue(row[xColumn]),y=numericValue(row[yColumn]);if(x===null||y===null)throw new RangeError(`Row ${index+2} has a missing or non-numeric selected value.`);return{x,y};});
 return splitNumeric(points,trainPercent,seed);
}
