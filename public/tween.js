import {vectorAlpha} from './vector-graphics.js';
import {Color} from 'three';

export const axes={
  position:['x','y','z'],
  scale:['scale','scaleY','scaleZ'],
  rotation:['rotationX','rotation','rotationZ']
};
export function tweenDefaults(obj,type='position'){
  const keys=axes[type];
  return {type,delay:0,duration:1,autoPlay:false,alpha:0,
    x:keys?obj[keys[0]]:0,y:keys?obj[keys[1]]:0,z:keys?obj[keys[2]]:0};
}

export function vectorTweenDefaults(item,type='position'){
  return {type,delay:0,duration:1,autoPlay:false,alpha:0,
    x:type==='position'?item.x:type==='scale'?1:0,
    y:type==='position'?item.y:type==='scale'?1:0,z:0};
}

function drawingTrack(item,poses,c){
  const alpha=vectorAlpha(item);
  const pose=poses.get(item.id)??{x:0,y:0,w:1,h:1,rz:0,opacity:alpha};
  const start={...pose};
  const from=new Color(start.fill??(item.type==='path'&&!item.closed?item.stroke:item.fill)),to=c.color?new Color(c.color):null;
  const lerp=(a,b,t)=>a+(b-a)*t;
  poses.set(item.id,pose);
  return {config:c,apply(t){
    switch(c.type){
      case 'position':pose.x=lerp(start.x,c.x-item.x,t);pose.y=lerp(start.y,c.y-item.y,t);break;
      case 'scale':pose.w=lerp(start.w,c.x,t);pose.h=lerp(start.h,c.y,t);break;
      case 'rotation':pose.rz=lerp(start.rz,c.z,t);break;
      case 'fade':
        pose.opacity=lerp(start.opacity,c.alpha,t);
        if(to)pose.fill='#'+from.clone().lerp(to,t).getHexString();
        break;
    }
  }};
}

export function createTweens(meshes,originals,syncMesh,findDrawing=()=>undefined){
  const poses=new Map();
  const tracks=new Map();
  const pending=new Map();
  function play(id,slot="tween"){
    const mesh=meshes.get(id),obj=mesh?.userData.object;
    const drawing=mesh?undefined:findDrawing(id);
    const c=(drawing??obj?.components)?.[slot];
    const trackId=slot+':'+id;
    if(!c)return false;
    pending.delete(trackId);
    const previous=tracks.get(trackId);
    if(previous)previous.running=false;
    const begin=()=>start(id,slot,trackId,c,drawing,mesh,obj);
    if(c.delay>0)pending.set(trackId,{remaining:c.delay,begin});
    else begin();
    return true;
  }
  function start(id,slot,trackId,c,drawing,mesh,obj){
    let track=tracks.get(trackId);
    // The last start owns a property if both slots animate the same one.
    const other=tracks.get((slot==='tween'?'tween2':'tween')+':'+id);
    const sameProperty=other?.config.type===c.type;
    if(sameProperty){
      other.running=false;
      // Capture the current value only on handoff, after the delay.
      if(other.ownsProperty)track=undefined;
      other.ownsProperty=false;
    }
    if(!track&&drawing){
      track=drawingTrack(drawing,poses,c);tracks.set(trackId,track);
    }else if(!track){
      const keys=axes[c.type],materials=new Map(),restore=tracks.get(trackId)?.restore??[];
      if(sameProperty&&c.type==='fade'){
        for(const mat of other.materials.keys())materials.set(mat,{alpha:mat.opacity,color:mat.color?.clone()});
      }
      if(c.type==='fade'&&!materials.size){
        mesh.traverse(node=>{
          if(!node.isMesh||!node.material)return;
          const original=node.material;
          function copy(mat){
            const clone=mat.clone();
            clone.transparent=true;
            clone.depthWrite=false;
            materials.set(clone,{alpha:mat.opacity,color:mat.color?.clone()});
            return clone;
          }
          node.material=Array.isArray(original)?original.map(copy):copy(original);
          restore.push(()=>{node.material=original});
        });
      }else if(keys&&!originals.has(id))originals.set(id,{...obj});
      const start=keys?.map(k=>obj[k]),end=[c.x,c.y,c.z];
      const color=c.color?new Color(c.color):null;
      track={config:c,materials,restore,apply(t){
        if(keys){
          keys.forEach((key,i)=>obj[key]=start[i]+(end[i]-start[i])*t);
          syncMesh(obj);
        }else for(const [mat,from] of materials){
          mat.opacity=from.alpha+(c.alpha-from.alpha)*t;
          if(color&&from.color)mat.color.lerpColors(from.color,color,t);
        }
      }};
      tracks.set(trackId,track);
    }
    track.ownsProperty=true;
    track.time=0;
    track.running=true;
    track.apply(0);
    return true;
  }
  function stop(id,slot='tween'){
    const key=slot+':'+id;
    if(pending.delete(key))return true;
    const track=tracks.get(key);
    if(track)track.running=false;
    return Boolean(track);
  }
  function advance(dt){
    for(const track of tracks.values()){
      if(!track.running)continue;
      track.time+=dt;
      if(track.time<0)continue;
      const t=track.config.duration===0?1:Math.min(1,track.time/track.config.duration);
      track.apply(t);
      if(t===1)track.running=false;
    }
  }
  function update(dt){
    // Split frames at scheduled starts so overlapping tracks hand off exactly.
    while(pending.size){
      let step=dt;
      for(const job of pending.values())step=Math.min(step,job.remaining);
      advance(step);
      dt-=step;
      for(const [key,job] of pending){
        job.remaining-=step;
        if(job.remaining<=1e-10){
          pending.delete(key);
          job.begin();
        }
      }
      if(dt<=0)return;
    }
    advance(dt);
  }
  function clear(){
    pending.clear();
    for(const track of tracks.values()){
      for(const restore of track.restore??[])restore();
      if(track.restore?.length)for(const mat of track.materials.keys())mat.dispose();
    }
    tracks.clear();poses.clear();
  }
  return {play,stop,clear,update,poses};
}
