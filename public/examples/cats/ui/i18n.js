const platformStorage=localStorage;
import {translations} from './translations.js';
export const LANGUAGE_KEY='miau.cats.language';
export const languages=[
 {code:'en',name:'English'}, {code:'pt',name:'Português (Brasil)'},
 {code:'es',name:'Español'}, {code:'fr',name:'Français'},
 {code:'de',name:'Deutsch'}, {code:'it',name:'Italiano'},
 {code:'ru',name:'Русский'}, {code:'tr',name:'Türkçe'}
];
export function normalizeLocale(locale){
 const code=typeof locale==='string'?locale.trim().toLowerCase().split(/[-_]/)[0]:'';
 return languages.some(l=>l.code===code)?code:'en';
}
export function createLanguageState(storage){
 let language='en',manual=false;const listeners=new Set();
 try{const saved=storage?.getItem(LANGUAGE_KEY);if(languages.some(l=>l.code===saved)){language=saved;manual=true}}catch{}
 function apply(code){if(language===code)return;language=code;for(const fn of listeners)fn(code)}
 return {
  get language(){return language},
  t(key,params={}){const text=translations[language]?.[key]??translations.en[key]??key;return text.replace(/\{(\w+)\}/g,(_,name)=>String(params[name]??`{${name}}`))},
  choose(code){if(!languages.some(l=>l.code===code))return false;manual=true;try{storage?.setItem(LANGUAGE_KEY,code)}catch{}apply(code);return true},
  subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},
  async initializeSDK(sdk,{initialized=false}={}){
   // SDK v3 must finish initialization before user.systemInfo can be read.
   try{if(!sdk)return language;let disabled=false;try{disabled=sdk.environment==='disabled'}catch{}if(disabled)return language;if(!initialized)await sdk.init();if(sdk.environment==='disabled')return language;if(!manual)apply(normalizeLocale(sdk.user?.systemInfo?.locale))}catch{}
   return language;
  }
 };
}
const storage=platformStorage;
export const i18n=createLanguageState(storage);
export const t=(key,params)=>i18n.t(key,params);
export const levelName=id=>t(`level${id}`);
export const secretName=id=>t(`cat_${id}`);
export const secretGuide=id=>t(`guide_${id}`);
export const hintPlaces={
 1:'roof chair pot box stairs branch fence mailbox window watering bed bench foliage barrel pot',
 2:'awning stall boat lighthouse crates barrel bench pier market barrel net crates sail lighthouse stones',
 3:'table bridge wheelbarrow flowerbed pumpkins shelf pot bridge roof pot seeds table pot watering greenhouse',
 4:'balcony balcony antenna watertank fireescape dumpster box window roof aircon scooter box box vending building',
 5:'seat luggage carriage wheels connector seat suitcase luggage chimney engine bench cart clock crates suitcase',
 6:'island island windmill lookout balloon bridge arch stones windmill island bridge lookout windmill arch island',
 7:'counter fossil painting statue urn urn painting rope statue crates counter bench column urn backwall',
 8:'console bed cargo plants telescope antenna panels panels shuttle ring ring console bed cargo pod',
 9:'helm crowsnest deck chest cannon barrel boat anchor sail bow crates crates stern cabin helm',
 10:'terrace terrace arch igloo igloo canal sled fishcrate tower crystal bridge igloo tower crystal terrace',
 11:'shelf shelf shelf shelf shelf shelf chair chair table table shelf shelf table counter statue',
 12:'boat boat boat deck stones stones stones stones stones stones stones stones stones stones chest',
 13:'wheels engine wheels engine wheels engine wheels engine wheels engine wheels engine table clock engine',
 14:'statue arch arch arch arch arch arch arch arch arch arch arch arch statue plants',
 15:'stall stall stall stall stall stall stall stall stall stall stall stall statue plants arch'
};
export function catHint(level,cat){if(i18n.language==='pt'&&level<=10)return cat.clue;return t('hintAt',{name:cat.name,place:t('loc_'+hintPlaces[level].split(' ')[cat.id])})}
