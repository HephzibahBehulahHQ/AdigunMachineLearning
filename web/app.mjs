import {makeDataset,evaluate,csv,challenges} from './lab.mjs';
const $=id=>document.getElementById(id),state={seed:17,points:[],result:null,question:0,answered:new Map()};
const number=value=>Number.isFinite(value)?value.toFixed(3):'—';
const palette=()=>document.documentElement.dataset.theme==='light'?{ink:'#102c39',muted:'#466273',grid:'#ccdde1',cyan:'#00798b',gold:'#8a6500',bg:'#ffffff'}:{ink:'#edf5f6',muted:'#a9bfce',grid:'#24414d',cyan:'#00d9ee',gold:'#e5bf53',bg:'#0b1c28'};
const svgNode=(name,attributes={},text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [key,value]of Object.entries(attributes))node.setAttribute(key,String(value));if(text!==undefined)node.textContent=text;return node;};
function renderPlot(target,points,{residual=false,model=null}={}){
 const svg=$(target),width=residual?1000:760,height=residual?260:400,left=58,right=22,top=23,bottom=45,c=palette();
 svg.replaceChildren(svgNode('title',{},residual?'Residuals against input x':'Synthetic training and held-out observations'),svgNode('desc',{},residual?'Residual equals observed output minus model prediction. The horizontal zero line indicates an exact prediction.':'Cyan points are training observations. Gold points are held-out test observations. The fitted curve is drawn only after fitting.'));
 svg.append(svgNode('rect',{width,height,fill:c.bg,rx:10}));
 let minY,maxY;if(residual){const bound=Math.max(1,...points.map(p=>Math.abs(p.residual)))*1.15;minY=-bound;maxY=bound;}else{const values=points.map(p=>p.y);if(model)for(let i=0;i<=100;i++)values.push(model.predict(i/10));const range=Math.max(...values)-Math.min(...values)||1;minY=Math.min(...values)-range*.1;maxY=Math.max(...values)+range*.1;}
 const sx=x=>left+x/10*(width-left-right),sy=y=>height-bottom-(y-minY)/(maxY-minY)*(height-top-bottom);
 for(let i=0;i<=5;i++){const y=minY+(maxY-minY)*i/5;svg.append(svgNode('line',{x1:left,x2:width-right,y1:sy(y),y2:sy(y),stroke:c.grid}),svgNode('text',{x:left-10,y:sy(y)+4,'text-anchor':'end',fill:c.muted,'font-size':11,'font-family':'system-ui'},y.toFixed(1)));}
 for(let i=0;i<=5;i++){const x=i*2;svg.append(svgNode('line',{x1:sx(x),x2:sx(x),y1:top,y2:height-bottom,stroke:c.grid}),svgNode('text',{x:sx(x),y:height-bottom+22,'text-anchor':'middle',fill:c.muted,'font-size':11,'font-family':'system-ui'},x));}
 if(residual)svg.append(svgNode('line',{x1:left,x2:width-right,y1:sy(0),y2:sy(0),stroke:c.ink,'stroke-dasharray':'5 5','stroke-width':1.5}));
 if(model&&!residual){const d=Array.from({length:101},(_,i)=>(i?'L':'M')+sx(i/10).toFixed(2)+','+sy(model.predict(i/10)).toFixed(2)).join(' ');svg.append(svgNode('path',{d,fill:'none',stroke:c.ink,'stroke-width':2.5}));}
 for(const point of points){const node=svgNode('circle',{cx:sx(point.x),cy:sy(residual?point.residual:point.y),r:residual?3.4:4,fill:point.partition==='train'?c.cyan:c.gold,'fill-opacity':.82,stroke:c.bg,'stroke-width':1});node.append(svgNode('title',{},`Observation ${point.id}, ${point.partition}: x ${number(point.x)}, ${residual?'residual':'y'} ${number(residual?point.residual:point.y)}`));svg.append(node);}
 svg.append(svgNode('text',{x:(left+width-right)/2,y:height-7,'text-anchor':'middle',fill:c.muted,'font-size':12,'font-family':'system-ui'},'Input x'),svgNode('text',{x:15,y:height/2,transform:`rotate(-90 15 ${height/2})`,'text-anchor':'middle',fill:c.muted,'font-size':12,'font-family':'system-ui'},residual?'Residual y − ŷ':'Observed output y'));
}
function table(){const fragment=document.createDocumentFragment();for(const point of state.points){const row=document.createElement('tr');for(const value of [point.id,number(point.x),number(point.y),point.partition]){const cell=document.createElement('td');cell.textContent=value;row.append(cell);}fragment.append(row);}$('data-rows').replaceChildren(fragment);$('row-count').textContent=state.points.length+' rows';}
function generate(){
 state.points=makeDataset({seed:state.seed,count:Number($('count').value),noise:Number($('noise').value),scenario:$('scenario').value,trainPercent:Number($('split').value)});state.result=null;
 $('noise-value').textContent=Number($('noise').value).toFixed(1);$('split-value').textContent=$('split').value+'%';const train=state.points.filter(p=>p.partition==='train').length;$('split-summary').textContent=`${train} training · ${state.points.length-train} held out`;
 $('results').hidden=true;$('residual-section').hidden=true;$('empty-results').hidden=false;$('fit-key').hidden=true;$('plot-state').textContent='/ before fitting';$('plot-caption').textContent='The shuffled split keeps test labels out of the fit. Start by inspecting the pattern.';
 $('step-fit').classList.remove('active');$('step-test').classList.remove('active');renderPlot('plot',state.points);table();$('live-status').textContent='New synthetic observations ready. Fit the training data to evaluate the model.';
}
function fit(){
 try{
  state.result=evaluate(state.points,Number($('degree').value));const r=state.result;
  $('results').hidden=false;$('residual-section').hidden=false;$('empty-results').hidden=true;$('fit-key').hidden=false;$('plot-state').textContent='/ fitted on training only';
  for(const [id,value]of Object.entries({'test-rmse':r.test.rmse,'test-mae':r.test.mae,'train-rmse':r.train.rmse,'train-mae':r.train.mae,'test-rmse-table':r.test.rmse,'test-mae-table':r.test.mae,'baseline-rmse':r.baselineTest.rmse,'baseline-mae':r.baselineTest.mae}))$(id).textContent=number(value);
  $('test-r2').textContent=r.test.r2===null?'Undefined':number(r.test.r2);$('r2-note').textContent=r.test.r2===null?'Constant test target':'1 − SSE / SST';$('train-count').textContent=r.train.count;$('test-count').textContent=r.test.count;$('baseline-count').textContent=r.test.count;
  const coeff=r.model.coefficients;$('model-equation').textContent='ŷ = '+coeff.map((v,i)=>(i?(v<0?' − ':' + '):v<0?'−':'')+Math.abs(v).toFixed(3)+(i===1?'x':i===2?'x²':'')).join('');
  const compared=r.test.rmse<r.baselineTest.rmse?'lower':'equal or higher';let insight=`Test RMSE is ${compared} than the training-mean baseline. `;
  insight+=$('scenario').value==='curved'&&r.model.degree===1?'A straight line cannot represent this curved generator. Try the quadratic model and inspect the residual pattern.':$('scenario').value==='outlier'?'One deliberately shifted observation tests sensitivity to an outlier. Compare both models and generate another split.':'Try more noise, a different sample size or a new sample. A single split is evidence, not a guarantee.';
  $('insight').textContent=insight;$('plot-caption').textContent=`Fitted using ${r.train.count} training observations. ${r.test.count} test labels were kept out of the fit.`;
  $('step-fit').classList.add('active');$('step-test').classList.add('active');renderPlot('plot',state.points,{model:r.model});renderPlot('residual-plot',r.residuals,{residual:true});$('live-status').textContent=`Model fitted. Test RMSE ${number(r.test.rmse)}; training RMSE ${number(r.train.rmse)}.`;
 }catch(error){$('live-status').textContent=error instanceof RangeError?error.message:'This experiment could not be calculated. Reset and try again.';}
}
function download(contents,type,filename){const url=URL.createObjectURL(new Blob([contents],{type})),link=document.createElement('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('live-status').textContent='Export prepared: '+filename;}
function question(){
 const item=challenges[state.question];$('question-position').textContent=`QUESTION ${state.question+1} / ${challenges.length}`;$('question').textContent=item.question;
 // Rotate choice positions so the correct answer is not always first.
 const order=[0,1,2].map((_,i)=>(i+state.question)%3),fragment=document.createDocumentFragment(),chosen=state.answered.get(state.question);
 for(const index of order){const button=document.createElement('button');button.type='button';button.textContent=item.options[index];if(chosen!==undefined&&index===item.answer)button.classList.add('correct');if(chosen===index&&index!==item.answer)button.classList.add('incorrect');button.setAttribute('aria-pressed',String(chosen===index));button.addEventListener('click',()=>{state.answered.set(state.question,index);question();});fragment.append(button);}
 $('answers').replaceChildren(fragment);$('answer-feedback').textContent=chosen===undefined?'Choose an answer to reveal the explanation.':(chosen===item.answer?'Correct. ':'Try the highlighted answer. ')+item.why;$('previous-question').disabled=state.question===0;$('next-question').textContent=state.question===challenges.length-1?'Start again ↻':'Next question →';
}
$('controls').addEventListener('submit',event=>{event.preventDefault();fit();});for(const id of ['scenario','noise','count','split'])$(id).addEventListener('input',generate);
$('degree').addEventListener('change',()=>{if(state.result)fit();});$('new-data').addEventListener('click',()=>{state.seed++;generate();});$('reset').addEventListener('click',()=>{HTMLFormElement.prototype.reset.call($('controls'));state.seed=17;generate();});
$('export-csv').addEventListener('click',()=>download(csv(state.points),'text/csv;charset=utf-8','adigun-synthetic-data.csv'));
$('export-svg').addEventListener('click',()=>download(new XMLSerializer().serializeToString($('plot')),'image/svg+xml;charset=utf-8','adigun-data-lab-chart.svg'));
$('previous-question').addEventListener('click',()=>{state.question=Math.max(0,state.question-1);question();});$('next-question').addEventListener('click',()=>{state.question=(state.question+1)%challenges.length;question();});
function applyTheme(theme){document.documentElement.dataset.theme=theme;$('theme').textContent=theme==='dark'?'☀':'☾';$('theme').setAttribute('aria-label',`Switch to ${theme==='dark'?'light':'dark'} theme`);if(state.points.length){renderPlot('plot',state.points,{model:state.result?.model});if(state.result)renderPlot('residual-plot',state.result.residuals,{residual:true});}}
$('theme').addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme(theme);try{localStorage.setItem('hb-ml-theme',theme);}catch{}});
try{const saved=localStorage.getItem('hb-ml-theme');if(['dark','light'].includes(saved))applyTheme(saved);}catch{}
generate();question();
