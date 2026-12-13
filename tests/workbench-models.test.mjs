import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLocalDataset,prepareSelection,fitPreprocessor,transform,exportCSV} from '../web/workbench-data.mjs';
import {MODEL_REGISTRY,fitEstimator} from '../web/workbench-models.mjs';
import {runWorkbench,regressionMetrics,classificationMetrics} from '../web/workbench-run.mjs';
const table=rows=>({headers:Object.keys(rows[0]),rows:rows.map(r=>Object.values(r))});
const configuration=(modelId,task,features,target=null,options={})=>({modelId,task,features,target,options,seed:27,trainPercent:70,missingPolicy:'reject'});
const close=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);
const line=table(Array.from({length:100},(_,i)=>({x:i-50,z:Math.sin(i),y:7+3*(i-50)-2*Math.sin(i)})));
const classification=table(Array.from({length:160},(_,i)=>({a:(i%40)-20,b:Math.floor(i/40),label:i%40>=20?'right':'left'})));

test('CSV quotes/newlines and JSON flat records produce actual local tables; malformed and oversized data refuse',()=>{
 const csv='x,y,label\r\n'+Array.from({length:8},(_,i)=>`${i},${i*2},"row, ${i}"`).join('\r\n');const parsed=parseLocalDataset(csv);assert.equal(parsed.rows[3][2],'row, 3');assert.equal(parsed.columns[0].numeric,true);assert.equal(parsed.columns[2].numeric,false);
 const records=Array.from({length:8},(_,i)=>({x:i,y:2*i,label:'A'}));assert.deepEqual(parseLocalDataset(JSON.stringify(records),'json').rows,records.map(Object.values));assert.equal(parseLocalDataset(JSON.stringify({headers:['x','y'],rows:records.map(r=>[r.x,r.y])}),'json').rows.length,8);
 for(const [text,format]of [['x,x\n1,2','csv'],['x,y\n"oops,2','csv'],[JSON.stringify([{x:{nested:1}}]),'json'],[JSON.stringify(Array.from({length:8},(_,i)=>i?{x:i,y:1}:{x:1})),'json'],['x'.repeat(2_000_001),'csv'],[JSON.stringify(Array.from({length:2001},()=>({x:1,y:2}))),'json']])assert.throws(()=>parseLocalDataset(text,format),RangeError);
});
test('explicit missing policies preserve row identity and train-only medians/scales',()=>{
 const source=table(Array.from({length:20},(_,i)=>({x:i===4?null:i,y:i*2}))),base=configuration('linear','regression',['x'],'y');assert.throws(()=>prepareSelection(source,base),/missing feature/);
 const dropped=prepareSelection(source,{...base,missingPolicy:'drop'});assert.equal(dropped.droppedRows,1);assert(!dropped.rows.some(r=>r.id===5));
 const selected=prepareSelection(source,{...base,missingPolicy:'median'}),training=selected.trainIndexes.map(i=>selected.rows[i].values),proc=fitPreprocessor(training);const actual=training.map(r=>r[0]).filter(v=>v!==null).sort((a,b)=>a-b),mid=Math.floor(actual.length/2);close(proc.medians[0],actual.length%2?actual[mid]:(actual[mid-1]+actual[mid])/2);
 assert.deepEqual(transform([[null]],proc),transform([[proc.medians[0]]],proc));assert.throws(()=>fitPreprocessor([[null],[null]]),/entirely missing/);
});
test('Householder QR recovers multivariate coefficients; large offsets stay finite; held-out targets do not alter fit or preprocessing',()=>{
 const config=configuration('linear','regression',['x','z'],'y'),before=runWorkbench(line,config),testIDs=new Set(before.selection.testIndexes);assert(before.result.metrics.test.rmse<1e-10);
 const modified={...line,rows:line.rows.map((r,i)=>testIDs.has(i)?[r[0],r[1],r[2]+10000]:r)},after=runWorkbench(modified,config);assert.deepEqual(before.result.modelArtifact,after.result.modelArtifact);assert.deepEqual(before.result.preprocessing,after.result.preprocessing);assert(after.result.metrics.test.rmse>9999);
 const shifted=table(Array.from({length:80},(_,i)=>({x:1e11+i,y:2*i+3}))),run=runWorkbench(shifted,configuration('linear','regression',['x'],'y'));assert(run.result.metrics.test.rmse<1e-4);
});
test('ridge handles collinearity while ordinary QR refuses it; polynomial learns a real cubic',()=>{
 const correlated=table(Array.from({length:60},(_,i)=>({x:i,z:i*2,y:i*3+2})));assert.throws(()=>runWorkbench(correlated,configuration('linear','regression',['x','z'],'y')),/rank deficient/);assert(Number.isFinite(runWorkbench(correlated,configuration('ridge','regression',['x','z'],'y',{alpha:.1})).result.metrics.test.rmse));
 const curve=table(Array.from({length:80},(_,i)=>({x:i/10-4,y:2-3*(i/10-4)+.5*(i/10-4)**2+.1*(i/10-4)**3}))),run=runWorkbench(curve,configuration('polynomial','regression',['x'],'y',{degree:3}));assert(run.result.metrics.test.rmse<1e-10);assert.throws(()=>runWorkbench(line,configuration('polynomial','regression',['x','z'],'y')),/at most/);
});
test('every runnable classifier yields real held-out predictions, confusion counts and deterministic model artifacts',()=>{
 for(const id of ['logistic','knn-classification','tree','forest','gaussian-nb']){
  const config=configuration(id,'classification',['a','b'],'label'),one=runWorkbench(classification,config),two=runWorkbench(classification,config),r=one.result;
  assert(r.metrics.test.accuracy>.85,id);assert.equal(r.metrics.test.confusion.flat().reduce((a,b)=>a+b,0),r.testCount);assert.equal(r.metrics.test.count,r.testCount);assert(r.metrics.test.logLoss>=0&&Number.isFinite(r.metrics.test.logLoss));assert.deepEqual(r.modelArtifact,two.result.modelArtifact,id);assert.deepEqual(r.predictions,two.result.predictions,id);
  const predicted=one.predict([{a:-18,b:0},{a:18,b:0}]);assert.deepEqual(predicted.map(p=>p.prediction),['left','right'],id);for(const row of r.predictions)close(row.probabilities.reduce((a,b)=>a+b,0),1);
 }
});
test('multiclass softmax and Gaussian Bayes use exported class order; probabilities stay normalized',()=>{
 const source=table(Array.from({length:150},(_,i)=>{const c=i%3;return {x:(c-1)*8+(i%7)/20,z:(i%11)/20,label:['blue','green','red'][c]};}));
 for(const id of ['logistic','gaussian-nb']){const run=runWorkbench(source,configuration(id,'classification',['x','z'],'label'));assert(run.result.metrics.test.accuracy>.95);assert.deepEqual(run.result.classes,['blue','green','red']);}
});
test('raw classification APIs reject absent/malformed class declarations and labels without NaN probabilities',()=>{
 for(const id of ['logistic','knn-classification','tree','forest','gaussian-nb']){
  for(const [classes,y]of [[0,[0,1]],[1,[0,0]],[2.5,[0,1]],[13,[0,1]],[2,[-1,1]],[2,[.5,1]],[2,[0,2]],[3,[0,1]]])assert.throws(()=>fitEstimator(id,[[0],[1]],y,{classes}),/classes/);
 }
});
test('tree and seeded forest can represent nonlinear XOR rather than a decorative classifier',()=>{
 const X=Array.from({length:80},(_,i)=>[i%2,Math.floor(i/2)%2]),y=X.map(r=>r[0]^r[1]);for(const id of ['tree','forest']){const model=fitEstimator(id,X,y,{classes:2,seed:17,options:id==='tree'?{depth:3,leaf:1}:{trees:15,depth:4,leaf:1}});assert(X.every((r,i)=>model.predict(r).value===y[i]),id);}
});
test('kNN regression predicts neighbour means and rejects invalid neighbour counts',()=>{
 const model=fitEstimator('knn-regression',[[0],[1],[2],[3]],[1,3,5,7],{options:{k:2}});close(model.predict([1.5]).value,4);assert.throws(()=>fitEstimator('knn-regression',[[0],[1]],[1,2],{options:{k:3}}),/training rows/);
 const run=runWorkbench(line,configuration('knn-regression','regression',['x'],'y',{k:3}));assert(run.result.metrics.test.rmse<10);assert.equal(run.result.modelArtifact.includesSelectedTrainingData,true);
});
test('k-means++ fits every row reproducibly; cluster metrics are descriptive and not accuracy',()=>{
 const source=table(Array.from({length:80},(_,i)=>({x:(i<40?-8:8)+(i%5)/10,z:(i<40?-8:8)+(i%7)/10}))),config=configuration('kmeans','clustering',['x','z'],null,{clusters:2,iterations:60}),a=runWorkbench(source,config),b=runWorkbench(source,config);
 assert.equal(a.result.metrics.clusters,2);assert(a.result.metrics.silhouette.value>.9);assert.equal(a.result.usedRows,80);assert.equal(a.result.testCount,0);assert.equal(a.result.metrics.test,undefined);assert.deepEqual(a.result.predictions,b.result.predictions);assert.equal(a.predict([[-8,-8],[8,8]]).length,2);
});
test('DBSCAN identifies real noise and refuses an invented inference rule',()=>{
 const X=[...Array.from({length:15},(_,i)=>[i/100,0]),...Array.from({length:15},(_,i)=>[3+i/100,3]),[20,20]],fit=fitEstimator('dbscan',X,null,{options:{epsilon:.3,minPoints:3}});assert.equal(fit.artifact.clusters,2);assert.equal(fit.labels.at(-1),-1);assert.equal(fit.artifact.noise,1);
 const source=table(X.map(r=>({x:r[0],z:r[1]}))),run=runWorkbench(source,configuration('dbscan','clustering',['x','z'],null,{epsilon:.3,minPoints:3}));assert.equal(run.result.canPredict,false);assert.throws(()=>run.predict([[1,1]]),/does not define/);
});
test('PCA eigenvectors are orthonormal, explain known rank-one covariance and project actual new rows',()=>{
 const X=Array.from({length:40},(_,i)=>[i-20,2*(i-20)]),fit=fitEstimator('pca',X,null,{options:{components:2}}),v=fit.artifact.vectors;close(v[0].reduce((s,x,i)=>s+x*v[1][i],0),0);for(const r of v)close(r.reduce((s,x)=>s+x*x,0),1);assert(fit.artifact.explainedVariance[0]>.999999);assert(Math.abs(fit.predict([0,0]).value[1])<1e-8);
 const run=runWorkbench(table(X.map(r=>({x:r[0],z:r[1]}))),configuration('pca','projection',['x','z'],null,{components:2}));assert(run.result.metrics.totalExplained>.99999);assert.equal(run.predict([[1,2]])[0].prediction.length,2);
 assert.throws(()=>fitEstimator('pca',Array.from({length:8},()=>[1,1]),null,{options:{components:2}}),/constant/);
});
test('metric fixtures, constant target R², split classes, CPU caps and inference validation fail honestly',()=>{
 const r=regressionMetrics([1,4],[2,2]);close(r.rmse,Math.sqrt(2.5));close(r.mae,1.5);close(r.r2,-1/9);assert.equal(regressionMetrics([3,3],[2,2]).r2,null);
 const c=classificationMetrics([0,0,1,1],[0,1,1,1],2);close(c.accuracy,.75);assert.deepEqual(c.confusion,[[1,1],[0,2]]);
 assert.throws(()=>runWorkbench(classification,{...configuration('tree','classification',['a'],'label'),options:{fake:1}}),/unknown option/);assert.throws(()=>runWorkbench(line,configuration('tree','regression',['x'],'y')),/must agree/);
 const large=table(Array.from({length:1201},(_,i)=>({x:i,y:i*2})));assert.throws(()=>runWorkbench(large,configuration('knn-regression','regression',['x'],'y')),/No rows were silently sampled/);
 const run=runWorkbench(line,configuration('linear','regression',['x','z'],'y'));assert.throws(()=>run.predict([{x:1}]),/exactly/);assert.throws(()=>run.predict([[Infinity,1]]),/finite/);assert.equal(MODEL_REGISTRY.length,12);
});
test('export escapes formula-like labels, keeps quoted actual values and requires explicit user export',()=>{
 const text=exportCSV(['feature','class'],[[2,'=1+1'],[3,'"quoted, value"']]);assert(text.includes("'=1+1"));assert(text.includes('""quoted, value""'));assert(text.startsWith('feature,class\n'));
});

