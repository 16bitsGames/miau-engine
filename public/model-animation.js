import * as T from 'three';

export const rootPose={x:0,y:0,z:0,rx:0,ry:0,rz:0,w:1,h:1,d:1};
const transformFields=Object.keys(rootPose);
export function applyPose(mesh,{x,y,z,rx,ry,rz,w,h,d}){
  mesh.position.set(x,y,z);
  mesh.rotation.set(...[rx,ry,rz].map(T.MathUtils.degToRad));
  mesh.scale.set(w,h,d);
}
export function samplePose(keys,base,time,fields=transformFields){
  const after=keys.findIndex(key=>key.time>=time);
  if(after<0)return keys.at(-1);
  const next=keys[after];
  if(next.time===time)return next;
  const previous=keys[after-1] ?? {...base,time:0};
  const ratio=(time-previous.time)/(next.time-previous.time);
  return Object.fromEntries(fields.map(key=>[key,T.MathUtils.lerp(previous[key],next[key],ratio)]));
}

export const modelClipKey=clip=>clip.id ?? clip.name;

export function createModelPlayback(){
  const states=new Map();

  function stop(mesh){
    const state=states.get(mesh);
    if(!state)return;
    state.anchor.removeFromParent();
    state.parts.forEach((part,index)=>{part.visible=state.visibility[index];});
    states.delete(mesh);
  }

  function play(mesh,item,clip,now){
    if(!mesh?.parent || !mesh.visible || !clip?.tracks.length)return false;
    stop(mesh);
    const parts=mesh.children.slice(0,item.parts.length);
    const anchor=new T.Group(),root=new T.Group();
    anchor.matrixAutoUpdate=false;
    anchor.add(root);
    mesh.parent.add(anchor);
    const visibility=parts.map(part=>part.visible);
    for(const part of parts){
      root.add(part.clone(false));
      part.visible=false;
    }
    states.set(mesh,{anchor,root,parts,visibility,clip,started:now,time:-1});
    return true;
  }

  function update(mesh,item,now){
    if(!states.has(mesh)){
      const clip=item.animations?.find(entry=>entry.autoplay && entry.tracks.length);
      if(!clip || !play(mesh,item,clip,now))return;
    }
    const state=states.get(mesh);
    const {anchor,root,clip,started}=state;
    anchor.visible=mesh.visible;
    if(!mesh.visible)return;
    if(anchor.parent!==mesh.parent)mesh.parent?.add(anchor);
    mesh.updateMatrix();
    anchor.matrix.copy(mesh.matrix);
    anchor.matrixWorldNeedsUpdate=true;
    const elapsed=Math.max(0,now-started);
    const time=clip.loop ? elapsed%clip.duration : Math.min(elapsed,clip.duration);
    if(time===state.time)return;
    state.time=time;
    for(const {part,keys} of clip.tracks){
      const target=part<0 ? root : root.children[part];
      if(target)applyPose(target,samplePose(keys,part<0 ? rootPose : item.parts[part],time));
    }
  }

  function clear(){
    for(const mesh of states.keys())stop(mesh);
  }
  return {play,update,stop,clear,rootFor:mesh=>states.get(mesh)?.root??mesh};
}
