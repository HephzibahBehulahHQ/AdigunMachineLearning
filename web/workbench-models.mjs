// Deterministic product-owned estimators. Numeric inputs are standardized by the
// training-only preprocessor in workbench-run; no external model/runtime imports.
import {randomGenerator} from './lab.mjs';
const param=(label,value,min,max,integer=false)=>({label,default:value,min,max,integer});
const k=param('Neighbours',5,1,25,true),depth=param('Maximum depth',5,1,7,true),leaf=param('Minimum leaf rows',2,1,50,true);
export const MODEL_REGISTRY=Object.freeze([
 {id:'linear',task:'regression',label:'Linear / multivariate · QR',maxRows:2000,maxFeatures:16,params:{},note:'Ordinary least squares with a centered, scaled Householder QR solve. Collinear designs are rejected.'},
 {id:'ridge',task:'regression',label:'Ridge regression · QR',maxRows:2000,maxFeatures:16,params:{alpha:param('Ridge penalty',1,1e-8,10000)},note:'L2 penalty on standardized feature coefficients, never the intercept; augmented QR solve.'},
 {id:'polynomial',task:'regression',label:'Polynomial · one feature',maxRows:2000,maxFeatures:1,params:{degree:param('Polynomial degree',2,2,3,true)},note:'One numeric feature, degree2 or3, centered and scaled before QR.'},
 {id:'knn-regression',task:'regression',label:'k-nearest neighbours regression',maxRows:1200,maxFeatures:12,params:{k},note:'Euclidean distance in training-standardized feature space; neighbour target mean.'},
 {id:'logistic',task:'classification',label:'Logistic / softmax classification',maxRows:2000,maxFeatures:16,params:{alpha:param('L2 penalty',.01,0,100),iterations:param('Maximum gradient steps',300,50,600,true)},note:'Multinomial softmax with batch gradient descent and L2; probabilities are not calibrated guarantees.'},
 {id:'knn-classification',task:'classification',label:'k-nearest neighbours classification',maxRows:1200,maxFeatures:12,params:{k},note:'Training-standardized Euclidean neighbours vote; ties follow the exported class order.'},
 {id:'tree',task:'classification',label:'Decision tree · CART',maxRows:2000,maxFeatures:16,params:{depth,leaf},note:'Gini splits, at most32 candidate thresholds per feature, bounded depth and leaf size.'},
 {id:'forest',task:'classification',label:'Random forest · seeded CART',maxRows:1200,maxFeatures:12,params:{trees:param('Bootstrap trees',12,3,20,true),depth:param('Maximum depth',5,1,6,true),leaf},note:'Seeded bootstrap trees, sqrt(feature count) candidates per node; averaged leaf distributions.'},
 {id:'gaussian-nb',task:'classification',label:'Gaussian naïve Bayes',maxRows:2000,maxFeatures:16,params:{},note:'Class-conditional Gaussian features with a variance floor; conditional independence is an assumption.'},
 {id:'kmeans',task:'clustering',label:'k-means++ clustering',maxRows:2000,maxFeatures:16,params:{clusters:param('Clusters',3,2,12,true),iterations:param('Maximum Lloyd steps',60,10,150,true)},note:'Seeded k-means++ then Lloyd updates. Inertia is descriptive, not held-out accuracy.'},
 {id:'dbscan',task:'clustering',label:'DBSCAN · density and noise',maxRows:1000,maxFeatures:8,params:{epsilon:param('Radius in standardized units',.65,.01,20),minPoints:param('Minimum neighbours, including self',5,2,50,true)},note:'Euclidean density expansion with explicit noise labels; no new-row prediction rule is invented.'},
 {id:'pca',task:'projection',label:'Principal components · PCA',maxRows:2000,maxFeatures:16,params:{components:param('Components',2,1,3,true)},note:'Jacobi eigensolver on centered standardized covariance. Explained variance is not prediction accuracy.'}
]);
export function modelSpec(id){const spec=MODEL_REGISTRY.find(m=>m.id===id);if(!spec)throw new RangeError('Choose a supported runnable model.');return spec;}
export function modelOptions(spec,options={}){if(!options||typeof options!=='object'||Array.isArray(options)||Object.keys(options).some(key=>!Object.hasOwn(spec.params,key)))throw new RangeError('This model received an unknown option.');const result={};for(const[key,rule]of Object.entries(spec.params)){const value=options[key]??rule.default;if(!Number.isFinite(value)||value<rule.min||value>rule.max||rule.integer&&!Number.isInteger(value))throw new RangeError(`${rule.label} must be ${rule.integer?'an integer ':''}between ${rule.min} and ${rule.max}.`);result[key]=value;}return result;}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),distance=(a,b)=>a.reduce((s,v,i)=>s+(v-b[i])**2,0),mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const finite=x=>{if(!Number.isFinite(x))throw new RangeError('The numerical calculation overflowed. Inspect the data or choose another model.');return x;};
function qrSolve(design,target,alpha=0){
 const p=design[0].length,A=design.map(r=>[...r]),b=[...target];
 if(alpha>0)for(let j=1;j<p;j++){A.push(Array.from({length:p},(_,i)=>i===j?Math.sqrt(alpha):0));b.push(0);}
 if(A.length<p)throw new RangeError('More independent training rows than model coefficients are required.');
 for(let j=0;j<p;j++){
  let norm=0;for(let i=j;i<A.length;i++)norm=Math.hypot(norm,A[i][j]);
  if(norm<1e-10*Math.sqrt(A.length))throw new RangeError('The training design is rank deficient. Remove redundant/constant features, lower the degree, or choose ridge.');
  const sign=A[j][j]>=0?1:-1,v=A.slice(j).map(r=>r[j]);v[0]+=sign*norm;let vn=0;for(const value of v)vn=Math.hypot(vn,value);for(let i=0;i<v.length;i++)v[i]/=vn;
  for(let col=j;col<p;col++){let s=0;for(let i=0;i<v.length;i++)s+=v[i]*A[j+i][col];for(let i=0;i<v.length;i++)A[j+i][col]-=2*v[i]*s;}
  let s=0;for(let i=0;i<v.length;i++)s+=v[i]*b[j+i];for(let i=0;i<v.length;i++)b[j+i]-=2*v[i]*s;
 }
 const out=Array(p).fill(0);for(let i=p-1;i>=0;i--){let s=b[i];for(let j=i+1;j<p;j++)s-=A[i][j]*out[j];out[i]=finite(s/A[i][i]);}return out;
}
function softmax(logits){const high=Math.max(...logits),e=logits.map(v=>Math.exp(v-high)),sum=e.reduce((a,b)=>a+b,0);return e.map(v=>v/sum);}
const winner=probabilities=>probabilities.indexOf(Math.max(...probabilities));
function cart(X,y,{depth,leaf,featureCount,random,classes}){
 let nodes=0;const impurity=counts=>{const n=counts.reduce((a,b)=>a+b,0);return n?1-counts.reduce((s,v)=>s+(v/n)**2,0):0;};
 function grow(indexes,level){nodes++;const counts=Array(classes).fill(0);for(const i of indexes)counts[y[i]]++;const probabilities=counts.map(v=>v/indexes.length),node={probabilities,count:indexes.length};
  if(level>=depth||indexes.length<leaf*2||counts.filter(Boolean).length===1)return node;
  let features=Array.from({length:X[0].length},(_,i)=>i);if(featureCount<features.length){for(let i=features.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[features[i],features[j]]=[features[j],features[i]];}features=features.slice(0,featureCount).sort((a,b)=>a-b);}
  let best=null;const initial=impurity(counts)*indexes.length;
  for(const feature of features){
   const order=[...indexes].sort((a,b)=>X[a][feature]-X[b][feature]||a-b),positions=[];for(let at=leaf;at<=order.length-leaf;at++)if(X[order[at-1]][feature]<X[order[at]][feature])positions.push(at);
   const selected=positions.length<=32?positions:[...new Set(Array.from({length:32},(_,i)=>positions[Math.floor(i*(positions.length-1)/31)]))],chosen=new Set(selected),left=Array(classes).fill(0),right=[...counts];
   for(let at=1;at<order.length;at++){const c=y[order[at-1]];left[c]++;right[c]--;if(!chosen.has(at))continue;const score=impurity(left)*at+impurity(right)*(order.length-at);if(!best||score<best.score-1e-12){const a=X[order[at-1]][feature],b=X[order[at]][feature];best={feature,threshold:a+(b-a)/2,score};}}
  }
  if(!best||best.score>initial+1e-10)return node;const l=indexes.filter(i=>X[i][best.feature]<=best.threshold),r=indexes.filter(i=>X[i][best.feature]>best.threshold);return {...node,feature:best.feature,threshold:best.threshold,left:grow(l,level+1),right:grow(r,level+1)};
 }
 const root=grow(X.map((_,i)=>i),0);return {root,nodes};
}
function treeProb(root,row){let node=root;while(node.left)node=row[node.feature]<=node.threshold?node.left:node.right;return node.probabilities;}
function kmeans(X,{clusters,iterations},seed,progress){
 const random=randomGenerator(seed),unique=new Set(X.map(r=>JSON.stringify(r)));if(unique.size<clusters)throw new RangeError('Cluster count exceeds the number of distinct selected rows.');
 const centres=[[...X[Math.floor(random()*X.length)]]];while(centres.length<clusters){const distances=X.map(row=>Math.min(...centres.map(c=>distance(row,c)))),total=distances.reduce((a,b)=>a+b,0);let pick=random()*total,index=0;for(;index<distances.length-1;index++){pick-=distances[index];if(distances[index]>0&&pick<=0)break;}centres.push([...X[index]]);}
 let labels=Array(X.length).fill(-1),steps=0,converged=false;
 const assign=row=>{let best=0,bestDistance=Infinity;for(let j=0;j<centres.length;j++){const d=distance(row,centres[j]);if(d<bestDistance){bestDistance=d;best=j;}}return best;};
 for(let iteration=0;iteration<iterations;iteration++){
  const next=X.map(assign),sums=Array.from({length:clusters},()=>Array(X[0].length).fill(0)),counts=Array(clusters).fill(0);for(let i=0;i<X.length;i++){counts[next[i]]++;for(let j=0;j<X[i].length;j++)sums[next[i]][j]+=X[i][j];}
  let shift=0;for(let c=0;c<clusters;c++){const target=counts[c]?sums[c].map(v=>v/counts[c]):[...X.reduce((a,b)=>Math.min(...centres.map(v=>distance(a,v)))>=Math.min(...centres.map(v=>distance(b,v)))?a:b)];shift+=distance(centres[c],target);centres[c]=target;}
  steps=iteration+1;const unchanged=next.every((v,i)=>v===labels[i]);labels=next;if(iteration%5===0)progress?.('Lloyd updates',steps,iterations);if(unchanged&&shift<1e-10){converged=true;break;}
 }
 labels=X.map(assign);return {predict:row=>({value:assign(row)}),labels,artifact:{centres,steps,converged},inertia:X.reduce((s,row,i)=>s+distance(row,centres[labels[i]]),0)};
}
function dbscan(X,{epsilon,minPoints},progress){
 const visited=new Uint8Array(X.length),labels=Array(X.length).fill(-2),radius=epsilon**2;let clusters=0;
 const neighbours=i=>{const found=[];for(let j=0;j<X.length;j++)if(distance(X[i],X[j])<=radius)found.push(j);return found;};
 for(let i=0;i<X.length;i++){
  if(visited[i])continue;visited[i]=1;const near=neighbours(i);if(near.length<minPoints){labels[i]=-1;continue;}const queue=[...near],queued=new Uint8Array(X.length);for(const v of queue)queued[v]=1;labels[i]=clusters;
  for(let head=0;head<queue.length;head++){const j=queue[head];if(!visited[j]){visited[j]=1;const around=neighbours(j);if(around.length>=minPoints)for(const other of around)if(!queued[other]){queued[other]=1;queue.push(other);}}if(labels[j]<0)labels[j]=clusters;}
  clusters++;progress?.('Density expansion',i+1,X.length);
 }
 return {labels,artifact:{clusters,epsilon,minPoints,noise:labels.filter(v=>v===-1).length},predict:null};
}
function pca(X,components){
 const p=X[0].length;if(components>p)throw new RangeError('PCA components cannot exceed selected features.');if(p<2)throw new RangeError('PCA needs at least two selected numeric features.');
 const centre=Array.from({length:p},(_,j)=>mean(X.map(r=>r[j]))),A=Array.from({length:p},(_,i)=>Array.from({length:p},(_,j)=>X.reduce((s,r)=>s+(r[i]-centre[i])*(r[j]-centre[j]),0)/(X.length-1))),V=Array.from({length:p},(_,i)=>Array.from({length:p},(_,j)=>i===j?1:0));
 let converged=false;for(let step=0;step<100*p*p;step++){
  let a=0,b=1,largest=0;for(let i=0;i<p;i++)for(let j=i+1;j<p;j++)if(Math.abs(A[i][j])>largest){largest=Math.abs(A[i][j]);a=i;b=j;}if(largest<1e-11){converged=true;break;}
  const angle=.5*Math.atan2(2*A[a][b],A[b][b]-A[a][a]),c=Math.cos(angle),s=Math.sin(angle),aa=A[a][a],bb=A[b][b],ab=A[a][b];
  for(let j=0;j<p;j++)if(j!==a&&j!==b){const x=A[a][j],y=A[b][j];A[a][j]=A[j][a]=c*x-s*y;A[b][j]=A[j][b]=s*x+c*y;}
  A[a][a]=c*c*aa-2*s*c*ab+s*s*bb;A[b][b]=s*s*aa+2*s*c*ab+c*c*bb;A[a][b]=A[b][a]=0;for(let i=0;i<p;i++){const x=V[i][a],y=V[i][b];V[i][a]=c*x-s*y;V[i][b]=s*x+c*y;}
 }
 if(!converged)throw new RangeError('The covariance eigensolver did not converge. Inspect features rather than accepting an approximate result.');
 const pairs=Array.from({length:p},(_,i)=>({value:Math.max(0,A[i][i]),vector:V.map(row=>row[i])})).sort((a,b)=>b.value-a.value),total=pairs.reduce((s,v)=>s+v.value,0);if(total<1e-12)throw new RangeError('PCA cannot explain variance in an entirely constant dataset.');
 const vectors=pairs.slice(0,components).map(e=>{const largest=e.vector.reduce((at,v,i)=>Math.abs(v)>Math.abs(e.vector[at])?i:at,0);return e.vector[largest]<0?e.vector.map(v=>-v):e.vector;});
 return {predict:row=>({value:vectors.map(v=>dot(row.map((x,j)=>x-centre[j]),v))}),artifact:{centre,vectors,eigenvalues:pairs.map(v=>v.value),explainedVariance: pairs.slice(0,components).map(v=>v.value/total),components}};
}
export function fitEstimator(id,X,y,{options={},seed=17,classes=0,progress}={}){
 const spec=modelSpec(id),opt=modelOptions(spec,options);if(!Array.isArray(X)||!X.length||!X[0].length||X.length>spec.maxRows||X[0].length>spec.maxFeatures||X.some(r=>r.length!==X[0].length||r.some(v=>!Number.isFinite(v))))throw new RangeError(`${spec.label} supports at most ${spec.maxRows} rows and ${spec.maxFeatures} finite features.`);
 if(['regression','classification'].includes(spec.task)&&(!Array.isArray(y)||y.length!==X.length||y.some(v=>!Number.isFinite(v))))throw new RangeError('Training targets must match the finite feature rows.');
 if(spec.task==='classification'&&(!Number.isInteger(classes)||classes<2||classes>12||y.some(v=>!Number.isInteger(v)||v<0||v>=classes)||new Set(y).size!==classes))throw new RangeError('Declare2–12 classes, with every training target an integer in the class range and every class represented.');
 if(id==='linear'||id==='ridge'||id==='polynomial'){
  const degree=id==='polynomial'?opt.degree:1,expand=row=>id==='polynomial'?Array.from({length:degree+1},(_,i)=>row[0]**i):[1,...row],ym=mean(y),ys=Math.sqrt(y.reduce((s,v)=>s+(v-ym)**2,0)/y.length)||1,coefficients=qrSolve(X.map(expand),y.map(v=>(v-ym)/ys),opt.alpha||0);
  return {predict:row=>({value:finite(ym+ys*dot(coefficients,expand(row)))}),artifact:{coefficients,targetCentre:ym,targetScale:ys,degree,solver:'Householder QR',penalty:opt.alpha||0}};
 }
 if(id.startsWith('knn-')){
  if(opt.k>X.length)throw new RangeError('Neighbours cannot exceed the number of training rows.');const classification=spec.task==='classification';
  return {predict:row=>{const nearest=[];for(let i=0;i<X.length;i++){const pair={index:i,d:distance(row,X[i])};let at=0;while(at<nearest.length&&(nearest[at].d<pair.d||nearest[at].d===pair.d&&nearest[at].index<i))at++;nearest.splice(at,0,pair);if(nearest.length>opt.k)nearest.pop();}if(!classification)return {value:mean(nearest.map(v=>y[v.index]))};const probabilities=Array(classes).fill(0);for(const v of nearest)probabilities[y[v.index]]+=1/opt.k;return {value:winner(probabilities),probabilities};},artifact:{k:opt.k,trainingFeatures:X.map(r=>[...r]),trainingTargets:[...y],includesSelectedTrainingData:true}};
 }
 if(id==='logistic'){
  const design=X.map(r=>[1,...r]),p=design[0].length,weights=Array.from({length:classes},()=>Array(p).fill(0)),rate=.5/(1+.25*X[0].length+opt.alpha);let steps=0,converged=false;
  for(let iteration=0;iteration<opt.iterations;iteration++){
   const gradient=Array.from({length:classes},()=>Array(p).fill(0));for(let i=0;i<X.length;i++){const probs=softmax(weights.map(w=>dot(w,design[i])));for(let c=0;c<classes;c++){const error=probs[c]-(y[i]===c?1:0);for(let j=0;j<p;j++)gradient[c][j]+=error*design[i][j]/X.length;}}
   let norm=0;for(let c=0;c<classes;c++)for(let j=0;j<p;j++){const g=gradient[c][j]+(j?opt.alpha*weights[c][j]:0);norm+=g*g;weights[c][j]=finite(weights[c][j]-rate*g);}steps=iteration+1;if(iteration%25===0)progress?.('Softmax gradient steps',steps,opt.iterations);if(Math.sqrt(norm)<1e-6){converged=true;break;}
  }
  return {predict:row=>{const probabilities=softmax(weights.map(w=>dot(w,[1,...row])));return {value:winner(probabilities),probabilities};},artifact:{weights,steps,converged,penalty:opt.alpha,optimizer:'batch gradient descent',learningRate:rate}};
 }
 if(id==='gaussian-nb'){
  const counts=Array(classes).fill(0),means=Array.from({length:classes},()=>Array(X[0].length).fill(0)),variances=means.map(row=>row.map(()=>0));for(let i=0;i<X.length;i++){const c=y[i];counts[c]++;for(let j=0;j<X[i].length;j++)means[c][j]+=X[i][j]/1;}
  for(let c=0;c<classes;c++){if(!counts[c])throw new RangeError('A training class is absent. Choose another split.');means[c]=means[c].map(v=>v/counts[c]);}for(let i=0;i<X.length;i++)for(let j=0;j<X[i].length;j++)variances[y[i]][j]+=(X[i][j]-means[y[i]][j])**2;
  for(let c=0;c<classes;c++)variances[c]=variances[c].map(v=>Math.max(v/counts[c],1e-8));
  return {predict:row=>{const scores=means.map((m,c)=>Math.log((counts[c]+1)/(X.length+classes))+row.reduce((s,v,j)=>s-.5*Math.log(2*Math.PI*variances[c][j])-(v-m[j])**2/(2*variances[c][j]),0)),probabilities=softmax(scores);return {value:winner(probabilities),probabilities};},artifact:{means,variances,counts,varianceFloor:1e-8}};
 }
 if(id==='tree'||id==='forest'){
  const random=randomGenerator(seed),trees=[],count=id==='forest'?opt.trees:1;let nodes=0;
  for(let t=0;t<count;t++){const order=id==='forest'?Array.from({length:X.length},()=>Math.floor(random()*X.length)):X.map((_,i)=>i),tree=cart(order.map(i=>X[i]),order.map(i=>y[i]),{depth:opt.depth,leaf:opt.leaf,featureCount:id==='forest'?Math.max(1,Math.floor(Math.sqrt(X[0].length))):X[0].length,random,classes});trees.push(tree.root);nodes+=tree.nodes;progress?.('Trees completed',t+1,count);}
  return {predict:row=>{const probabilities=Array(classes).fill(0);for(const tree of trees){const p=treeProb(tree,row);for(let c=0;c<classes;c++)probabilities[c]+=p[c]/trees.length;}return {value:winner(probabilities),probabilities};},artifact:{trees,nodes,maxDepth:opt.depth,minLeaf:opt.leaf,bootstrap:id==='forest',splitCandidateLimit:32}};
 }
 if(id==='kmeans')return kmeans(X,opt,seed,progress);if(id==='dbscan')return dbscan(X,opt,progress);if(id==='pca')return pca(X,opt.components);
 throw new RangeError('This model has no executable implementation.');
}
