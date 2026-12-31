import {useSyncExternalStore} from 'react';
export type TranslationPreference = 'ar' | 'en' | 'de';
const KEY = 'menschen-translation-language';
function read():TranslationPreference {try{const value=localStorage.getItem(KEY);if(value==='ar'||value==='en'||value==='de')return value;return 'ar';}catch{return 'ar';}}
let preference=read();
const listeners=new Set<()=>void>();
const publish=()=>listeners.forEach(fn=>fn());
export function getTranslationPreference(){return preference;}
export function getTranslationLanguage(){return preference;}
export function subscribeTranslationLanguage(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
/** Which languages the book can actually translate into, read from the corpus files
 * themselves so it cannot drift from the data: a language has coverage when its reviewed
 * batch folder holds at least one batch. English has the page corpus; German ships
 * hand-written explanations for a few dozen words and no corpus, so a German default would
 * open empty cards. Arabic is the book's own text and is always there. The glob is not
 * eager, so this costs no bundle weight. */
const ENGLISH_CORPUS=Object.keys(import.meta.glob('./english/*.json')).length>0;
const GERMAN_CORPUS=Object.keys(import.meta.glob('./german/*.json')).length>0;
export const TRANSLATION_COVERAGE:Record<TranslationPreference,boolean>={ar:true,en:ENGLISH_CORPUS,de:GERMAN_CORPUS};
/** The translation language to open with for a visitor from a given country language:
 * that language when the book covers it, Egyptian Arabic when it does not. */
export function translationDefaultFor(lang:TranslationPreference):TranslationPreference{return TRANSLATION_COVERAGE[lang]?lang:'ar';}
export function hasSavedTranslationLanguage(){try{const v=localStorage.getItem(KEY);return v==='ar'||v==='en'||v==='de';}catch{return false;}}
export function applyDefaultTranslationLanguage(value:TranslationPreference){if(!['ar','en','de'].includes(value))return;preference=value;publish();}
export function setTranslationLanguage(value:TranslationPreference){if(!['ar','en','de'].includes(value))return;preference=value;try{localStorage.setItem(KEY,value);}catch{}publish();}
window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null){preference=read();publish();}});
export function useTranslationLanguage(){
 const choice=useSyncExternalStore(subscribeTranslationLanguage,getTranslationPreference,getTranslationPreference);
 const target=useSyncExternalStore(subscribeTranslationLanguage,getTranslationLanguage,getTranslationLanguage);
 return {choice,target,setTranslationLanguage};
}
