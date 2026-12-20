import {mountProductionAccount,productionAccountApproved} from './account-candidate/production-controller.mjs?v=c11d95ff2abe';
let mounted=null;
// Loading a landing page performs no provider request; enter is Studio-only.
export function startProductionAccount(document=globalThis.document){
 if(!productionAccountApproved())return null;
 if(!mounted)mounted=mountProductionAccount(document);
 return mounted;
}
// Production entry; server verification starts only on actual Studio entry.
if(typeof document!=='undefined')startProductionAccount(document);
