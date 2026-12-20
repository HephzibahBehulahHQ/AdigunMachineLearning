// Product-local server authority. Account events never grant authority or choose a saved-data owner.
let source=null,generation=0,last=false,lastOwner=null,transitioning=false;
const listeners=new Set(),beforeLoss=new Set();
const inStudio=()=>typeof location==='undefined'||['#studio','#experiment'].includes(location.hash);
function authorized(){
 if(transitioning)return false;
 const allowed=!!source&&['guest','member'].includes(source.mode())&&source.remainingMs()>0,owner=allowed?source.privateOwner?.()||null:null;
 if(last&&(!allowed||owner!==lastOwner)){
  const detail={previousOwner:lastOwner,owner,generation:++generation,reason:source?.transitionReason?.()||'expired'};last=false;lastOwner=null;transitioning=true;
  try{for(const fn of beforeLoss)fn(detail);for(const fn of listeners)fn(false,detail)}finally{transitioning=false}
 }
 if(!last&&allowed){last=true;lastOwner=owner;for(const fn of listeners)fn(true,{owner,generation,verifiedHere:!!source?.verifiedHere?.()})}
 return allowed;
}
export function canOperate(){return !transitioning&&authorized();}
export function authorityToken(){return canOperate()?generation:null;}
export function acceptsAuthority(token){return token!==null&&canOperate()&&token===generation;}
export function onAuthorityChange(fn){listeners.add(fn);return()=>listeners.delete(fn);}
export function onBeforeAuthorityLoss(fn){beforeLoss.add(fn);return()=>beforeLoss.delete(fn);}
export function verifiedWorkspaceOwner(){authorized();return last?lastOwner:null;}
export function bindAccountAuthority(adapter){if(source)throw Error('AUTHORITY_ALREADY_BOUND');if(typeof adapter?.mode!=='function'||typeof adapter?.remainingMs!=='function')throw Error('VERIFIED_ADAPTER_REQUIRED');source=adapter;return()=>{source=null;authorized();generation++;};}
export function refreshAuthority(){return authorized();}
