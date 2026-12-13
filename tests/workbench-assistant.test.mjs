import test from 'node:test';
import assert from 'node:assert/strict';
import {computedSummary} from '../web/workbench-assistant.mjs';
test('explicit LLM context contains only actual computed metrics and never uploaded values or labels',()=>{
 const source={modelId:'logistic',task:'classification',seed:17,trainCount:84,testCount:36,features:['PRIVATE'],classes:['PRIVATE'],predictions:[{actual:'PRIVATE'}],metrics:{test:{accuracy:.75,macroF1:.7,logLoss:.4}}};
 const text=computedSummary(source),summary=JSON.parse(text);assert.equal(summary.metrics.accuracy,.75);assert.equal(summary.metrics.logLoss,.4);assert.equal(summary.test,36);assert.ok(!text.includes('PRIVATE'));assert.equal(computedSummary(null),null);
});
