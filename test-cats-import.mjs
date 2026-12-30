import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {importThreeScene,instantiateThree} from './public/three-import.js';
import {startGarden,gardenLayout,resumeRun} from './public/examples/cats.js';

const catalog=new Map(),meshes=new Map(),roots=[];
const objects=importThreeScene(JSON.parse(readFileSync('public/examples/cats/garden.json')),catalog,T.MathUtils.generateUUID,'cats-garden');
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
const data=new Map(),store={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
const readRun=()=>resumeRun(1,false,store);
const game=startGarden(canvas,meshes,{run:readRun(),createHud(_,art,actions){
 buttons[0].onclick=actions.roof;buttons[1].onclick=actions.hint;
 return {update(s){label.textContent=s.count+'/'+s.total+' '+s.secrets.length+'/'+s.maxSecrets},win:noop,dispose:noop};
}}),cam=game.view(1.25),ray=new T.Raycaster();
function click(key,id){
 const targets=[];
 for(const root of roots)root.traverseVisible(o=>{if(o.isMesh&&o.userData[key]===id)targets.push(new T.Box3().setFromObject(o).getCenter(new T.Vector3()))});
 for(let i=0;i<24;i++)for(const pitch of [.55,.3,.95,1.23]){
  cam.position.setFromSphericalCoords(19,Math.PI/2-pitch,i*Math.PI/12).y+=1;
  cam.lookAt(0,1,0);cam.updateMatrixWorld();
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
 assert.fail('Inacessível: '+key+' '+id);
}
const cats=[];
for(const root of roots)root.traverse(o=>{if(o.userData.resident!==undefined)cats[o.userData.resident]=o});
const initial=cam.position.clone();
assert.equal(buttons[1].onclick().id,0);
game.view(1.25,.1);
assert.ok(cam.position.distanceTo(initial)>.1);
game.view(1.25,.9);
assert.ok(Math.abs(cam.position.distanceTo(new T.Vector3(0,1,0))-21)<.001);
assert.equal(buttons[1].onclick().id,1);
assert.equal(buttons[1].onclick().locked,'leaf');
for(let i=3;i<=10;i++)assert.equal(buttons[1].onclick().id,i);
assert.equal(cats[0].visible,false);
for(let i=11;i<=15;i++)buttons[1].onclick();
assert.equal(cats[0].visible,true);
game.view(1.25,1);
click('catId',0);
assert.deepEqual([...readRun().states.get(1).found],[0]);
assert.equal(readRun().unlocked,1);
for(const id of [2,7,8])click('gardenTrigger',id);
buttons[0].onclick();
for(let i=1;i<15;i++)click('catId',i);
assert.equal(buttons[1].onclick(),undefined);
for(let i=0;i<15;i+=5)assert.equal(new Set(cats.slice(i,i+5).map(c=>c.userData.lastCelebration)).size,5);
const transforms=()=>cats.map(c=>{
 const list=[];c.traverse(o=>list.push(...o.position,...o.quaternion,...o.scale));return list;
});
const rest=transforms();
game.view(1.25,.23);
transforms().forEach((pose,i)=>assert.notDeepEqual(pose,rest[i]));
game.view(1.25,2);
assert.deepEqual(transforms(),rest);
for(const id of ['lantern','baker'])click('secretTrigger',id);
assert.equal(readRun().unlocked,2);
assert.equal(readRun().states.get(1).opened.size,3);
assert.equal(readRun().secrets.size,2);
console.log(label.textContent);
assert.match(label.textContent,/15\/15.*2\/6/);
game.dispose();
for(const root of roots)root.traverse(o=>{if(o.userData.cover||o.userData.resident!==undefined)assert.ok(o.visible)});

const saved2d={mode:'2d',elements:[{id:'title',layer:'hud'}]};
const restored=gardenLayout(objects,saved2d);
assert.equal(restored.mode,'hud');
assert.deepEqual(restored.elements,saved2d.elements);
assert.equal(gardenLayout([],saved2d).mode,'2d');
