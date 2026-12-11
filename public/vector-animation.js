import { samplePose } from './model-animation.js';

export const neutralVectorPose = Object.freeze({x:0,y:0,rz:0,w:1,h:1});
const fields=Object.keys(neutralVectorPose);
export const vectorRootTrack='*';

export function vectorPose(clip,part,time) {
  const keys=clip?.tracks.find(track=>track.part===part)?.keys;
  return keys?.length ? samplePose(keys,neutralVectorPose,time,fields) : neutralVectorPose;
}

export function vectorTransform(pose,x,y,unit=1) {
  if (!pose || pose===neutralVectorPose || (!pose.x && !pose.y && !pose.rz && pose.w===1 && pose.h===1)) return '';
  return ` translate(${pose.x*unit} ${pose.y*unit}) translate(${x} ${y}) rotate(${pose.rz}) scale(${pose.w} ${pose.h}) translate(${-x} ${-y})`;
}

export function vectorItemPivot(item) {
  return [item.pivotX ?? item.w/2,item.pivotY ?? item.h/2];
}

export function vectorLayerPivot(layer) {
  if (layer==='avatar') return [480,270];
  if (layer==='hud') return [480,270];
  return [0,0];
}

export function vectorClipsForObject(layout,id) {
  if (layout?.mode!=='2d') return [];
  const object=layout.elements.find(item=>item.id===id && item.layer==='world');
  if (!object) return [];
  return (layout.animations ?? []).filter(clip=>clip.layer===object.layer &&
    clip.tracks.some(track=>track.part===id || track.part===vectorRootTrack));
}

export function createVectorPlayback() {
  const states=new Map(), triggered=new Map();

  function sample(result,{clip,started},now) {
    const elapsed=Math.max(0,now-started);
    const time=clip.loop ? elapsed%clip.duration : Math.min(elapsed,clip.duration);
    const poses=result.get(clip.layer) ?? new Map();
    for (const track of clip.tracks) poses.set(track.part,samplePose(track.keys,neutralVectorPose,time,fields));
    result.set(clip.layer,poses);
  }

  return {
    play(clip,now) {
      if (!clip?.tracks.length) return false;
      triggered.delete(clip.id);
      triggered.set(clip.id,{clip,started:now});
      return true;
    },
    frame(layout,movement,now) {
      const animation=layout.animations ?? [];
      const result=new Map();
      for (const layer of ['hud','world','avatar']) {
        const active=layer==='avatar' && (movement==='walking' || movement==='running')
          ? animation.find(clip=>clip.layer===layer && clip.trigger==='walking' && clip.tracks.length) : null;
        const clip=active ?? animation.find(item=>item.layer===layer && item.autoplay && item.tracks.length);
        if (!clip) { states.delete(layer); continue; }
        let state=states.get(layer);
        if (state?.clip!==clip) { state={clip,started:now}; states.set(layer,state); }
        sample(result,state,now);
      }
      for (const state of triggered.values()) sample(result,state,now);
      return result;
    },
    reset(){states.clear();triggered.clear();}
  };
}
