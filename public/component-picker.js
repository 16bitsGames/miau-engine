import {t} from './i18n.js';

export const tweenSlots=['tween','tween2'];
const byId=id=>document.getElementById(id);

export function setupComponentPicker(vector=false){
  const prefix=vector?'vector-':'';
  const panel=byId(vector?'vector-properties':'object-components');
  const settings=byId(prefix+'tween-settings');
  const second=settings.previousElementSibling.cloneNode(true);
  const controls=settings.cloneNode(true);
  for(const root of [second,controls]){
    for(const el of [root,...root.querySelectorAll('[id]')]){
      if(el.id)el.id=el.id.replace('tween-','tween2-');
    }
  }
  settings.after(second,controls);
  const add=document.createElement('button');
  add.type='button';
  add.className='component-add';
  add.textContent='Adicionar Componente';
  panel.append(add);
  const entries=[];
  function register(input,sections=[],defaultValue=true){
    const label=input.closest('label');
    const heading=document.createElement('div');
    heading.className='component-heading';
    const name=document.createElement('strong');
    const remove=document.createElement('button');
    remove.type='button';
    remove.textContent='×';
    heading.append(name,remove);
    const card=document.createElement('section');
    card.className='component-card';
    card.append(heading,...sections);
    label.classList.add('component-source');
    add.before(card);
    const active=()=>input.type==='checkbox'?input.checked:Number(input.value)>0;
    function toggle(on){
      if(input.type==='checkbox')input.checked=on;
      else input.value=on?defaultValue:0;
      input.dispatchEvent(new Event('change',{bubbles:true}));
    }
    remove.onclick=()=>toggle(false);
    const slot=tweenSlots.findIndex(key=>input.id===prefix+key+'-enabled');
    const title=()=>slot<0?label.textContent.trim():'Tween '+(slot+1);
    entries.push({input,card,slot,active,title,available:()=>!label.hidden&&!input.disabled&&!active(),toggle,refresh(){
      card.hidden=!active()||label.hidden;
      name.textContent=title();
      remove.title=t('Remover componente')+' · '+name.textContent;
      remove.setAttribute('aria-label',remove.title);
    }});
  }
  for(const input of panel.querySelectorAll('label > input[id$="-enabled"]')){
    const id=input.id.replace(/-enabled$/,'-settings').replace('particles-settings','particle-settings');
    register(input,byId(id)?[byId(id)]:[]);
  }
  if(vector){
    const field=k=>panel.querySelector('[data-field="'+k+'"]');
    register(field('collision'));
    register(field('spawn'));
    register(field('receivesDamage'),['damageMultiplier','maxHealth'].map(k=>field(k).closest('label')));
    const damage=field('touchDamage');
    const copy=damage.closest('label').cloneNode(true);
    copy.querySelector('small').remove();
    damage.closest('label').querySelector('small').remove();
    copy.querySelector('input').removeAttribute('data-field');
    register(damage,[copy,field('damageInterval').closest('label')],10);
    copy.querySelector('input').onchange=e=>{
      e.stopPropagation();
      damage.value=e.target.value;
      damage.dispatchEvent(new Event('change',{bubbles:true}));
    };
    entries.at(-1).sync=()=>copy.querySelector('input').value=damage.value;
  }
  const dialog=byId('component-picker'),search=byId('component-search'),list=byId('component-options');
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  add.onclick=()=>{
    const options=entries.filter(e=>e.available());
    const first=options.find(e=>e.slot>=0);
    function draw(){
      list.replaceChildren();
      for(const entry of options){
        if(entry.slot>=0&&entry!==first)continue;
        const text=entry.slot>=0?'Tween':entry.title();
        if(!normalize(text).includes(normalize(search.value.trim())))continue;
        const button=document.createElement('button');
        button.type='button';
        button.textContent=text;
        button.dataset.component=entry.input.id||entry.input.dataset.field;
        button.onclick=()=>{
          dialog.close();
          entry.toggle(true);
          entry.card.scrollIntoView({block:'nearest'});
        };
        list.append(button);
      }
      byId('component-empty').hidden=Boolean(list.childElementCount);
    }
    search.value='';
    search.oninput=draw;
    draw();
    dialog.showModal();
    search.focus();
  };
  return ()=>{
    for(const entry of entries){entry.sync?.();entry.refresh()}
    add.disabled=!entries.some(e=>e.available());
  };
}
