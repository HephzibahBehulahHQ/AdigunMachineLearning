const studio=document.querySelector('#studio');
function route(){const active=['#studio','#experiment'].includes(location.hash);document.body.classList.toggle('studio-mode',active);studio.hidden=!active;document.querySelector('main').hidden=active;document.querySelector('body > footer').hidden=active;if(active) document.querySelector('.studio-content').scrollTop=0;}
addEventListener('hashchange',route);route();
for(const button of document.querySelectorAll('[data-studio-jump]'))button.addEventListener('click',()=>{let target=document.getElementById(button.dataset.studioJump);if(target.hidden)target=document.getElementById('fit');target.scrollIntoView({block:'start',behavior:'smooth'});target.focus({preventScroll:true});});

const links=document.querySelector("footer .corporate-links").cloneNode(true);links.setAttribute("aria-label","Official contact and social links");document.querySelector(".studio-status").append(links);
