// LOCAL CANDIDATE. This bridge owns no transport, UUID generation, tickets or clock.
// A normalized reviewed product-owned copy of the Osc core must be supplied.
import {ACCOUNT_ENDPOINT} from './native-account.mjs';
export function createNativeAccountAdapter({client,clock,endpoint,onAuthority=()=>{}}){
 if(endpoint!==ACCOUNT_ENDPOINT||typeof client?.request!=='function'||typeof clock?.accept!=='function'||typeof clock?.remaining!=='function'||typeof clock?.lock!=='function')throw Error('REVIEWED_PRODUCT_ACCOUNT_ADAPTER_REQUIRED');
 let disposed=false;
 return {
  async request(body){
   if(disposed)throw Error('ACCOUNT_ADAPTER_CLOSED');
   try{
    const result=await client.request(body);if(disposed)throw Error('ACCOUNT_ADAPTER_CLOSED');
    const data=result?.data;
    if(!data||typeof data!=='object')throw Error('ACCOUNT_RESPONSE_REQUIRED');
    if(data.error){clock.lock();onAuthority(clock.mode());return data;}
    if(['guest','signed-in'].includes(data.step))clock.accept(data,result.elapsed);
    else if(['signed-out','password-reset'].includes(data.step))clock.lock();
    onAuthority(clock.mode());return data;
   }catch(error){if(!disposed){clock.lock();onAuthority(clock.mode());}throw error;}
  },
  remainingMs:()=>clock.remaining(),
  mode:()=>clock.mode(),
  invalidate(){client.invalidate();clock.lock();onAuthority(clock.mode());},
  dispose(){disposed=true;client.invalidate();clock.lock();}
 };
}
