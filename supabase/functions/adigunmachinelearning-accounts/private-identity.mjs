// Product-local verified identity; provider JWT never leaves the server's sealed session envelope.
export const validMemberId=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export async function confirmedIdentity(session,provider){
 if(!validMemberId(session?.userId)||typeof session.accessToken!=='string'||!session.accessToken||session.accessToken.length>6000)return null;
 const response=await provider('/auth/v1/user',undefined,session.accessToken);if(response.status===429||response.status>=500)throw Error('identity-service-unavailable');if(!response.ok)return null;const user=await response.json();if(user.id!==session.userId||!user.email_confirmed_at||user.is_anonymous)return null;
 const verified=await provider('/rest/v1/rpc/adigunmachinelearning_has_verified_product_session',{},session.accessToken,'public');if(verified.status===429||verified.status>=500)throw Error('identity-service-unavailable');if(!verified.ok||await verified.json()!==true)return null;return user.id;
}
