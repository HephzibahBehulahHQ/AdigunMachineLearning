import {createAccountStore} from './account-client.mjs?v=1b194653f723';
import {ACCOUNT_ORIGIN} from './native-account.mjs?v=6df806af2b1c';
import {mountAccountRuntime} from './controller-runtime.mjs?v=750cf4ee9fd1';
import {ACCOUNT_RELEASE_ATTESTATION as proof} from './release-attestation.mjs';
export function productionAccountApproved(){return proof.status==='ROOT_APPROVED'&&/^[a-f0-9]{40}$/.test(proof.sourceCommit||'')&&[proof.backendReceipt,proof.guestAcceptance,proof.memberAcceptance].every(x=>typeof x==='string'&&x.length>0);}
// No endpoint/fetcher/store/identity options exist on the production API.
export function mountProductionAccount(document){
 if(!productionAccountApproved())throw Error('ACCOUNT_RELEASE_ROOT_NOT_APPROVED');
 if(document?.defaultView?.location.origin!==ACCOUNT_ORIGIN||typeof globalThis.fetch!=='function')throw Error('EXACT_PRODUCT_ORIGIN_REQUIRED');
 return mountAccountRuntime({document,fetcher:globalThis.fetch.bind(globalThis),store:createAccountStore(),localCandidate:false});
}
