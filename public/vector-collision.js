import { vectorItemPivot } from './vector-animation.js';
import { Box3, Vector3 } from 'three';
import {defaultObjectHealth} from './object-health.js';
import { vectorCollisionRect, vectorElementRect, vectorWorldOriginX, vectorWorldOriginY, vectorWorldScale } from './vector-graphics.js';

function boundsFromRect({x,y,w,h}) {
  return new Box3(
    new Vector3((x-vectorWorldOriginX)/vectorWorldScale,(vectorWorldOriginY-y-h)/vectorWorldScale,-1),
    new Vector3((x+w-vectorWorldOriginX)/vectorWorldScale,(vectorWorldOriginY-y)/vectorWorldScale,1)
  );
}

// Keep the axis-aligned collision box around the transformed drawing.
export function tweenBounds(item,pose){
  const rect=vectorElementRect(item);
  const [px,py]=vectorItemPivot(item);
  const x=item.x+px,y=item.y+py;
  const angle=pose.rz*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const dx=(rect.x+rect.w/2-x)*pose.w,dy=(rect.y+rect.h/2-y)*pose.h;
  const w=Math.abs(c*rect.w*pose.w)+Math.abs(s*rect.h*pose.h);
  const h=Math.abs(s*rect.w*pose.w)+Math.abs(c*rect.h*pose.h);
  return boundsFromRect({x:x+pose.x+c*dx-s*dy-w/2,y:y+pose.y+s*dx+c*dy-h/2,w,h});
}

export function vectorColliderEntries(layout) {
  if (layout?.mode!=='2d') return [];
  return layout.elements.flatMap(item=>{
    const rect=vectorCollisionRect(item);
    return rect ? [[item.id,boundsFromRect(rect)]] : [];
  });
}

export function vectorEventSources(layout) {
  if (!layout) return [];
  return layout.elements.filter(item=>item.layer==='world').map(item=>{
    const bounds=boundsFromRect(vectorElementRect(item)), position=bounds.getCenter(new Vector3());
    const components = {tween:item.tween,tween2:item.tween2};
    if (item.touchDamage) components.damageOnTouch = {amount:item.touchDamage,interval:item.damageInterval ?? 1};
    if (item.receivesDamage) components.health = {...defaultObjectHealth,health:item.maxHealth ?? defaultObjectHealth.health,multiplier:item.damageMultiplier ?? 1};
    const object={
      id:item.id,vectorId:item.id,assetId:'empty',behavior:item.spawn ? 'spawn' : 'decor',name:item.name,
      x:position.x,y:item.spawn ? (vectorCollisionRect(item) ? bounds.max.y : bounds.min.y) : position.y,z:position.z,rotation:0,scale:1,
      components,
      eventRules:item.eventRules ?? [],
      activation:item.channel ? {channel:item.channel,startsDisabled:Boolean(item.startsDisabled)} : undefined
    };
    return {object,bounds,position};
  });
}
