const languages={en:'English','pt-BR':'Português (Brasil)',es:'Español',it:'Italiano',de:'Deutsch',fr:'Français','zh-CN':'简体中文',ja:'日本語'};
const preference='miau-engine.language';
const cache=new Map(),original=new WeakMap(),roots=new Set();
let language='pt-BR',dict={},fallback={},version=0;
const clean=s=>s.trim().replace(/\s+/g,' ');
const ignored='script,style,pre,code,svg,textarea,canvas,[translate=no],[contenteditable=true],.monaco-editor,#script-output,#event-message,#current-objective,#dialogue-player-title,#dialogue-player-text,#dialogue-replies,#account-identity,#vector-selected-name,.node-meta';
const attrs=['placeholder','aria-label','alt','title'];
function load(code){
  if(!cache.has(code))cache.set(code,fetch(new URL('./i18n/'+code+'.json',import.meta.url)).then(r=>{
    if(!r.ok)throw Error('Language pack '+code);
    return r.json();
  }).catch(e=>{cache.delete(code);throw e}));
  return cache.get(code);
}
function lookup(k){
  if(Object.hasOwn(dict,k))return dict[k];
  if(Object.hasOwn(fallback,k))return fallback[k];
}
export function t(value){
  if(language==='pt-BR'||typeof value!=='string')return value;
  const key=clean(value);
  if(!key)return value;
  let tr=lookup(key);
  if(!tr){
    tr=key.split(/( · | ↗| \+ |: | \| )/).map(part=>{
      if(part==='E' && key.startsWith('E · '))return part;
      const direct=lookup(part);
      if(direct)return direct;
      const match=part.match(/^([^\d#]+?)\s+([#\d].*)$/);
      if(match&&lookup(match[1]))return lookup(match[1])+' '+match[2];
      return part;
    }).join('');
    if(tr===key)return value;
  }
  return value.replace(value.trim(),()=>tr);
}
function localize(node,attr){
  const current=attr?node.getAttribute(attr):node.data;
  if(!current?.trim())return;
  let record=original.get(node);
  const old=record?.[attr];
  const source=old?.display===current?old.source:current;
  if(old?.display===current && old.version===version)return;
  const display=t(source);
  if(display===current)return;
  if(!record)original.set(node,record={});
  record[attr]={source,display,version};
  if(attr)node.setAttribute(attr,display);
  else{
    const option=node.parentElement;
    if(option?.tagName==='OPTION'&&!option.hasAttribute('value'))option.value=option.value;
    node.data=display;
  }
}
const manual=new Map();
function scan(node){
  if(node.nodeType===3){localize(node);return}
  if(node.nodeType===1){
    if(node.matches(ignored))return;
    for(const attr of attrs)if(node.hasAttribute(attr))localize(node,attr);
    if(document.body.id==='top'&&node.matches('p,li,td')&&node.children.length&&[...node.children].every(c=>c.matches('strong,b,em,i')&&!c.children.length)){
      const source=clean(node.textContent);
      if(lookup(source)){manual.set(node,[...node.childNodes]);node.textContent=t(source);return}
    }
  }
  for(const child of node.childNodes)scan(child);
}
const observer=typeof MutationObserver!=='undefined'&&new MutationObserver(records=>{
  const pending=new Set();
  for(const r of records){
    if(r.type==='childList'){for(const n of r.addedNodes)pending.add(n)}
    else pending.add(r.target);
  }
  for(const n of pending){
    if(!n.isConnected||n.parentElement?.closest(ignored)||pending.has(n.parentNode))continue;
    scan(n);
  }
});
function observe(root){
  observer.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs});
}
export function translateRoot(root){
  roots.add(root);scan(root);observe(root);
}
async function change(code,persist){
  const stamp=++version;
  const english=code==='pt-BR'?{}:await load('en');
  const next=code==='pt-BR'?{}:await load(code).catch(()=>{code='en';return english});
  if(stamp!==version)return;
  observer.disconnect();
  for(const [node,children] of manual)node.replaceChildren(...children);
  manual.clear();
  dict=next;fallback=english;language=code;
  document.documentElement.lang=code;
  for(const el of document.querySelectorAll('[data-language]')){
    el.value=code;
    el.title=languages[code];
  }
  const title=document.querySelector('#title');
  if(stamp===1&&title&&title.value===title.defaultValue)title.defaultValue=title.value=t('Ilha dos cristais');
  for(const root of roots){scan(root);observe(root)}
  if(persist)try{localStorage.setItem(preference,code)}catch{}
  window.dispatchEvent(new CustomEvent('miau-language',{detail:code}));
}
export async function initLanguages(){
  roots.add(document);
  let code='en';
  try{const saved=localStorage.getItem(preference);if(Object.hasOwn(languages,saved))code=saved}catch{}
  for(const el of document.querySelectorAll('[data-language]')){
    for(const [key,label] of Object.entries(languages))el.add(new Option(label,key));
    el.onchange=()=>change(el.value,true);
  }
  for(const method of ['alert','confirm','prompt']){
    const native=window[method].bind(window);
    window[method]=(message,...args)=>native(t(message),...args);
  }
  try{await change(code,false)}catch(e){console.warn(e);await change('pt-BR',false)}
}
