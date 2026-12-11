import { Ray,Vector3 } from 'three';

export function shotTarget(origin,direction,targets,range=24) {
  const ray = new Ray(origin,direction);
  const hit = new Vector3();
  let distance = range*range;
  let result;
  let blocked = false;
  for (const {object,boxes,reacts} of targets) {
    for (const box of boxes) {
      if (!ray.intersectBox(box,hit)) continue;
      const next = box.containsPoint(origin) ? 0 : hit.distanceToSquared(origin);
      if (next>=distance) continue;
      distance = next;
      blocked = true;
      result = reacts ? object : undefined;
    }
  }
  return {target:result,blocked,end:origin.clone().addScaledVector(direction,Math.sqrt(distance))};
}

export function resolveWeaponShot(origin,direction,targets,weapon) {
  const rays = [direction];
  if (weapon.pellets) {
    const right = direction.clone().cross(new Vector3(0,1,0));
    if (right.lengthSq()<1e-6) right.set(1,0,0);
    right.normalize();
    const up = right.clone().cross(direction).normalize();
    for (const [horizontal,vertical] of [[-.09,.03],[.09,.03],[-.05,-.055],[.05,-.055]]) {
      rays.push(direction.clone().addScaledVector(right,horizontal).addScaledVector(up,vertical).normalize());
    }
  }
  const traces = rays.map(ray=>shotTarget(origin,ray,targets,weapon.range));
  const impact = weapon.blastRadius && traces[0].blocked ? traces[0].end : null;
  return {impact,ends:traces.map(trace=>trace.end.toArray()),hits:new Set(traces.map(trace=>trace.target).filter(Boolean))};
}

export function shotTravelSeconds(distance,weapon) {
  return Math.max(.11,distance/weapon.speed);
}

export function blastTargets(impact,direction,targets,radius,directHits) {
  const hits = new Set();
  const origin = impact.clone().addScaledVector(direction,-.04);
  const nearest = new Vector3();
  const toward = new Vector3();
  const blockers = targets.filter(({object})=>object.behavior==='solid' || object.behavior==='door');
  for (const {object,boxes} of targets) {
    if (directHits.has(object)) { hits.add(object); continue; }
    if (!object.components?.health) continue;
    for (const box of boxes) {
      box.clampPoint(origin,nearest);
      toward.subVectors(nearest,origin);
      const distance = toward.length();
      if (distance>radius) continue;
      if (distance>.05) {
        toward.divideScalar(distance);
        const cover = blockers.filter(entry=>entry.object!==object);
        if (shotTarget(origin,toward,cover,distance-.025).blocked) continue;
      }
      hits.add(object);
      break;
    }
  }
  return hits;
}
