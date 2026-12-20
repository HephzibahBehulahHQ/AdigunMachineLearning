import {createAccountClient,createAccountStore,createAccessClock,ACCOUNT_ENDPOINT} from './account-candidate/account-client.mjs?v=1b194653f723';
import {createNativeAccountAdapter} from './account-candidate/native-adapter.mjs?v=5dcfc136b1ca';
import {withResetCleanup} from './account-candidate/lifecycle-client.mjs?v=53a3d22dbe87';
import {mountNativeAccount} from './account-candidate/native-account.mjs?v=6df806af2b1c';
// A permanent public account page. User-opened nonstarting session check only; no trial start or Studio activation.
const store=createAccountStore(),clock=createAccessClock();
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('adigunmachinelearning-account-change-v1'):null;
const changed=()=>channel?.postMessage({changed:true});
const client=createAccountClient({store,fetcher:globalThis.fetch.bind(globalThis),onTicketChange:changed,onStorageFailure:()=>clock.lock()});
const lifecycle=withResetCleanup({client,store,onResetStart:()=>clock.lock(),onChanged:changed});
const adapter=createNativeAccountAdapter({client:lifecycle,clock,endpoint:ACCOUNT_ENDPOINT});
if(channel)channel.onmessage=()=>adapter.invalidate();
const view=mountNativeAccount({document,client:adapter,localCandidate:false,initialMessage:'required',preserveChallengeOnClose:true,accountOnly:true,onOpen:()=>void view.refresh({allowStart:false})});
const copy={
 en:{title:'Your product account.',intro:'Register, sign in, reset your password or sign out. Your account belongs to this product.',privacy:'Enter your password and email code only in the account form. Your datasets and models are never included in account requests.',studio:'Open Studio →'},
 de:{title:'Ihr Produktkonto.',intro:'Registrieren, anmelden, Passwort zurücksetzen oder abmelden. Ihr Konto gehört zu diesem Produkt.',privacy:'Passwort und E-Mail-Code nur im Kontoformular eingeben. Ihre Datensätze und Modelle werden niemals in Kontoanfragen übertragen.',studio:'Studio öffnen →'},
 yo:{title:'Àkọọ́lẹ̀ ọja rẹ.',intro:'Forúkọ sílẹ̀, wọlé, tún ọ̀rọ̀ aṣínà ṣe tàbí jáde. Àkọọ́lẹ̀ rẹ jẹ́ ti ọja yìí.',privacy:'Tẹ ọ̀rọ̀ aṣínà àti kóòdù ímeèlì rẹ nínú fọ́ọ̀mù àkọọ́lẹ̀ nìkan. Ìbéèrè àkọọ́lẹ̀ kò ní data àti model rẹ.',studio:'Ṣí Studio →'},
 pcm:{title:'Your product account.',intro:'Register, sign in, reset your password or sign out. Dis account na for dis product.',privacy:'Enter your password and email code only for di account form. Account request no carry your datasets or models.',studio:'Open Studio →'}
};
function language(value){document.documentElement.lang=Object.hasOwn(copy,value)?value:'en';document.getElementById('language').value=document.documentElement.lang;for(const node of document.querySelectorAll('[data-account-copy]'))node.textContent=copy[document.documentElement.lang][node.dataset.accountCopy];}
function theme(value){document.documentElement.dataset.theme=value==='light'?'light':'dark';document.getElementById('theme').textContent=value==='light'?'☾':'☀';}
document.getElementById('language').addEventListener('change',event=>{language(event.target.value);try{localStorage.setItem('hb-ml-language',event.target.value);}catch{}});
document.getElementById('theme').addEventListener('click',()=>{const value=document.documentElement.dataset.theme==='dark'?'light':'dark';theme(value);try{localStorage.setItem('hb-ml-theme',value);}catch{}});
try{language(localStorage.getItem('hb-ml-language'));theme(localStorage.getItem('hb-ml-theme'));}catch{language('en');theme('dark');}
addEventListener('pagehide',event=>{if(view.dialog.open)view.dialog.close();if(event.persisted)return;channel?.close();view.dispose();void Promise.resolve(store.close()).catch(()=>{});});
