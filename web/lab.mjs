// Original deterministic teaching models. No external data or AI service.
const finite=(value,name)=>{if(!Number.isFinite(value))throw new RangeError(`${name} must be finite.`);return value;};
export function randomGenerator(seed){let state=seed>>>0;return()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296;};}
export function makeDataset({seed=17,count=60,noise=2,scenario='linear',trainPercent=70}={}){
 if(!Number.isInteger(count)||count<20||count>120)throw new RangeError('Use 20–120 samples.');
 if(!Number.isInteger(trainPercent)||trainPercent<50||trainPercent>85)throw new RangeError('Training share must be 50–85%.');
 if(!['linear','curved','outlier'].includes(scenario))throw new RangeError('Unknown scenario.');
 finite(noise,'Noise');if(noise<0||noise>6)throw new RangeError('Noise must be 0–6.');
 const random=randomGenerator(seed),points=Array.from({length:count},(_,i)=>{const x=10*i/(count-1),truth=scenario==='curved'?8+0.38*x*x:8+2.6*x;return{id:i+1,x,y:truth+(random()*2-1)*noise,truth,partition:'train'};});
 if(scenario==='outlier')points[Math.floor(count*0.68)].y+=24;
 // Shuffle indices before splitting: the test partition covers the input domain.
 const order=points.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 const trainingCount=Math.floor(count*trainPercent/100);for(const index of order.slice(trainingCount))points[index].partition='test';
 return points;
}
export function fitModel(points,degree=1){
 if(![0,1,2].includes(degree)||!Array.isArray(points)||points.length<degree+1)throw new RangeError('Not enough training points.');
 for(const point of points){finite(point.x,'Input');finite(point.y,'Output');}
 // Centre and scale x to [-1,1] before solving the small least-squares system.
 const min=Math.min(...points.map(p=>p.x)),max=Math.max(...points.map(p=>p.x)),centre=(min+max)/2,scale=(max-min)/2||1;
 const design=points.map(p=>Array.from({length:degree+1},(_,j)=>((p.x-centre)/scale)**j));
 const size=degree+1,matrix=Array.from({length:size},(_,i)=>Array.from({length:size+1},(_,j)=>points.reduce((sum,p,k)=>sum+design[k][i]*(j===size?p.y:design[k][j]),0)));
 for(let column=0;column<size;column++){
  let pivot=column;for(let row=column+1;row<size;row++)if(Math.abs(matrix[row][column])>Math.abs(matrix[pivot][column]))pivot=row;
  if(Math.abs(matrix[pivot][column])<1e-10)throw new RangeError('Inputs need more distinct values for this model.');
  [matrix[column],matrix[pivot]]=[matrix[pivot],matrix[column]];const divisor=matrix[column][column];for(let j=column;j<=size;j++)matrix[column][j]/=divisor;
  for(let row=0;row<size;row++)if(row!==column){const factor=matrix[row][column];for(let j=column;j<=size;j++)matrix[row][j]-=factor*matrix[column][j];}
 }
 const normalized=matrix.map(row=>row[size]),a=normalized[2]||0,b=normalized[1]||0,c=normalized[0];
 const coefficients=[c-b*centre/scale+a*centre*centre/(scale*scale),b/scale-2*a*centre/(scale*scale),a/(scale*scale)].slice(0,size);
 return {degree,coefficients,predict(x){finite(x,'Prediction input');return normalized.reduce((sum,value,j)=>sum+value*((x-centre)/scale)**j,0);}};
}
export function metrics(points,model){
 if(!points.length)throw new RangeError('A partition cannot be empty.');
 const mean=points.reduce((sum,p)=>sum+p.y,0)/points.length;
 const squared=points.reduce((sum,p)=>sum+(p.y-model.predict(p.x))**2,0),absolute=points.reduce((sum,p)=>sum+Math.abs(p.y-model.predict(p.x)),0),total=points.reduce((sum,p)=>sum+(p.y-mean)**2,0);
 return {count:points.length,mse:squared/points.length,rmse:Math.sqrt(squared/points.length),mae:absolute/points.length,r2:total>1e-12?1-squared/total:null};
}
export function evaluate(points,degree=1){
 const train=points.filter(p=>p.partition==='train'),test=points.filter(p=>p.partition==='test');
 const model=fitModel(train,degree),baseline=fitModel(train,0);
 return {model,baseline,train:metrics(train,model),test:metrics(test,model),baselineTest:metrics(test,baseline),residuals:points.map(p=>({...p,residual:p.y-model.predict(p.x)}))};
}
export function csv(points){return 'id,x,y,partition\n'+points.map(p=>[p.id,p.x.toFixed(6),p.y.toFixed(6),p.partition].join(',')).join('\n')+'\n';}
export const challenges=[
 {question:'Which data should determine the fitted coefficients?',options:['Training data only','Training and test data together','Test data only'],answer:0,why:'Keep the test partition unseen during fitting so its error estimates performance on held-out data.'},
 {question:'A model has small training error and much larger test error. What should you investigate?',options:['Overfitting or a mismatched split','Whether the chart uses cyan','How to remove every test point'],answer:0,why:'The gap can signal overfitting, distribution differences or a small unrepresentative sample. It is not proof by itself.'},
 {question:'What does a residual equal?',options:['Observed y minus predicted y','Input x plus output y','The number of training rows'],answer:0,why:'Residual = y − ŷ. A positive residual means the model under-predicted that observation.'},
 {question:'What is special about RMSE compared with MSE?',options:['RMSE has the same units as y','RMSE can never exceed one','RMSE uses only training inputs'],answer:0,why:'Taking the square root returns the error to the output units. MSE is measured in squared output units.'},
 {question:'Can test R² be negative?',options:['Yes, when predictions are worse than using the test mean','No, it is always between zero and one','Only for a chart with missing labels'],answer:0,why:'R² = 1 − SSE/SST. If SSE exceeds SST, R² is negative. The deployed baseline here instead uses the training mean.'},
 {question:'If every test output is identical, how is R² handled here?',options:['Shown as undefined because SST is zero','Forced to one','Forced to minus one'],answer:0,why:'The usual R² denominator is zero for a constant target. RMSE and MAE still describe prediction error.'},
 {question:'Why fit a quadratic to the curved scenario?',options:['To represent a curved relationship a straight line cannot capture','Because a higher degree is always best','To use the test labels when fitting'],answer:0,why:'Matching the relationship can reduce systematic residual patterns. Extra complexity still needs held-out evaluation.'},
 {question:'What makes the baseline a fair comparison?',options:['Its mean is learned from training data only','Its mean uses all test answers','It always predicts zero'],answer:0,why:'A constant predictor learned from training data is a useful reference without leaking test labels.'},
 {question:'What happens when you change the test labels after fitting?',options:['Model coefficients should stay unchanged','Training coefficients must be recomputed from those labels','The number of inputs must double'],answer:0,why:'Held-out outputs are used for evaluation, not training. The numerical tests enforce this boundary.'},
 {question:'What should you conclude from this synthetic lab?',options:['It demonstrates methods, not performance on real-world data','It proves a real machine is safe','It guarantees future prediction accuracy'],answer:0,why:'Generated examples teach mechanics. Real applications require representative data, domain validation and uncertainty assessment.'}
];
