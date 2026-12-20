// Product-owned lifecycle wrapper; frozen transport/storage core remains unchanged.
export function withResetCleanup({client,store,onResetStart=()=>{},onChanged=()=>{}}){
 return {
  async request(body){
   if(body.step==='sign-out'){onResetStart();client.invalidate();}
   const result=await client.request(body);
   if(result?.data?.step==='password-reset'){
    onResetStart();client.invalidate();
    const snapshot=await store.read(),saved=await store.apply(snapshot,{session:null});
    if(saved.conflict)throw Error('stale');
    onChanged();
   }
   return result;
  },
  clearChallenge:()=>client.clearChallenge?.(),
  invalidate:()=>client.invalidate()
 };
}
