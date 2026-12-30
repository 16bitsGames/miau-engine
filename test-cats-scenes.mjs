import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {importThreeScene,instantiateThree} from './public/three-import.js';
import {startGarden,resumeRun,levelOf} from './public/examples/cats.js';

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
let run=resumeRun(2,false,storage);
run.secrets.add('lantern');run.secrets.add('baker');
for(let level=2;level<=15;level++){
const catalog=new Map(),meshes=new Map(),roots=[];
const objects=importThreeScene(JSON.parse(readFileSync('public/examples/cats/level-'+level+'.json')),catalog,T.MathUtils.generateUUID,'cats-level-'+level);
for(const obj of objects){
 const root=instantiateThree(catalog.get(obj.assetId).threeTemplate);
 root.position.set(obj.x,obj.y,obj.z);
 root.updateMatrixWorld(true);
 meshes.set(obj.id,root);roots.push(root);
}
const buttons=[{},{}],label={},noop=()=>{},listeners={};
const bar={style:{},firstChild:label,querySelectorAll:()=>buttons,remove:noop};
globalThis.document={createElement:()=>bar,addEventListener:noop,removeEventListener:noop,hidden:false};
globalThis.Audio=class{play(){return Promise.resolve()}pause(){}};
const canvas={style:{},clientWidth:1000,clientHeight:800,ownerDocument:document,parentElement:{append:noop},
 addEventListener(type,fn,capture){if(capture===true)listeners[type]=fn},removeEventListener:noop,
 getBoundingClientRect:()=>({left:0,top:0,width:1000,height:800})};
assert.equal(levelOf(objects),level);
assert.equal(run.unlocked,level);
const game=startGarden(canvas,meshes,{level,run,createHud(_,art,actions){
 buttons[0].onclick=actions.roof;buttons[1].onclick=actions.hint;
 return {update(s){label.textContent=s.count+'/'+s.total+' '+s.secrets.length+'/'+s.maxSecrets},win:noop,dispose:noop};
}}),cam=game.view(1.25),ray=new T.Raycaster();
function click(key,id){
 const targets=[];
 for(const root of roots)root.traverseVisible(o=>{if(o.isMesh&&o.userData[key]===id)targets.push(new T.Box3().setFromObject(o).getCenter(new T.Vector3()))});
 for(let i=0;i<48;i++)for(const pitch of [.55,.3,.95,1.23]){
  cam.position.setFromSphericalCoords(25,Math.PI/2-pitch,i*Math.PI/24).y+=1;
  cam.lookAt(0,2,0);cam.updateMatrixWorld();
  for(const point of targets){
   const v=point.clone().project(cam);
   if(Math.abs(v.x)>.99||v.y>.75||v.y<-.99)continue;
   ray.setFromCamera(v,cam);
   const hit=ray.intersectObjects(roots,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
   if(hit?.object.userData[key]!==id)continue;
   const e={button:0,type:'pointerup',pointerId:1,clientX:500*(1+v.x),clientY:400*(1-v.y)};
   listeners.pointerdown(e);listeners.pointerup(e);
   for(const root of roots)root.updateMatrixWorld(true);
   return;
  }
 }
 assert.fail('Fase '+level+' inacessível: '+key+' '+id);
}
const cats=[];
for(const root of roots)root.traverse(o=>{if(o.userData.resident!==undefined)cats[o.userData.resident]=o});

for(const root of roots)root.updateMatrixWorld(true);
const slides=new Set();
for(const root of roots)root.traverse(o=>{if(o.userData.slide)slides.add(o.userData.slide.id)});
assert.equal(slides.size,3);
for(const id of slides)click('gardenTrigger',id);
for(let id=0;id<15;id++)click('catId',id);
if(level===2)for(const id of ['navigator','captain'])click('secretTrigger',id);
if(level===3)for(const id of ['botanist','tinkerer'])click('secretTrigger',id);
assert.equal(run.unlocked,Math.min(15,level+1));
assert.equal(run.states.get(level).found.size,15);
assert.equal(run.states.get(level).opened.size,3);
assert.equal(run.secrets.size,level===2?4:6);
console.log(level,label.textContent);
assert.match(label.textContent,/15\/15/);
game.view(1.25,.2);game.view(1.25,2);
game.dispose();
run=resumeRun(1,false,storage);
assert.equal(run.active,level);
assert.equal(run.unlocked,Math.min(15,level+1));
assert.equal(run.secrets.size,level===2?4:6);
assert.equal(run.rewards.has(level),true);
const restored=startGarden(canvas,meshes,{level,run,createHud(){
 return {update(s){assert.equal(s.count,15)},dispose:noop};
}});
for(const root of roots)root.traverse(o=>{if(o.userData.resident!==undefined)assert.ok(o.visible)});
restored.dispose();
}
assert.equal(run.states.size,14);
assert.equal(resumeRun(1,true,storage).states.size,0);
const testing=resumeRun(15,true,storage);testing.save();
assert.equal(resumeRun(1,false,storage).states.size,14);
run.states.delete(15);run.save();
const replay=resumeRun(1,false,storage);
assert.equal(replay.states.has(15),false);
assert.equal(replay.unlocked,15);assert.equal(replay.rewards.size,14);assert.equal(replay.secrets.size,6);
