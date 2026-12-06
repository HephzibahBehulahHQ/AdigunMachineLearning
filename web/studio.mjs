const studio=document.querySelector('#studio');
function route(){const active=['#studio','#experiment'].includes(location.hash);document.body.classList.toggle('studio-mode',active);studio.hidden=!active;document.querySelector('main').hidden=active;document.querySelector('body > footer').hidden=active;if(active) document.querySelector('.studio-content').scrollTop=0;else if(location.hash){const destination=location.hash;requestAnimationFrame(()=>{if(location.hash===destination)document.getElementById(destination.slice(1))?.scrollIntoView({block:'start'});});}}
addEventListener('hashchange',route);route();
for(const button of document.querySelectorAll('[data-studio-jump]'))button.addEventListener('click',()=>{let target=document.getElementById(button.dataset.studioJump);if(target.hidden)target=document.getElementById('fit');target.scrollIntoView({block:'start',behavior:'smooth'});target.focus({preventScroll:true});});

const links=document.querySelector("footer .corporate-links").cloneNode(true);links.setAttribute("aria-label","Official contact and social links");document.querySelector(".studio-status").append(links);

const brands=document.querySelector('footer .brands').cloneNode(true);brands.className='studio-brand-links';brands.setAttribute('aria-label','Studio five brands');for(const link of brands.querySelectorAll('a')){const name=link.textContent;link.title=name;link.setAttribute('aria-label',name);link.textContent=name.trim().split(' ')[0];}document.querySelector('.studio-status').prepend(brands);
