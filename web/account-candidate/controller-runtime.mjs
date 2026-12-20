import {nativeProjectIO} from '../native-project-io.mjs?v=4c35f2540893';
import {authorityToken,acceptsAuthority,verifiedWorkspaceOwner} from '../account-authority.mjs';
import {bindAccountAuthority,refreshAuthority} from '../account-authority.mjs';
// Product-owned runtime shared by the fixed production composition and explicit local tests.
import {createAccountClient,createAccessClock,ACCOUNT_ENDPOINT} from './account-client.mjs?v=1b194653f723';
import {withResetCleanup} from './lifecycle-client.mjs?v=53a3d22dbe87';
import {mountNativeAccount,ACCOUNT_COPY} from './native-account.mjs?v=6df806af2b1c';
import {createNativeAccountAdapter} from './native-adapter.mjs?v=5dcfc136b1ca';
export function mountAccountRuntime({document:doc,fetcher,store,now,localCandidate}){
 if(typeof fetcher!=='function'||!store||typeof localCandidate!=='boolean')throw Error('EXPLICIT_PRODUCT_RUNTIME_DEPENDENCIES_REQUIRED');
 const win=doc.defaultView,clock=createAccessClock(now),controls=doc.querySelector('#controls');
 let closed=false,entering=false,needsProbe=false,adapter,deferredIO=null;
 const channel=typeof win.BroadcastChannel==='function'?new win.BroadcastChannel('adigunmachinelearning-account-change-v1'):null;
 let unbind=()=>{};const disabledBeforeLock=new Map();
 const safeSelector='[data-close-panel],#workbench-cancel,#workbench-clear,#clear-local';
 function access(){const locked=clock.mode()==='locked';controls.inert=false;controls.dataset.accountLocked=String(locked);
  if(locked){for(const node of controls.querySelectorAll('input,select,button')){if(node.matches(safeSelector))continue;if(!disabledBeforeLock.has(node))disabledBeforeLock.set(node,node.disabled);node.disabled=true;}}
  else{for(const[node,disabled]of disabledBeforeLock)if(node.isConnected)node.disabled=disabled;disabledBeforeLock.clear();}
  refreshAuthority();updateIcon();
 }
 const client=createAccountClient({store,fetcher,now,onTicketChange:()=>channel?.postMessage({changed:true}),onStorageFailure:()=>{clock.lock();access();}});
 const lifecycle=withResetCleanup({client,store,onResetStart:()=>{clock.lock();access();},onChanged:()=>channel?.postMessage({changed:true})});
 adapter=createNativeAccountAdapter({client:lifecycle,clock,endpoint:ACCOUNT_ENDPOINT,onAuthority:access});
 unbind=bindAccountAuthority(adapter);
 const view=mountNativeAccount({document:doc,client:adapter,localCandidate,initialMessage:'required',preserveChallengeOnClose:true,onOpen:()=>void view.refresh({allowStart:false})});
 function updateIcon(){
  const button=doc.querySelector('.studio-toolbar [data-ml-account]');if(!button)return;
  const mode=clock.mode(),language=doc.documentElement.lang;
  const t=ACCOUNT_COPY[language]||ACCOUNT_COPY.en,label=t.account+' · '+t[mode==='member'?'member':mode==='guest'?'guest':'signin'];
  button.classList.add('studio-user-account');button.dataset.accountState=mode;button.setAttribute('aria-label',label);button.title=label;
 }
 function inStudio(){return ['#studio','#experiment'].includes(win.location.hash);}
 async function enter(){
  if(entering||closed||!inStudio())return;entering=true;
  try{const response=await adapter.request({step:'guest',allowStart:false});
   if(response.step==='guest'&&response.trialAvailable===true&&inStudio())await view.refresh({allowStart:true});
   else await view.refresh({allowStart:false});
  }catch{clock.lock();access();}finally{entering=false;if(needsProbe&&!closed){needsProbe=false;void enter();}}
 }
 function invalidate(){deferredIO=null;adapter.invalidate();access();if(inStudio()){if(entering)needsProbe=true;else void enter();}}
 if(channel)channel.onmessage=invalidate;
 const onFocus=()=>{if(inStudio()){if(clock.remaining()>0&&nativeProjectIO.pending()){deferredIO={token:authorityToken(),owner:verifiedWorkspaceOwner()};return;}invalidate();}};
 const stopIO=nativeProjectIO.onFinish(entry=>{if(!deferredIO||entry.token!==deferredIO.token||nativeProjectIO.pending())return;const held=deferredIO;deferredIO=null;if(closed||!inStudio()||!acceptsAuthority(held.token)||verifiedWorkspaceOwner()!==held.owner)return;void adapter.request({step:'guest',allowStart:false}).catch(()=>{clock.lock();access();});});
 const onVisible=()=>{if(doc.visibilityState==='visible')onFocus();};
 const onHide=()=>{deferredIO=null;adapter.invalidate();access();};const onShow=event=>{if(event.persisted)invalidate();};win.addEventListener('pagehide',onHide);win.addEventListener('pageshow',onShow);win.addEventListener('hashchange',enter);win.addEventListener('focus',onFocus);doc.addEventListener('visibilitychange',onVisible);
  // Only operation controls are disabled; navigation stays reachable.
 const inputEvents=['pointerdown','mousedown','touchstart','click','dblclick','keydown','beforeinput','input','change','submit','drop','paste','cut','wheel'];
 function guardInput(event){
  if(!inStudio()||clock.mode()!=='locked')return;
  if(event.type==='keydown'&&(['Tab','Escape'].includes(event.key)||((event.ctrlKey||event.metaKey)&&['c','p','s'].includes(event.key.toLowerCase()))))return;
  if(!(event.target instanceof win.Element))return;
  if(event.target.closest(safeSelector))return;
  if(event.type!=='submit'&&!event.target.closest('input,select,button'))return;
  event.preventDefault();event.stopImmediatePropagation();access();
 }
 for(const name of inputEvents)controls.addEventListener(name,guardInput,{capture:true,passive:false});
 const interval=win.setInterval(access,250);access();void enter();
 return {view,adapter,clock,dispose(){closed=true;stopIO();unbind();for(const name of inputEvents)controls.removeEventListener(name,guardInput,true);win.clearInterval(interval);win.removeEventListener('pagehide',onHide);win.removeEventListener('pageshow',onShow);win.removeEventListener('hashchange',enter);win.removeEventListener('focus',onFocus);doc.removeEventListener('visibilitychange',onVisible);channel?.close();view.dispose();void Promise.resolve(store.close()).catch(()=>{});for(const[node,disabled]of disabledBeforeLock)if(node.isConnected)node.disabled=disabled;disabledBeforeLock.clear();controls.inert=false;delete controls.dataset.accountLocked;}};
}
