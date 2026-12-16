import { Vector3 } from 'three';
import { shotTarget } from './shot-target.js';

// The fist reaches full extension at 0.31 s in the shared punch animation.
export const punchImpactMs = 310;
export const punchDurationMs = 720;

export function punchHitsPlayer({position,direction,boxes,player,range,cover}) {
  if (!boxes.some(box=>box.distanceToPoint(player)<=range)) return false;
  const delta = new Vector3().subVectors(player,position);
  const horizontal = Math.hypot(delta.x,delta.z);
  if (horizontal>.001 && (delta.x*direction.x+delta.z*direction.z)/horizontal<.35) return false;
  const length = delta.length();
  return length<=.05 || !shotTarget(position,delta.divideScalar(length),cover,length-.025).blocked;
}

export function playerPunchTarget(origin,direction,range,targets) {
  const cover = targets.filter(({object})=>object.behavior==='solid' || object.behavior==='door');
  const closest = new Vector3(), toward = new Vector3();
  let target, best=range;
  for (const entry of targets) {
    if (!entry.object.components?.health) continue;
    for (const box of entry.boxes) {
      box.clampPoint(origin,closest);
      toward.subVectors(closest,origin);
      const distance = toward.length();
      if (distance>best) continue;
      if (distance>.001) {
        toward.divideScalar(distance);
        if (direction && toward.dot(direction)<.45) continue;
        if (shotTarget(origin,toward,cover.filter(other=>other!==entry),Math.max(0,distance-.02)).blocked) continue;
      }
      best = distance;
      target = entry.object;
    }
  }
  return target;
}
