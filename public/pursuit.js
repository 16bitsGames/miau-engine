import {walkingHeight} from './character-step.js';
import { chaseObstacles, canChaseAt, chasePath } from './chase-navigation.js';

export function advancePursuit(actor,dt,target,solidBounds,openDoors,speed=actor.speed,running=true) {
  const {position,floor} = actor;
  if (Math.abs(target.feet-position.y)>1.15) {
    actor.repath = 0;
    return false;
  }
  actor.repath -= dt;
  const solids = solidBounds();
  if (actor.repath<=0) {
    actor.walls = chaseObstacles(solids,position.y);
    actor.path = chasePath(position,target.position,actor.walls) ?? [];
    actor.index = 0;
    actor.repath = .4;
  }
  const next = actor.path[actor.index];
  if (!next) return false;
  const dx = next.x-position.x, dz = next.z-position.z;
  const length = Math.hypot(dx,dz);
  const step = Math.min(length,dt*speed);
  if (length<=step+.001) actor.index++;
  if (!step) return false;
  const x = position.x+dx/length*step, z = position.z+dz/length*step;
  const y = walkingHeight(solids,position,x,z,floor,1.23,.27);
  if (y!==undefined && canChaseAt(actor.walls,x,z) && openDoors(x,y,z)) {
    actor.stride += step;
    actor.yaw=Math.atan2(dx,dz);
    actor.move(x,z,actor.yaw,actor.stride,running,y);
    return true;
  }
  return false;
}
