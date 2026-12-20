// Explicit local test transport only. Not a public build asset.
import {createAccountStore} from './account-client.mjs?v=8fb9939141fb';
import {mountAccountRuntime} from './controller-runtime.mjs';
export const ACCOUNT_BACKEND_READY=false;
export function mountLocalAccountFixture({document,fetcher,store=createAccountStore(),now}){if(typeof fetcher!=='function')throw Error('EXPLICIT_LOCAL_FIXTURE_FETCHER_REQUIRED');return mountAccountRuntime({document,fetcher,store,now,localCandidate:true});}
