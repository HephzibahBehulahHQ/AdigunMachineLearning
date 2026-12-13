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
let view='plot';
function setView(next){
 if(!Object.hasOwn(destinations,next))return;
 view=next;studio.dataset.view=view;
 plotPanel.hidden=view==='results'||view==='export';
 resultsPane.hidden=view!=='results';exportPane.hidden=view!=='export';
 for(const button of buttons){const active=views[button.dataset.studioJump]===view;button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-controls',destinations[views[button.dataset.studioJump]].id||'plot');}
}
function revealWithin(scroller,target){
 const pane=scroller.getBoundingClientRect(),item=target.getBoundingClientRect();
 if(item.top<pane.top||item.bottom>pane.bottom)scroller.scrollTop+=item.top-pane.top-12;
 if(item.left<pane.left||item.right>pane.right)scroller.scrollLeft+=item.left-pane.left-8;
}
export function focusStudioControl(id){
 const target=document.getElementById(id);if(!target||!studio.contains(target))return false;
 let next=controls.contains(target)?'controls':resultsPane.contains(target)?'results':exportPane.contains(target)?'export':'plot';
 if(id==='results')next='results';setView(next);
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
for(const button of buttons)button.addEventListener('click',()=>focusStudioControl(button.dataset.studioJump));
document.addEventListener('ml-studio-focus',event=>{if(typeof event.detail?.id==='string')focusStudioControl(event.detail.id);});
document.addEventListener('ml-workbench-view',event=>{
 if(!event.detail||!Object.hasOwn(destinations,event.detail.view))return;
 setView(event.detail.view);if(event.detail.id)focusStudioControl(event.detail.id);
});
// Native fitting remains native; successful submit reveals its actual chart.
controls.addEventListener('submit',()=>queueMicrotask(()=>{if(!document.getElementById('results').hidden)focusStudioControl('plot');}));
setView(view);addEventListener('hashchange',route);route();

const links=document.querySelector("footer .corporate-links").cloneNode(true);links.setAttribute("aria-label","Official contact and social links");document.querySelector(".studio-status").append(links);

const brands=document.querySelector('footer .brands').cloneNode(true);brands.className='studio-brand-links';brands.setAttribute('aria-label','Studio five brands');for(const link of brands.querySelectorAll('a')){const name=link.textContent;link.title=name;link.setAttribute('aria-label',name);link.textContent=name.trim().split(' ')[0];}document.querySelector('.studio-status').prepend(brands);

import {makeDataset,evaluate} from './lab.mjs';
const example=makeDataset({scenario:'curved'});
for(const [id,degree] of [['quick-linear',1],['quick-quadratic',2]])document.getElementById(id).addEventListener('click',()=>{
 const result=evaluate(example,degree);document.getElementById('quick-result').textContent=`${degree===1?'Linear':'Quadratic'} · held-out RMSE ${result.test.rmse.toFixed(3)} · training RMSE ${result.train.rmse.toFixed(3)} · baseline ${result.baselineTest.rmse.toFixed(3)}`;
});
