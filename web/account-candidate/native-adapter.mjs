// LOCAL CANDIDATE. This bridge owns no transport, UUID generation, tickets or clock.
// A normalized reviewed product-owned copy of the Osc core must be supplied.
import {ACCOUNT_ENDPOINT} from './native-account.mjs';
export function createNativeAccountAdapter({client,clock,endpoint,onAuthority=()=>{}}){
 if(endpoint!==ACCOUNT_ENDPOINT||typeof client?.request!=='function'||typeof clock?.accept!=='function'||typeof clock?.remaining!=='function'||typeof clock?.lock!=='function')throw Error('REVIEWED_PRODUCT_ACCOUNT_ADAPTER_REQUIRED');
 let disposed=false,owner=null,transition='restore';
 return {
  async request(body){
   if(disposed)throw Error('ACCOUNT_ADAPTER_CLOSED');
   transition=body.step;if(['begin','sign-out'].includes(body.step)){owner=null;client.invalidate();clock.lock();onAuthority(clock.mode());}
   try{
    const result=await client.request(body);if(disposed)throw Error('ACCOUNT_ADAPTER_CLOSED');
    const data=result?.data;
    if(!data||typeof data!=='object')throw Error('ACCOUNT_RESPONSE_REQUIRED');
    if(data.error){clock.lock();onAuthority(clock.mode());return {...data,clientChallengePending:!!result.pendingChallenge};}
    if(['guest','signed-in'].includes(data.step)){if(data.step==='guest')clock.lock();owner=data.step==='signed-in'&&data.privateSessionReady===true&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.userId||'')?data.userId.toLowerCase():null;clock.accept(data,result.elapsed);}
    else if(['signed-out','password-reset','registered'].includes(data.step)){owner=null;clock.lock();}
    onAuthority(clock.mode());return {...data,clientChallengePending:!!result.pendingChallenge};
   }catch(error){if(!disposed){owner=null;clock.lock();onAuthority(clock.mode());}throw error;}
  },
  transitionReason:()=>transition,
  verifiedHere:()=>transition==='verify'&&clock.mode()==='member'&&!!owner,
  clearChallenge:()=>client.clearChallenge?.(),
  privateOwner:()=>clock.mode()==='member'?owner:null,
  remainingMs:()=>clock.remaining(),
  mode:()=>clock.mode(),
  invalidate(){transition='revalidation';owner=null;client.invalidate();clock.lock();onAuthority(clock.mode());},
  dispose(){disposed=true;owner=null;client.invalidate();clock.lock();}
 };
}
