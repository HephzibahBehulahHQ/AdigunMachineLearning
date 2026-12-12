const studio=document.querySelector('#studio');
function route(){
 const active=['#studio','#experiment'].includes(location.hash);
 document.body.classList.toggle('studio-mode',active);studio.hidden=!active;document.querySelector('main').hidden=active;
 const target=['#library','#learn','#challenge','#film'].includes(location.hash)?location.hash.slice(1):'home';
 for(const section of document.querySelectorAll('main > section'))section.hidden=target==='home'?!section.classList.contains('hero'):section.id!==target;
 if(active) document.querySelector('.studio-content').scrollTop=0;
}
addEventListener('hashchange',route);route();
for(const button of document.querySelectorAll('[data-studio-jump]'))button.addEventListener('click',()=>{let target=document.getElementById(button.dataset.studioJump);if(target.hidden)target=document.getElementById('fit');target.scrollIntoView({block:'start',behavior:'smooth'});target.focus({preventScroll:true});});

const links=document.querySelector("footer .corporate-links").cloneNode(true);links.setAttribute("aria-label","Official contact and social links");document.querySelector(".studio-status").append(links);

const brands=document.querySelector('footer .brands').cloneNode(true);brands.className='studio-brand-links';brands.setAttribute('aria-label','Studio five brands');for(const link of brands.querySelectorAll('a')){const name=link.textContent;link.title=name;link.setAttribute('aria-label',name);link.textContent=name.trim().split(' ')[0];}document.querySelector('.studio-status').prepend(brands);

import {makeDataset,evaluate} from './lab.mjs';
const example=makeDataset({scenario:'curved'});
for(const [id,degree] of [['quick-linear',1],['quick-quadratic',2]])document.getElementById(id).addEventListener('click',()=>{
 const result=evaluate(example,degree);document.getElementById('quick-result').textContent=`${degree===1?'Linear':'Quadratic'} · held-out RMSE ${result.test.rmse.toFixed(3)} · training RMSE ${result.train.rmse.toFixed(3)} · baseline ${result.baselineTest.rmse.toFixed(3)}`;
});
