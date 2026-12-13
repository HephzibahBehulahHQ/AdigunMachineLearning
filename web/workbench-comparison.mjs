import {MODEL_REGISTRY} from './workbench-models.mjs';
export function comparisonPlan(table,configuration){
 if(!['regression','classification'].includes(configuration.task))throw new RangeError('Batch comparison supports regression or classification with the same held-out split.');
 return MODEL_REGISTRY.filter(s=>s.task===configuration.task).map(spec=>{const reasons=[];if(table.rows.length>spec.maxRows)reasons.push(`row cap ${spec.maxRows}; source has ${table.rows.length} rows`);if(configuration.features.length>spec.maxFeatures)reasons.push(`feature cap ${spec.maxFeatures}; selection has ${configuration.features.length}`);return{modelId:spec.id,label:spec.label,skip:reasons.join('; '),configuration:{...configuration,modelId:spec.id,options:Object.fromEntries(Object.entries(spec.params).map(([k,p])=>[k,p.default]))}};});
}
