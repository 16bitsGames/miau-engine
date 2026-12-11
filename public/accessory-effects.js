import * as T from 'three';
import {defaultPointLight} from './light-settings.js';
import {createParticles} from './particles.js';

const anchors=new Set();
const owners=new WeakMap(),stages=new WeakMap();
const direction=new T.Vector3();

export function accessorySpotTarget(reference,origin,target){
  reference.updateWorldMatrix(true,false);
  return target.set(0,-1,0).transformDirection(reference.matrixWorld).add(origin);
}

export function attachAccessoryEffects(avatar,parent,effects,lightReference){
  if(!effects?.light && !effects?.particles)return;
  const anchor=new T.Group();
  anchor.position.fromArray(effects.position);
  parent.add(anchor);
  const entry={avatar,anchor,effects,lightReference:lightReference ?? anchor,position:new T.Vector3(),stage:null};
  anchors.add(entry);
  if(!owners.has(avatar))owners.set(avatar,[]);
  owners.get(avatar).push(entry);
  return anchor;
}

export function disposeAccessoryEffects(avatar){
  for(const entry of owners.get(avatar) ?? []){
    entry.stage?.particles.remove(entry.anchor);
    anchors.delete(entry);
  }
  owners.delete(avatar);
}

export function updateAccessoryEffects(scene,camera,dt,hiddenBody,lightEnabled=()=>true){
  const activeParticles=new Set(),lights=[];
  let stage=stages.get(scene);
  for(const entry of anchors){
    let node=entry.anchor,visible=true;
    while(node && node!==scene && !node.isScene){
      if(!node.visible && node!==hiddenBody)visible=false;
      node=node.parent;
    }
    if(node!==scene){
      if(stage && entry.stage===stage){
        stage.particles.remove(entry.anchor);
        entry.stage=null;
      }
      continue;
    }
    if(!stage){
      stage={particles:createParticles(scene),lights:{point:[],spot:[]}};
      stages.set(scene,stage);
    }
    if(entry.stage!==stage){
      entry.stage?.particles.remove(entry.anchor);
      entry.stage=stage;
      if(entry.effects.particles)stage.particles.set(entry.anchor,{...entry.effects.particles,offset:0});
    }
    if(!visible)continue;
    if(entry.effects.particles)activeParticles.add(entry.anchor);
    if(entry.effects.light && lightEnabled(entry.avatar,entry.effects.light)){
      entry.position.set(0,entry.effects.light.height ?? 0,0);
      entry.anchor.localToWorld(entry.position);
      lights.push(entry);
    }
  }
  if(!stage)return;
  // Keep a bounded light count when several avatars wear luminous accessories.
  const limit=8;
  if(lights.length>limit)lights.sort((a,b)=>a.position.distanceToSquared(camera.position)-b.position.distanceToSquared(camera.position));
  const used={point:0,spot:0};
  for(const entry of lights.slice(0,limit)){
    const config=entry.effects.light,spot=config.type==='spot';
    const type=spot ? 'spot' : 'point',index=used[type]++;
    const pool=stage.lights[type];
    if(!pool[index]){
      const light=spot ? new T.SpotLight() : new T.PointLight();
      pool[index]=light;
      scene.add(light);
      if(spot)scene.add(light.target);
    }
    const light=pool[index];
    light.visible=true;
    light.position.copy(entry.position);
    light.color.set(config.color);
    light.intensity=config.intensity;
    light.distance=config.range;
    if(spot){
      light.angle=T.MathUtils.degToRad((config.angle ?? defaultPointLight.angle)/2);
      light.penumbra=.38;
      accessorySpotTarget(entry.lightReference,entry.position,direction);
      light.target.position.copy(direction);
    }
  }
  for(const [type,pool] of Object.entries(stage.lights)){
    for(let i=used[type];i<pool.length;i++)pool[i].visible=false;
  }
  stage.particles.update(dt,anchor=>activeParticles.has(anchor));
}
