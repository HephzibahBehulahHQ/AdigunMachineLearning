import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {makeDataset,fitModel,evaluate,metrics,csv,challenges} from '../web/lab.mjs';
const close=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);
test('known exact line and quadratic recover coefficients and predictions',()=>{
 const points=Array.from({length:21},(_,i)=>({x:i/2,y:3+2*(i/2)}));const line=fitModel(points,1);close(line.coefficients[0],3);close(line.coefficients[1],2);close(line.predict(7),17);
 const quadratic=fitModel(points.map(p=>({...p,y:1-3*p.x+.5*p.x*p.x})),2);[1,-3,.5].forEach((value,i)=>close(quadratic.coefficients[i],value));close(quadratic.predict(4),-3);
});
test('fit never learns held-out labels; baseline uses training mean only',()=>{
 const points=makeDataset(),before=evaluate(points,2),after=evaluate(points.map(p=>p.partition==='test'?{...p,y:p.y+1000}:p),2);
 assert.deepEqual(before.model.coefficients,after.model.coefficients);assert.deepEqual(before.baseline.coefficients,after.baseline.coefficients);assert.ok(after.test.rmse>900);
});
test('metrics match independently calculated fixture and constant target R² stays undefined',()=>{
 const model={predict:()=>2},result=metrics([{x:0,y:1},{x:1,y:4}],model);close(result.mse,2.5);close(result.rmse,Math.sqrt(2.5));close(result.mae,1.5);close(result.r2,-1/9);
 assert.equal(metrics([{x:0,y:3},{x:1,y:3}],model).r2,null);
 assert.ok(metrics([{x:0,y:1},{x:1,y:2}],{predict:()=>100}).r2<0);
});
test('all supported scenarios/splits/sample counts fit finite values; deterministic new samples differ',()=>{
 for(const scenario of ['linear','curved','outlier'])for(const count of [24,60,120])for(const trainPercent of [50,70,85])for(const degree of [1,2]){const points=makeDataset({scenario,count,trainPercent}),r=evaluate(points,degree);assert.equal(r.train.count,Math.floor(count*trainPercent/100));assert.equal(r.train.count+r.test.count,count);assert.ok(Number.isFinite(r.test.rmse));assert.ok(r.test.count>0);}
 assert.deepEqual(makeDataset({seed:9}),makeDataset({seed:9}));assert.notDeepEqual(makeDataset({seed:9}),makeDataset({seed:10}));
});
test('curved exact data require correct model and near-zero residuals',()=>{const points=makeDataset({scenario:'curved',noise:0}),linear=evaluate(points,1),quadratic=evaluate(points,2);assert.ok(linear.test.rmse>1);assert.ok(quadratic.test.rmse<1e-10);});
test('invalid inputs and singular models are rejected rather than fabricated',()=>{
 for(const options of [{count:1},{noise:Infinity},{noise:-1},{scenario:'unknown'},{trainPercent:100}])assert.throws(()=>makeDataset(options),RangeError);
 assert.throws(()=>fitModel([{x:1,y:1},{x:1,y:2}],1),RangeError);assert.throws(()=>fitModel([{x:NaN,y:1}],0),RangeError);assert.throws(()=>metrics([],{}),RangeError);
});
test('exports contain only reviewed synthetic fields and questions have unique options',()=>{
 const output=csv(makeDataset({count:24}));assert.equal(output.split('\n')[0],'id,x,y,partition');assert.equal(output.trim().split('\n').length,25);assert.equal(challenges.length,10);
 for(const q of challenges){assert.equal(new Set(q.options).size,3);assert.ok(q.options[q.answer]);assert.ok(q.why.length>25);}
});
test('public build copies only reviewed application/resources and excludes raw legacy coursework',async()=>{
 const {spawnSync}=await import('node:child_process');const result=spawnSync(process.execPath,['scripts/build.mjs'],{cwd:new URL('..',import.meta.url),encoding:'utf8'});assert.equal(result.status,0,result.stderr);
 const actual=await fs.readdir(new URL('../dist',import.meta.url));assert.deepEqual(actual.sort(),['native-projects.mjs','native-project-codec.mjs','native-project-store.mjs','native-project-file.mjs','native-project-io.mjs','cinematic-landing.mjs','cinematic-landing.css','account-authority.mjs','account-bootstrap.mjs','account.html','account-page.mjs','account-page.css','account-candidate','.nojekyll','.well-known','CNAME','app.mjs','hb-mark.png','index.html','interface.mjs','lab.mjs','styles.css','csv-import.mjs','library.mjs','library-data.mjs','workbench-data.mjs','workbench-models.mjs','workbench-run.mjs','workbench-worker.mjs','workbench-ui.mjs','workbench-copy.mjs','workbench-comparison.mjs','workbench-assistant.mjs','local-llm','media','resources','studio.mjs','canvas-editor.mjs'].sort());
 assert.equal((await fs.readFile(new URL('../dist/CNAME',import.meta.url),'utf8')).trim(),'adigunmachinelearning.hephzibahbehulah.com');
 const html=await fs.readFile(new URL('../dist/index.html',import.meta.url),'utf8');assert.match(html,/connect-src 'self' https:\/\/huggingface\.co https:\/\/us\.aws\.cdn\.hf\.co https:\/\/fqcbfnktdvqojyezxeis\.supabase\.co\/functions\/v1\/adigunmachinelearning-accounts;/);assert.match(html,/script-src 'self' 'wasm-unsafe-eval'/);assert.doesNotMatch(html,/'unsafe-eval'|'unsafe-inline'/);assert.doesNotMatch(html,/First-Project-Global-Super-Store-Analysis-main|ML_Isaac_SQL_Assignment-main|GlobalSuperstore\.xlsx|bike_store\.db/);
});
