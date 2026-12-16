// Touch uses the same action names as the standard gamepad.
const icons={
  jump:['Pular','M12 20V4m-7 7 7-7 7 7M4 21h16'],
  attack:['Atacar','M5 19 19 5M4 14l6 6M8 15l1-5 10-7 2 2-7 10-5 1M3 21l3-3'],
  interact:['Interagir','M8 13V5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v3-2a1.5 1.5 0 0 1 3 0v3-1a1.5 1.5 0 0 1 3 0v4q0 4-3 6H9L3 14q-1-3 2-2l3 2'],
  run:['Correr','M3 6l6 6-6 6m10-12 6 6-6 6'],
  crouch:['Agachar','M4 21h16M12 3v13m-6-6 6 6 6-6'],
  inventory:['Inventário','M5 20V10a7 7 0 0 1 14 0v10q-7 2-14 0M9 9h6M8 20v-6h8v6'],
  up:['Lanterna','M6 3h12v4l-3 4v10H9V11L6 7ZM6 7h12m-6 6v2'],
  camera:['Alternar câmera','M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  brake:['Frear','M7 5v14M17 5v14']
};

export function createTouchInput(viewport,canvas){
  const root=document.createElement('div');
  root.id='touch-controls';
  root.hidden=true;
  const stick=document.createElement('div');
  stick.className='touch-stick';
  stick.setAttribute('aria-label','Mover');
  const knob=document.createElement('span');
  stick.append(knob);
  const tools=document.createElement('div');
  tools.className='touch-tools';
  const shortcuts=document.createElement('div');
  shortcuts.className='touch-shortcuts';
  root.append(stick,tools,shortcuts);
  viewport.append(root);
  const buttons={},pointers=new Map();
  let touch=matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints>0 && !matchMedia('(hover:hover)').matches);
  let x=0,y=0,dx=0,dy=0,look,drag,run=false,queued={},layout='';
  const svg=key=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key][1]+'"/></svg>';
  for(const [key,[label]] of Object.entries(icons)){
    if(key==='brake')continue;
    const button=document.createElement('button');
    button.type='button';
    button.dataset.control=key;
    button.setAttribute('aria-label',label);
    button.innerHTML=svg(key);
    buttons[key]=button;
    (['inventory','up','camera'].includes(key)?tools:root).append(button);
    button.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,key);
      queued[key]=true;
      if(key==='run'){
        run=!run;
        button.setAttribute('aria-pressed',String(run));
      }else button.classList.add('held');
    };
  }
  function setShortcuts(rules){
    const keys=new Set(rules.filter(r=>r.event==='keyPressed').map(r=>r.inputKey??'q'));
    shortcuts.replaceChildren();
    for(const key of keys){
      if([' ','f','e'].includes(key))continue;
      const button=document.createElement('button');
      button.type='button';
      button.translate=false;
      button.textContent=key.toUpperCase();
      button.onclick=()=>{queued['key:'+key]=true};
      shortcuts.append(button);
    }
  }
  function moveStick(e){
    const a=(e.clientX-drag.x)/drag.radius,b=(e.clientY-drag.y)/drag.radius;
    const length=Math.hypot(a,b),factor=Math.max(1,length);
    x=length>.13?a/factor:0;
    y=length>.13?b/factor:0;
    knob.style.transform='translate('+x*drag.radius+'px,'+y*drag.radius+'px)';
  }
  stick.onpointerdown=e=>{
    if(drag || e.button!==0)return;
    e.preventDefault();
    stick.setPointerCapture(e.pointerId);
    const r=stick.getBoundingClientRect();
    drag={id:e.pointerId,x:r.left+r.width/2,y:r.top+r.height/2,radius:r.width*.34};
    moveStick(e);
  };
  stick.onpointermove=e=>{if(drag?.id===e.pointerId)moveStick(e)};
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touch=true},true);
  canvas.addEventListener('pointerdown',e=>{
    if(root.hidden || e.pointerType!=='touch' || look)return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    look={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointermove',e=>{
    if(look?.id!==e.pointerId)return;
    dx+=e.clientX-look.x;dy+=e.clientY-look.y;
    look.x=e.clientX;look.y=e.clientY;
  });
  function end(e){
    const id=e.pointerId;
    if(drag?.id===id){drag=null;x=y=0;knob.style.transform=''}
    if(look?.id===id)look=null;
    const key=pointers.get(id);
    if(!key)return;
    pointers.delete(id);
    if(e.type==='pointercancel')delete queued[key];
    if(![...pointers.values()].includes(key))buttons[key].classList.remove('held');
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,end,true);
  function reset(){
    drag=look=null;
    x=y=dx=dy=0;run=false;queued={};
    pointers.clear();
    knob.style.transform='';
    buttons.run.setAttribute('aria-pressed','false');
    for(const button of Object.values(buttons))button.classList.remove('held');
  }
  window.addEventListener('blur',reset);
  window.addEventListener('resize',reset);
  document.addEventListener('visibilitychange',reset);
  root.oncontextmenu=e=>e.preventDefault();
  function sample(enabled,vehicle,inventory,light,camera){
    if(!enabled || !touch){
      if(!root.hidden){reset();root.hidden=true;viewport.classList.remove('touch-playing')}
      return null;
    }
    if(root.hidden){root.hidden=false;viewport.classList.add('touch-playing')}
    const mode=[vehicle,inventory,light,camera].join();
    if(layout!==mode){
      layout=mode;
      buttons.inventory.hidden=!inventory;
      buttons.up.hidden=!light;
      buttons.camera.hidden=!camera;
      buttons.attack.hidden=buttons.crouch.hidden=buttons.run.hidden=vehicle;
      buttons.jump.innerHTML=svg(vehicle?'brake':'jump');
      buttons.jump.setAttribute('aria-label',icons[vehicle?'brake':'jump'][0]);
    }
    if(!drag&&!dx&&!dy&&!run&&!pointers.size&&!Object.keys(queued).length)return null;
    const held={run};
    for(const key of pointers.values())if(key!=='run')held[key]=true;
    const frame={touch:true,x,y,held,justPressed:queued,lookX:dx,lookY:dy};
    queued={};dx=dy=0;
    return frame;
  }
  return {sample,reset,setShortcuts,get available(){return touch},get visible(){return !root.hidden}};
}
