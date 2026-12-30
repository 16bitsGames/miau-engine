import {celebrationClips} from './kitten-celebration-clips.js';
import {celebrationLimits} from './kitten-celebration-limits.js';
export function celebrationAmplitude(cat,level){return cat.g.userData.kittenModel==='ninja'?.45:level===1&&cat.id===11?.5:1}

export function createKittenCelebrations({THREE,random=Math.random}){
 const active=new Map();let bag=[],last=-1;
 function choose(){
  if(!bag.length){bag=celebrationClips.map((_,i)=>i);for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}if(bag.at(-1)===last)[bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]]}
  last=bag.pop();return celebrationClips[last];
 }
 function bindings(cat){const result=[];cat.g.traverse(mesh=>{
  if(!mesh.isMesh)return;let ancestor=mesh;while(ancestor&&ancestor!==cat.g){if(ancestor===cat.mark||ancestor===cat.halo)return;ancestor=ancestor.parent}
  const authored=Boolean(mesh.userData.kittenPart);let part=mesh.userData.kittenPart;
  if(!part)part=mesh.geometry.type==='TubeGeometry'?'tail':mesh.geometry.type==='ConeGeometry'?'ears':mesh.position.y>=.38?'head':'body';
  if(part==='face')part='head';if(part==='weapon')part='body';
  result.push({mesh,part,authored});
 });return result}
 function restoreOne(state){if(!state.baseline)return;for(const b of state.baseline){b.mesh.position.copy(b.position);b.mesh.quaternion.copy(b.quaternion);b.mesh.scale.copy(b.scale)}state.cat.g.quaternion.copy(state.root);state.baseline=null}
 function cancel(cat){const state=active.get(cat);if(state){restoreOne(state);active.delete(cat)}}
 function restore(){for(const state of active.values())restoreOne(state)}
 function play(cat,{reduced=false,amplitude=1,level=0}={}){cancel(cat);const clip=choose();cat.g.userData.lastCelebration=clip.id;amplitude*=celebrationLimits[level]?.[cat.id]?.[clip.id]??1;if(!reduced)active.set(cat,{cat,clip,elapsed:0,amplitude,bindings:bindings(cat),baseline:null});return clip.id}
 const pivot=new THREE.Vector3(),rotation=new THREE.Quaternion(),partRotation=new THREE.Quaternion(),euler=new THREE.Euler();
 function update(dt){
  for(const [cat,state]of active){
   // Also safe to call directly in a test or preview, without a separate restore pass.
   restoreOne(state);state.elapsed=Math.min(state.clip.duration,state.elapsed+Math.max(0,dt));
   if(state.elapsed>=state.clip.duration){active.delete(cat);continue}
   const f=state.elapsed*state.clip.fps,i=Math.floor(f),mix=f-i,a=state.clip.samples[i],b=state.clip.samples[Math.min(i+1,state.clip.samples.length-1)],amount=state.amplitude;
   function channel(part,key,neutral=0){const x=a[part]?.[key]??neutral,y=b[part]?.[key]??neutral;return neutral+(x+(y-x)*mix-neutral)*amount}
   function quat(part,target){return target.setFromEuler(euler.set(channel(part,'rx'),channel(part,'ry'),channel(part,'rz'),'XYZ'))}
   state.root=cat.g.quaternion.clone();state.baseline=state.bindings.map(({mesh})=>({mesh,position:mesh.position.clone(),quaternion:mesh.quaternion.clone(),scale:mesh.scale.clone()}));
   cat.g.quaternion.premultiply(quat('root',rotation));
   for(let n=0;n<state.bindings.length;n++){
    const {mesh,part,authored}=state.bindings[n],base=state.baseline[n];
    if(part==='body'){
     const scale=channel('body','sy',1);mesh.position.y=.031+(base.position.y-.031)*scale;mesh.scale.y=base.scale.y*scale;
    }else if(part==='head'||part==='ears'){
     pivot.set(0,authored?.445:.47,authored?.072:.11);quat('head',rotation);if(part==='ears')rotation.multiply(quat('ears',partRotation));
     mesh.position.copy(base.position).sub(pivot).applyQuaternion(rotation).add(pivot);mesh.position.y+=channel('head','y');mesh.quaternion.copy(rotation).multiply(base.quaternion);
    }else if(part==='tail'){
     // Imported tails have a real pivot; legacy tubes keep their original local origin.
     quat('tail',rotation);mesh.quaternion.copy(rotation).multiply(base.quaternion);
    }
   }
  }
 }
 return {play,restore,update,cancel,clear(){restore();active.clear()},get size(){return active.size}};
}
