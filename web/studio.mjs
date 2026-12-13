const studio=document.querySelector('#studio');
const experiment=studio.querySelector('#experiment');
const controls=studio.querySelector('#controls');
const visuals=studio.querySelector('.visuals');
const plotPanel=visuals.querySelector('.plot-panel');
const heading=experiment.querySelector(':scope > .section-heading');
const steps=experiment.querySelector(':scope > .steps');
const badge=heading.querySelector('#data-source-badge');
plotPanel.querySelector('.plot-title').append(badge);
controls.prepend(heading,steps);
// Move the original live nodes, never clone a model, chart, control or listener.
const resultsPane=document.createElement('div');resultsPane.id='studio-results-pane';
resultsPane.className='studio-results-pane';resultsPane.tabIndex=-1;
resultsPane.append(...[...visuals.children].filter(node=>node!==plotPanel),
 experiment.querySelector('#residual-section'),experiment.querySelector(':scope > details.panel'));
const exportPane=experiment.querySelector('.export-row');exportPane.id='studio-export-pane';exportPane.tabIndex=-1;
visuals.append(resultsPane,exportPane);
for(const pane of studio.querySelectorAll('.table-scroll,figcaption'))pane.tabIndex=0;
const buttons=[...studio.querySelectorAll('[data-studio-jump]')];
const views={controls:'controls',plot:'plot',results:'results','export-csv':'export'};
const destinations={controls:controls,plot:plotPanel,results:resultsPane,export:exportPane};
// The native chart is always the central operating surface. Actual panels move once.
const grid=experiment.querySelector('.lab-grid');
grid.append(resultsPane);experiment.append(exportPane);
const state={left:innerWidth>1000,right:innerWidth>1200,top:true,bottom:true};
let exportOpen=false;
const copy={en:['Settings','Results','Top bar','Bottom bar','Close'],de:['Einstellungen','Ergebnisse','Obere Leiste','Untere Leiste','Schließen'],yo:['Ètò','Àbájáde','Ọ̀pá òkè','Ọ̀pá ìsàlẹ̀','Pa'],pcm:['Settings','Results','Top bar','Bottom bar','Close']};
const rail=document.createElement('nav');rail.className='studio-panel-handles';rail.setAttribute('aria-label','Studio panels');
const names=['left','right','top','bottom'];
function label(index){return(copy[document.documentElement.lang]||copy.en)[index];}
document.querySelector('.topbar').id='studio-global-top';document.querySelector('.studio-status').id='studio-bottom-status';
const handles=names.map((name,index)=>{const b=document.createElement('button');b.type='button';b.dataset.studioPanel=name;b.setAttribute('aria-controls',['controls','studio-results-pane','studio-global-top','studio-bottom-status'][index]);b.addEventListener('click',()=>{state[name]=!state[name];if(innerWidth<=1000&&state[name]&&name==='left')state.right=false;if(innerWidth<=1000&&state[name]&&name==='right')state.left=false;sync();});rail.append(b);return b;});
studio.prepend(rail);
for(const [name,pane]of [['left',controls],['right',resultsPane],['bottom',exportPane]]){const b=document.createElement('button');b.type='button';b.className='studio-pane-close';b.dataset.closePanel=name;b.addEventListener('click',()=>{if(name==='bottom')exportOpen=false;else state[name]=false;sync();handles[names.indexOf(name)].focus({preventScroll:true});});pane.prepend(b);}
function sync(){for(const name of names)studio.dataset[name]=String(state[name]);document.body.classList.toggle('studio-top-closed',!state.top);controls.hidden=!state.left;resultsPane.hidden=!state.right;exportPane.hidden=!state.bottom||!exportOpen;plotPanel.hidden=false;handles.forEach((b,i)=>{b.textContent=(state[names[i]]?'− ':'+ ')+label(i);b.setAttribute('aria-expanded',String(state[names[i]]));});for(const b of studio.querySelectorAll('[data-close-panel]')){b.textContent=label(4)+' ×';b.setAttribute('aria-label',label(4)+' '+label(names.indexOf(b.dataset.closePanel)));}}
function setView(next){if(!Object.hasOwn(destinations,next))return;if(next==='plot'){state.left=false;state.right=false;exportOpen=false;}studio.dataset.view=next;if(next==='controls')state.left=true;if(next==='results')state.right=true;if(next==='export'){state.bottom=true;exportOpen=true;}if(innerWidth<=1000&&next==='controls')state.right=false;if(innerWidth<=1000&&next==='results')state.left=false;sync();for(const b of buttons){b.setAttribute('aria-controls',destinations[views[b.dataset.studioJump]].id||'plot');b.setAttribute('aria-pressed',String(views[b.dataset.studioJump]===next));}}
addEventListener('resize',()=>{if(innerWidth<=1000&&state.left&&state.right)state.right=false;sync();});
let lastLanguage=document.documentElement.lang;new MutationObserver(()=>{if(lastLanguage!==document.documentElement.lang){lastLanguage=document.documentElement.lang;sync();}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
studio.addEventListener('keydown',event=>{if(event.key==='Escape'){state.left=false;state.right=false;exportOpen=false;sync();handles[0].focus({preventScroll:true});}});
function revealWithin(scroller,target){
 const pane=scroller.getBoundingClientRect(),item=target.getBoundingClientRect();
 if(item.top<pane.top||item.bottom>pane.bottom)scroller.scrollTop+=item.top-pane.top-12;
 if(item.left<pane.left||item.right>pane.right)scroller.scrollLeft+=item.left-pane.left-8;
}
export function focusStudioControl(id){
 const target=document.getElementById(id);if(!target||!studio.contains(target))return false;
 let next=controls.contains(target)?'controls':resultsPane.contains(target)?'results':exportPane.contains(target)?'export':'plot';
 if(id==='results')next='results';if(id==='plot')document.dispatchEvent(new CustomEvent('ml-canvas-view',{detail:{view:'plot'}}));setView(next);
 if(id==='local-csv')target.closest('details').open=true;
 const focus=id==='plot'?plotPanel:id==='results'&&target.hidden?resultsPane:target;
 const pane=next==='controls'?controls:next==='results'?resultsPane:next==='export'?exportPane:null;
 if(pane)revealWithin(pane,focus);
 if(!focus.matches('input,select,button,a,summary'))focus.tabIndex=-1;
 focus.focus({preventScroll:true});return true;
}
function route(){
 const active=['#studio','#experiment'].includes(location.hash);
 document.body.classList.toggle('studio-mode',active);document.documentElement.classList.toggle('studio-document',active);
 studio.hidden=!active;document.querySelector('main').hidden=active;
 const target=['#library','#learn','#challenge','#film'].includes(location.hash)?location.hash.slice(1):'home';
 for(const section of document.querySelectorAll('main > section'))section.hidden=target==='home'?!section.classList.contains('hero'):section.id!==target;
}
for(const button of buttons)button.addEventListener('click',()=>{const id=button.dataset.studioJump;if(id==='controls'){setView('controls');controls.scrollTop=0;controls.tabIndex=-1;controls.focus({preventScroll:true});}else if(id==='results'){setView('results');resultsPane.scrollTop=0;resultsPane.focus({preventScroll:true});}else focusStudioControl(id);});
document.addEventListener('ml-studio-focus',event=>{if(typeof event.detail?.id==='string')focusStudioControl(event.detail.id);});
document.addEventListener('ml-workbench-view',event=>{
 if(!event.detail||!Object.hasOwn(destinations,event.detail.view))return;
 setView(event.detail.view);if(event.detail.id)focusStudioControl(event.detail.id);
});
// Native fitting remains native; successful submit reveals its actual chart.
controls.addEventListener('submit',()=>queueMicrotask(()=>{if(!document.getElementById('results').hidden)focusStudioControl('plot');}));
sync();addEventListener('hashchange',route);route();

const links=document.querySelector("footer .corporate-links").cloneNode(true);links.setAttribute("aria-label","Official contact and social links");document.querySelector(".studio-status").append(links);

const brands=document.querySelector('footer .brands').cloneNode(true);brands.className='studio-brand-links';brands.setAttribute('aria-label','Studio five brands');for(const link of brands.querySelectorAll('a')){const name=link.textContent;link.title=name;link.setAttribute('aria-label',name);link.textContent=name.trim().split(' ')[0];}document.querySelector('.studio-status').prepend(brands);

import {makeDataset,evaluate} from './lab.mjs';
const example=makeDataset({scenario:'curved'});
for(const [id,degree] of [['quick-linear',1],['quick-quadratic',2]])document.getElementById(id).addEventListener('click',()=>{
 const result=evaluate(example,degree);document.getElementById('quick-result').textContent=`${degree===1?'Linear':'Quadratic'} · held-out RMSE ${result.test.rmse.toFixed(3)} · training RMSE ${result.train.rmse.toFixed(3)} · baseline ${result.baselineTest.rmse.toFixed(3)}`;
});