test('tiny but meaningful feature and target units retain scale and genuine R²',()=>{
 const tiny=table(Array.from({length:40},(_,i)=>({x:i*1e-16,y:4e-15+i*3e-16})));
 const fit=runWorkbench(tiny,configuration('linear','regression',['x'],'y')).result;
 assert.equal(fit.preprocessing.constantFeatures.length,0);assert.ok(fit.metrics.test.r2>.999999);
 assert.equal(regressionMetrics([1e-16,2e-16],[1e-16,2e-16]).r2,1);
 assert.equal(regressionMetrics([1e-16,1e-16],[1e-16,1e-16]).r2,null);
 assert.ok(exportCSV(['x'],[['  =SUM(A1)'],['\t+1']]).includes("'  =SUM(A1)"));
});

test('supervised comparison uses identical selected data and seeded split, explicit defaults and caps',async()=>{
 const {comparisonPlan}=await import('../web/workbench-comparison.mjs');
 const config=configuration('linear','regression',['x','z'],'y'),plan=comparisonPlan(line,config);assert.equal(plan.length,4);assert.match(plan.find(p=>p.modelId==='polynomial').skip,/feature cap1|feature cap 1/);
 const outputs=plan.filter(p=>!p.skip).map(p=>runWorkbench(line,p.configuration).result);
 for(const r of outputs){assert.deepEqual(r.predictions.map(p=>[p.id,p.partition]),outputs[0].predictions.map(p=>[p.id,p.partition]));assert.deepEqual(r.features,['x','z']);assert.equal(r.seed,config.seed);assert.equal(r.target,'y');}
 assert.equal(plan.find(p=>p.modelId==='ridge').configuration.options.alpha,1);
 assert.match(comparisonPlan({rows:Array(1201)},configuration('tree','classification',['a'],'label')).find(p=>p.modelId==='forest').skip,/row cap/);
 assert.throws(()=>comparisonPlan(line,{...config,task:'clustering'}),/regression or classification/);
});
