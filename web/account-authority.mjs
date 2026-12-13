// Product-owned trial UX boundary, not DRM. Default locked; no DOM/local flags grant access.
let source=null,generation=0,last=false;
const listeners=new Set();
const inStudio=()=>typeof location==='undefined'||['#studio','#experiment'].includes(location.hash);
function authorized(){const allowed=!!source&&['guest','member'].includes(source.mode())&&source.remainingMs()>0;if(last&&!allowed){last=false;generation++;for(const fn of listeners)fn(false);}if(allowed)last=true;return allowed;}
export function canOperate(){return !inStudio()||authorized();}
export function authorityToken(){return canOperate()?generation:null;}
export function acceptsAuthority(token){return token!==null&&canOperate()&&token===generation;}
export function onAuthorityChange(fn){listeners.add(fn);return()=>listeners.delete(fn);}
export function bindAccountAuthority(adapter){if(source)throw Error('AUTHORITY_ALREADY_BOUND');if(typeof adapter?.mode!=='function'||typeof adapter?.remainingMs!=='function')throw Error('VERIFIED_ADAPTER_REQUIRED');source=adapter;return()=>{source=null;generation++;last=false;for(const fn of listeners)fn(false);};}
export function refreshAuthority(){const previous=last,allowed=authorized();last=allowed;if(!previous&&allowed)for(const fn of listeners)fn(allowed);return allowed;}
