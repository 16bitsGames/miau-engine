import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {importThreeScene} from '../three-import.js';

import {createKittenCelebrations,celebrationAmplitude} from './cats/kitten-celebrations.js';
import clues from './cats/garden-clues.js';
let ui;
const storageKey='miau.local.cats.garden.v1';
export function gardenScene(objects){
 return Boolean(levelOf(objects));
}
export function levelOf(objects){
 for(const o of objects){
  const match=/^cats-(garden|level-(\d+))-/.exec(o.assetId);
  if(match)return Number(match[2]||1);
 }
 return 0;
}
export function gardenLayout(objects,layout){
 return layout&&gardenScene(objects)?{...layout,mode:'hud'}:layout;
}
async function projectStore(mode,data){
 const db=await new Promise((ok,fail)=>{
  const req=indexedDB.open('miau-cats-scenes',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('projects');
  req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
 });
 try{return await new Promise((ok,fail)=>{
  const tx=db.transaction('projects',mode),store=tx.objectStore('projects');
  const req=data?store.put(data,storageKey):store.get(storageKey);
  tx.oncomplete=()=>ok(req.result);tx.onabort=()=>fail(tx.error);
 })}finally{db.close()}
}
export async function saveGarden(scene){await projectStore('readwrite',scene)}
export function newRun(start=1,test=false){
 return {active:start,unlocked:start,test,states:new Map(),secrets:new Set(),rewards:new Set(),muted:false};
}
export function resumeRun(start=1,test=false,storage){
 const run=newRun(start,test);
 const key='miau.cats.progress.v1.'+(test?'test':'play');
 const validLevel=n=>Number.isInteger(n)&&n>=1&&n<=15;
 const ids=(list,valid)=>new Set(Array.isArray(list)?list.filter(valid):[]);
 const catId=n=>Number.isInteger(n)&&n>=0&&n<15;
 const secretIds=['lantern','baker','navigator','captain','botanist','tinkerer'];
 try{
  storage??=globalThis.localStorage;
  const data=JSON.parse(storage.getItem(key)||'null');
  if(data?.version===1){
   if(validLevel(data.unlocked))run.unlocked=Math.max(start,data.unlocked);
   run.muted=data.muted===true;
   run.secrets=ids(data.secrets,n=>secretIds.includes(n));
   run.rewards=ids(data.rewards,validLevel);
   for(let n=1;n<=15;n++){
    const state=data.levels?.[n];
    if(!state)continue;
    const found=ids(state.found,catId),opened=ids(state.opened,catId);
    run.states.set(n,{found,opened});
    if(found.size===15){
     run.rewards.add(n);
     run.unlocked=Math.max(run.unlocked,Math.min(15,n+1));
    }
   }
   if(validLevel(data.active)&&(test||data.active<=run.unlocked))run.active=data.active;
  }
 }catch(error){console.warn('Não foi possível recuperar o progresso do Cats3d.',error)}
 run.save=()=>{
  const levels={};
  for(const [n,state] of run.states)levels[n]={found:[...state.found],opened:[...state.opened]};
  try{
   storage.setItem(key,JSON.stringify({version:1,levels,active:run.active,unlocked:run.unlocked,
    secrets:[...run.secrets],rewards:[...run.rewards],muted:run.muted}));
   return true;
  }catch(error){
   if(!run.saveFailed)console.warn('Não foi possível salvar o progresso do Cats3d.',error);
   run.saveFailed=true;return false;
  }
 };
 return run;
}
export async function gardenExample(makeId,catalog){
 ui=await import('./cats-hud.js');

 const response=await fetch('/examples/cats/garden.json');
 if(!response.ok)throw Error('Execute node tools/import-cats.mjs');
 const objects=importThreeScene(await response.json(),catalog,makeId,'cats-garden');
 const saved=await projectStore('readonly').catch(()=>null)??JSON.parse(localStorage.getItem(storageKey)||'null');
 const project=firstScene(saved,objects);
 project.firstSceneName??='01 · '+ui.levelName(1);
 project.scenes??=[];
 const levels=Array.from({length:14},(_,i)=>i+2);
 const imported=await Promise.all(levels.map(async level=>{
  const res=await fetch('/examples/cats/level-'+level+'.json');
  if(!res.ok)throw Error('Fase '+level+' indisponível');
  const objects=importThreeScene(await res.json(),catalog,makeId,'cats-level-'+level);
  const night=[4,8,15].includes(level);
  return {id:makeId(),name:String(level).padStart(2,'0')+' · '+ui.levelName(level),objects,
   vector:ui.template(undefined,level),category:'aventura',playerSettings:{enabled:false},hud:{health:false},
   lighting:{sky:night?'#202b49':'#afe1fa',ambient:night?1.55:2.15,sun:night?1.2:1.75,shadows:true,fog:false}};
 }));
 for(const entry of imported)if(!project.scenes.some(o=>levelOf(o.objects)===levelOf(entry.objects)))project.scenes.push(entry);
 return project;
}
function firstScene(saved,objects){
 if(saved){
  const data=saved;
  if(!data.vector?.pages)data.vector=ui.template(data.vector);
  else if(data.vector.elements.some(o=>o.id==='garden-portrait0'&&o.image?.endsWith('_wat.png')&&o.w===319)){
   const defaults=new Map(ui.template().elements.map(o=>[o.id,o]));
   data.vector.elements=data.vector.elements.map(o=>{
    const next=defaults.get(o.id);
    if(!next?.scaleWidth)return o;
    const result={...o,...next,name:o.name,text:o.text};
    if(o.image?.startsWith('data:'))result.image=o.image;
    return result;
   });
  }
  ui.resizeLegacyDialogue(data.vector);
  ui.upgradeCounter(data.vector);
  if(!data.scenes?.some(o=>levelOf(o.objects)===2)){
   const fresh=ui.template();
   for(const o of data.vector.elements){
    if(/^garden-world[0-9]+$/.test(o.id)){o.targetPage='@main';o.alpha=1}
   }
   if(!data.vector.elements.some(o=>o.id==='garden-nextWorld')){
    data.vector.elements=data.vector.elements.filter(o=>o.id!=='garden-winName');
    data.vector.elements.push(fresh.elements.find(o=>o.id==='garden-nextWorld'));
   }
  }
  const items=data.vector.elements;
  if(items.some(o=>o.id==='garden-again'&&o.page==='Figurinha')&&!items.some(o=>o.id==='garden-veil')){
   const old=new Set(['background-Figurinha','close-Figurinha','reward','gift','sticker','again'].map(k=>'garden-'+k));
   const replacement=ui.template().elements.filter(o=>o.page==='Figurinha');
   for(const o of replacement){
    const prior=items.find(v=>v.id===o.id);
    if(prior?.image?.startsWith('data:'))o.image=prior.image;
   }
   data.vector.elements=[...items.filter(o=>!old.has(o.id)),...replacement];
  }
  if(data.vector.elements.some(o=>o.id==='garden-background-Menu'&&o.w===388)&&!data.vector.elements.some(o=>o.id==='garden-veil-Menu')){
   const current=ui.template();
   const pages=new Set(['Menu','Idiomas','Segredos','Mais opções','Como jogar','Conclusão','Reiniciar','Pistas']);
   data.vector.pages=[...new Set([...data.vector.pages,...pages])];
   const old=new Set(['background-Menu','background-Idiomas','background-Segredos','close-Menu','close-Idiomas','close-Segredos','roofOpen','home','restart','sphinxReplay','secrets','in','out','lantern','baker']);
   data.vector.elements=data.vector.elements.filter(o=>!old.has(o.id.slice(7))&&!o.id.startsWith('garden-lang-'));
   data.vector.elements.push(...current.elements.filter(o=>pages.has(o.page)));
  }
  const message=data.vector.elements.find(o=>o.id==='garden-message');
  if(message?.y===414&&!data.vector.elements.some(o=>o.id==='garden-notice')){
   const fresh=ui.template().elements;
   Object.assign(message,fresh.find(o=>o.id===message.id));
   data.vector.elements.splice(data.vector.elements.indexOf(message),0,fresh.find(o=>o.id==='garden-notice'));
  }
  return data;
 }
 return {vector:ui.template(),title:'Cadê os Gatos? · Jardim dos Miaus',objects,category:'aventura',
  lighting:{sky:'#afe1fa',ambient:2.15,sun:1.75,shadows:true,fog:false},
  playerSettings:{enabled:false},hud:{health:false}};
}

export function startGarden(canvas,meshes,{level=1,run=newRun(),go,layout,art=new Map(),scene,restart,createHud=ui?.createHud}={}){
 const camera=new T.PerspectiveCamera(35,canvas.clientWidth/canvas.clientHeight,.1,120);
 const touchAction=canvas.style.touchAction;
 const orbit=new OrbitControls(camera,canvas);
 orbit.enablePan=false;orbit.minDistance=7;orbit.maxDistance=45;
 orbit.minPolarAngle=.29;orbit.maxPolarAngle=1.36;
 const targetY=[0,1,1.1,1.1,3.4,1.7,3.2,1.4,1.7,2.8,2.4,1.5,1.6,1.8,1.8,1.7][level];
 const distance=[0,21,24,24,30,32,31,28,33,33,30,30,30,30,30,30][level];
 orbit.target.set(0,targetY,0);
 camera.position.set(10,13,14).multiplyScalar(Math.max(1,.95*canvas.clientHeight/canvas.clientWidth));
 orbit.update();
 if(level>1){
  const pitch=level===4?.48:level===5?.72:.69;
  camera.position.setFromSphericalCoords(Math.min(45,distance*Math.max(1,.95/camera.aspect)),Math.PI/2-pitch,level===5?.85:.68).add(orbit.target);
  orbit.update();
 }
 orbit.saveState();
 const oldCursor=canvas.style.cursor,background=scene?.background;
 let sky;
 if(scene){
  const gradient=document.createElement('canvas');gradient.width=1;gradient.height=256;
  const ctx=gradient.getContext('2d'),paint=ctx.createLinearGradient(0,0,0,256);
  const night=[4,8,15].includes(level);
  paint.addColorStop(0,night?'#171d34':'#abc7fb');paint.addColorStop(1,night?'#47547c':'#9ffaf6');
  ctx.fillStyle=paint;ctx.fillRect(0,0,1,256);
  sky=new T.CanvasTexture(gradient);sky.colorSpace=T.SRGBColorSpace;scene.background=sky;
  canvas.style.cursor='none';
 }
 const residents=[],covers=[],moves=[],bonuses=[],opened=new Set(),found=new Set(),bonus=new Set();
 const roots=[...meshes.values()],snapshots=[],owners=new Map();
 for(const root of roots)root.traverse(o=>{
  const d=o.userData;
  if(d.resident!==undefined){
   residents.push(o);o.traverse(child=>owners.set(child,o));
  }
  else if(d.cover)covers.push(o);
  else if(d.slide)moves.push(o);
  else if(d.bonus)bonuses.push(o);
  else return;
  snapshots.push([o,o.position.clone(),o.rotation.clone(),o.visible,o.scale.clone()]);
 });
 residents.sort((a,b)=>a.userData.resident-b.userData.resident);
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
 const celebrations=createKittenCelebrations({THREE:T});
 function celebrate(g,id){
  const cat={g,id};
  celebrations.play(cat,{reduced,amplitude:celebrationAmplitude(cat,level),level});
 }
 const ring=new T.Mesh(new T.TorusGeometry(.36,.025,10,48),new T.MeshBasicMaterial({color:0xedb24e,transparent:true,opacity:.95,depthTest:false,depthWrite:false}));
 ring.name='Dica';ring.rotation.x=-Math.PI/2;ring.renderOrder=10;ring.visible=false;
 ring.raycast=()=>{};scene?.add(ring);
 let nextHint=0,until=0,focus=null;
 function cancelFocus(){focus=null}
 orbit.addEventListener('start',cancelFocus);
 function pointAt(cat){
  const point=cat.getWorldPosition(new T.Vector3());
  ring.position.copy(point);ring.position.y+=.05;
  ring.visible=true;until=performance.now()+9000;
  const start=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
  const delta=Math.atan2(point.x,point.z)-start.theta;
  focus={start,turn:Math.atan2(Math.sin(delta),Math.cos(delta)),time:0};
 }
 function animate(dt){
  if(focus){
   const {start,turn}=focus;
   focus.time+=dt;
   const k=reduced||focus.time>=.85?1:1-Math.exp(-9*focus.time);
   const radius=Math.max(distance,canvas.clientWidth<800?25:21);
   camera.position.setFromSphericalCoords(T.MathUtils.lerp(start.radius,radius,k),
    T.MathUtils.lerp(start.phi,Math.PI/2-.65,k),start.theta+turn*k).add(orbit.target);
   orbit.update();
   if(k===1)focus=null;
  }
  const now=performance.now();
  if(now>=until)ring.visible=false;
  if(ring.visible)ring.scale.setScalar(reduced?1:1+Math.sin(now*.005)*.18);
  celebrations.update(dt);
  for(const mark of markers){
   mark.userData.bump=Math.max(0,mark.userData.bump-dt*1.3);
   mark.scale.setScalar(.741+.1365*Math.sin(mark.userData.bump*Math.PI));
   if(!reduced)mark.position.y=.96+Math.sin(now*.002+mark.parent.userData.resident)*.025;
  }
 }
 const saved=run.states.get(level)??{found:new Set(),opened:new Set()};
 run.states.set(level,saved);
 run.active=level;
 function persist(){
  if(run.save?.()===false)hud.saveWarning?.();
 }
 for(const key of run.secrets)bonus.add(key);
 let inside=false,muted=run.muted,last=-1;
 const clips=new Map();
 function stopSounds(){for(const a of clips.values())a.pause()}
 function play(file){
  if(muted||document.hidden)return;
  if(!clips.has(file))clips.set(file,new Audio('/examples/cats/'+file));
  const a=clips.get(file);a.volume=file==='foliage_interact.mp3'?1:.55;a.currentTime=0;a.play().catch(()=>{});
 }
 function meow(){
  const variants=['prr_1','prr_2','prr_3','short','short_2'];
  last=last<0?Math.floor(Math.random()*5):(last+1+Math.floor(Math.random()*4))%5;
  play('cat_meow_'+variants[last]+'.mp3');
 }
 function update(){
  for(const o of covers)o.visible=!inside;
  for(const o of residents){
   const id=o.userData.resident;
   o.visible=!(inside&&id===0)&&(!moves.some(m=>m.userData.slide.id===id)||opened.has(id));
  }
  for(const o of bonuses)o.visible=bonus.has(o.userData.bonus);
  hud.update({count:found.size,total:residents.length,inside,muted,secrets:[...bonus],maxSecrets:6});
 }
 function adjust(turn,factor){
  cancelFocus();
  const offset=camera.position.clone().sub(orbit.target).applyAxisAngle(new T.Vector3(0,1,0),turn).multiplyScalar(factor);
  camera.position.copy(orbit.target).add(offset);orbit.update();
 }
 const hud=createHud(canvas,art,{
  level,run,go,
  roof(){inside=!inside;update()},
  mute(){run.muted=muted=!muted;stopSounds();update();persist()},
  rotate:dir=>adjust(dir*Math.PI/4,1),zoom:factor=>adjust(0,factor),
  home:()=>{cancelFocus();orbit.reset()},restart(){run.states.delete(level);persist();restart()},click:()=>play('bubble_solo_click.mp3'),
  hint(){
   const remaining=residents.filter(o=>!found.has(o));
   const cat=remaining.length?remaining[nextHint++%remaining.length]:null;
   if(!cat)return;
   const id=cat.userData.resident;
   if(inside&&id===0){inside=false;update()}
   if(level===1&&!inside&&(id===8||id===10)){inside=true;update()}
   pointAt(cat);
   const slide=moves.find(m=>m.userData.slide.id===id)?.userData.slide;
   return {id,clue:level===1?clues[id]:cat.userData.clue,name:cat.name.split(' · ').pop(),prefix:slide?.prefix||'garden',locked:!opened.has(id)&&(slide?.key||({2:'leaf',7:'mailbox',8:'curtain'})[id])};
  }
 },layout);
 const markers=[];
 const icon=scene?new T.TextureLoader().load(art.get('sprt_icon_found.png')||'/examples/cats/ui/art/sprt_icon_found.png'):null;
 if(icon)icon.colorSpace=T.SRGBColorSpace;
 const ray=new T.Raycaster(),points=new Map(),painted=[];
 function reveal(id){
  opened.add(id);saved.opened.add(id);
  for(const o of moves){
   const m=o.userData.slide;
   if(m.id!==id)continue;
   if(m.axis==='rotationX')o.rotation.x+=m.delta;
   else if(m.axis==='rotationZ')o.rotation.z+=m.delta;
   else if(m.axis==='scaleY')o.scale.y+=m.delta;
   else o.position[m.axis]+=m.delta;
  }
 }
 function markFound(cat,animate){
   found.add(cat);saved.found.add(cat.userData.resident);if(animate){meow();
   ring.visible=false;until=0;
   celebrate(cat,cat.userData.resident);
   hud.found?.(cat.name.split(' · ').pop());
   }
   if(icon){
    const marker=new T.Sprite(new T.SpriteMaterial({map:icon,depthTest:false,depthWrite:false,toneMapped:false}));
    marker.userData.bump=reduced||!animate?0:1;marker.position.y=.96;marker.scale.setScalar(.741);marker.renderOrder=12;marker.raycast=()=>{};
    cat.add(marker);markers.push(marker);
   }
   cat.traverse(o=>{
    if(!o.isMesh||!o.material.emissive)return;
    painted.push([o.material,o.material.emissive.clone(),o.material.emissiveIntensity]);
    o.material.emissive.set('#22dfac');o.material.emissiveIntensity=.8;
   });
 }
 for(const m of moves)if(saved.found.has(m.userData.slide.id))saved.opened.add(m.userData.slide.id);
 for(const id of saved.opened)if(!opened.has(id))reveal(id);
 for(const cat of residents)if(saved.found.has(cat.userData.resident))markFound(cat,false);
 function down(e){if(hud.values?.page)return;points.set(e.pointerId,points.size?null:[e.clientX,e.clientY]);if(points.size>1)for(const k of points.keys())points.set(k,null)}
 function move(e){const p=points.get(e.pointerId);if(p&&Math.hypot(e.clientX-p[0],e.clientY-p[1])>5)points.set(e.pointerId,null)}
 function up(e){if(hud.values?.page){points.delete(e.pointerId);return}
  move(e);const p=points.get(e.pointerId);points.delete(e.pointerId);
  if(!p||e.type==='pointercancel'||e.button!==0)return;
  const r=canvas.getBoundingClientRect();
  camera.updateMatrixWorld();
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera);
  const hit=ray.intersectObjects(roots,true).find(h=>{
   for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
   return true;
  });
  const d=hit?.object.userData??{};
  if(d.gardenTrigger!==undefined&&!opened.has(d.gardenTrigger)){
   const id=d.gardenTrigger;
   reveal(id);persist();hud.opened?.();
   play(id===7?'wood.wav':id===2?'foliage_interact.mp3':'bubble_solo_click.mp3');
  }else if(d.secretTrigger&&!bonus.has(d.secretTrigger)){
   const secret=bonuses.find(o=>o.userData.bonus===d.secretTrigger);
   if(secret)celebrate(secret,d.secretTrigger);
   run.secrets.add(d.secretTrigger);bonus.add(d.secretTrigger);persist();if(d.secretTrigger==='lantern')play('foliage_interact.mp3');meow();
  }else if(owners.has(hit?.object)&&!found.has(owners.get(hit.object))){
   const cat=owners.get(hit.object);
   if(!cat?.visible)return;
   markFound(cat,true);
   if(found.size===residents.length){
    run.unlocked=Math.max(run.unlocked,Math.min(15,level+1));
    run.rewards.add(level);
   }
   persist();
   update();
   hud.burst?.(e.clientX,e.clientY);
   if(found.size===residents.length)hud.win();
   return;
  }else play(d.foliage?'foliage_interact.mp3':'bubble_solo_click.mp3');
  update();

 }
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up};
 for(const [type,fn] of Object.entries(events))canvas.addEventListener(type,fn,true);
 document.addEventListener('visibilitychange',stopSounds);
 update();persist();
 return {
  hud,view(aspect,dt=0){animate(dt);orbit.enabled=!hud.values?.page;hud.frame?.(dt);if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix()}return camera},
  dispose(){
   for(const [type,fn] of Object.entries(events))canvas.removeEventListener(type,fn,true);
   document.removeEventListener('visibilitychange',stopSounds);
   celebrations.clear();ring.removeFromParent();ring.geometry.dispose();ring.material.dispose();
   orbit.removeEventListener('start',cancelFocus);
   stopSounds();orbit.dispose();canvas.style.touchAction=touchAction;canvas.style.cursor=oldCursor;hud.dispose();
   for(const marker of markers){marker.removeFromParent();marker.material.dispose()}
   if(scene){scene.background=background;sky.dispose();icon.dispose()}
   for(const [o,pos,rot,visible,scale] of snapshots){o.scale.copy(scale);o.position.copy(pos);o.rotation.copy(rot);o.visible=visible}
   for(const [m,c,i] of painted){m.emissive.copy(c);m.emissiveIntensity=i}
  }
 };
}
