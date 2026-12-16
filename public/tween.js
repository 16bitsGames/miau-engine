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

function drawingTrack(item,poses){
  const alpha=vectorAlpha(item);
  const c=item.tween,pose={x:0,y:0,w:1,h:1,rz:0,opacity:alpha};
  const from=new Color(item.type==='path'&&!item.closed?item.stroke:item.fill),to=c.color?new Color(c.color):null;
  poses.set(item.id,pose);
  return {config:c,apply(t){
    switch(c.type){
      case 'position':pose.x=(c.x-item.x)*t;pose.y=(c.y-item.y)*t;break;
      case 'scale':pose.w=1+(c.x-1)*t;pose.h=1+(c.y-1)*t;break;
      case 'rotation':pose.rz=c.z*t;break;
      case 'fade':
        pose.opacity=alpha+(c.alpha-alpha)*t;
        if(to)pose.fill='#'+from.clone().lerp(to,t).getHexString();
        break;
    }
  }};
}

export function createTweens(meshes,originals,syncMesh,findDrawing=()=>undefined){
  const poses=new Map();
  const tracks=new Map();
  function play(id){
    const mesh=meshes.get(id),obj=mesh?.userData.object;
    const drawing=!mesh&&findDrawing(id);
    const c=drawing?drawing.tween:obj?.components?.tween;
    if(!c)return false;
    let track=tracks.get(id);
    if(!track&&drawing){
      track=drawingTrack(drawing,poses);tracks.set(id,track);
    }else if(!track){
      const keys=axes[c.type],materials=new Map(),restore=[];
      if(c.type==='fade'){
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
      }else if(!originals.has(id))originals.set(id,{...obj});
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
      tracks.set(id,track);
    }
    track.time=-c.delay;
    track.running=true;
    track.apply(0);
    return true;
  }
  function stop(id){
    const track=tracks.get(id);
    if(track)track.running=false;
    return Boolean(track);
  }
  function update(dt){
    for(const track of tracks.values()){
      if(!track.running)continue;
      track.time+=dt;
      if(track.time<0)continue;
      const t=track.config.duration===0?1:Math.min(1,track.time/track.config.duration);
      track.apply(t);
      if(t===1)track.running=false;
    }
  }
  function clear(){
    for(const track of tracks.values()){
      for(const restore of track.restore??[])restore();
      for(const mat of track.materials?.keys()??[])mat.dispose();
    }
    tracks.clear();poses.clear();
  }
  return {play,stop,clear,update,poses};
}
