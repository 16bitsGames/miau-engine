import {achievements} from './achievement-list.js';
import {localUnlocks} from './achievements.js';

export let catalog;
export function setCatalog(list){catalog=list}
export function badgeOptions(action){
  const options=(catalog||[]).map(a=>[a.id,a.name+' · '+a.points+' G']);
  if(!options.some(([id])=>id===action.text))options.unshift([action.text,action.text+' ⚠']);
  return options;
}
// Legacy drafts only. Keep their original unlock keys until the author edits the catalog.
function legacy(scene){
  const items=new Map(),stack=[scene];
  function add(id,points=25){
    if(!id?.trim()||id.trim().length>60||points<1||points>100)return;
    const key=id.trim().toLowerCase();
    if(!items.has(key))items.set(key,{id:id.trim(),name:id.trim(),description:'',points});
  }
  while(stack.length){
    const node=stack.pop();
    if(node.action==='unlockAchievement')add(node.text,node.amount);
    if(typeof node.code==='string'&&node.bindings){
      for(const m of node.code.matchAll(/Game\.[Uu]nlockAchievement\(\s*(['"])(.*?)\1\s*(?:,\s*(\d+)\s*)?\)/g))add(m[2],Number(m[3]||25));
    }
    for(const v of Object.values(node))if(v&&typeof v==='object')stack.push(v);
  }
  return [...items.values()];
}
export function setupBadges({scene,change,world,demo,account,offline}){
  const $=id=>document.getElementById(id);
  const dialog=$('badges-dialog'),form=$('badge-form'),fields=form.elements;
  const list=$('badge-list'),progress=$('badge-progress');
  const saved=()=>catalog??legacy(scene());
  const builtins=achievements.filter(a=>a.game===demo);
  const element=(tag,text,parent)=>{
    const el=document.createElement(tag);
    el.textContent=text;parent.append(el);return el;
  };
  function render(edit,unlocked=new Set()){
    const custom=saved(),all=[...builtins,...custom];
    const got=a=>unlocked.has(a.id.toLowerCase());
    const total=items=>items.reduce((n,a)=>n+a.points,0);
    const earned=all.filter(got);
    progress.textContent=edit?all.length+' · '+total(all)+' G':earned.length+' / '+all.length+'   ·   '+total(earned)+' / '+total(all)+' G';
    list.replaceChildren();
    if(!all.length)element('p','Nenhuma conquista cadastrada.',list);
    for(const a of edit?all:[...earned,...all.filter(a=>!got(a))]){
      const row=element('article','',list);
      row.classList.toggle('earned',got(a));
      element('span',edit?'◆':got(a)?'🏆':'🔒',row);
      const body=element('div','',row);body.translate=false;
      element('b',a.name,body);
      if(a.description)element('small',a.description,body);
      if(edit)element('code',a.id,body);
      else element('small',got(a)?'Unlocked':'Available',body);
      element('strong',a.points+' G',row);
      if(edit&&!builtins.includes(a)){
        const editButton=element('button','Editar',row);
        editButton.onclick=()=>{
          fields.key.value=a.id;fields.key.readOnly=true;
          fields.title.value=a.name;fields.description.value=a.description;fields.points.value=a.points;
          fields.title.focus();
        };
        element('button','Excluir',row).onclick=()=>{
          if(!confirm('Excluir conquista?'))return;
          form.reset();change(custom.filter(b=>b!==a));render(true);
        };
      }
    }
  }
  form.onreset=()=>{fields.key.readOnly=false;fields.key.setCustomValidity('')};
  fields.key.oninput=()=>fields.key.setCustomValidity('');
  form.onsubmit=e=>{
    e.preventDefault();
    const id=fields.key.value.trim(),name=fields.title.value.trim(),items=saved();
    if(!id||!name){fields.key.value=id;fields.title.value=name;form.reportValidity();return}
    const key=id.toLowerCase();
    if(!fields.key.readOnly&&[...items,...builtins].some(a=>a.id.toLowerCase()===key)){
      fields.key.setCustomValidity('ID already in use');fields.key.reportValidity();return;
    }
    const item={id,name,description:fields.description.value.trim(),points:fields.points.valueAsNumber};
    if(!fields.key.readOnly&&items.length>=200){alert('Maximum 200 achievements');return}
    change(fields.key.readOnly?items.map(a=>a.id===id?item:a):[...items,item]);
    form.reset();render(true);
  };
  $('edit-badges').onclick=()=>{
    form.reset();form.hidden=false;render(true);dialog.showModal();
  };
  $('view-badges').onclick=async()=>{
    form.hidden=true;
    const local=()=>localUnlocks(world,account());
    render(false,local());dialog.showModal();
    if(offline||!account()||(!world&&!builtins.length))return;
    try{
      const response=await fetch('/api/achievements'+(world?'?world='+encodeURIComponent(world):''));
      if(!response.ok)throw Error();
      const {unlocked}=await response.json();
      if(dialog.open&&form.hidden)render(false,new Set([...local(),...unlocked]));
    }catch{progress.textContent+=' · Offline'}
  };
}
