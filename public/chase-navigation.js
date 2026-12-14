import {maxStepHeight} from './character-step.js';

const step = .5;
const clearance = .25;
const offsets = [[1,0],[-1,0],[0,1],[0,-1]];

export function chaseObstacles(solids,floor) {
  return solids.filter(box=>box.max.y>floor+maxStepHeight+1e-6 && box.min.y<floor+1.2);
}

export function canChaseAt(obstacles,x,z) {
  return Math.abs(x)<80 && Math.abs(z)<80 && !obstacles.some(box=>
    x>box.min.x-clearance && x<box.max.x+clearance &&
    z>box.min.z-clearance && z<box.max.z+clearance
  );
}

export function chasePath(start,target,obstacles) {
  const sx = Math.round(start.x/step), sz = Math.round(start.z/step);
  const tx = Math.round(target.x/step), tz = Math.round(target.z/step);
  if (Math.hypot(sx-tx,sz-tz)>100) return null;
  const minX = Math.min(sx,tx)-16, minZ = Math.min(sz,tz)-16;
  const width = Math.abs(sx-tx)+33, depth = Math.abs(sz-tz)+33;
  const size = width*depth;
  const parents = new Int32Array(size).fill(-1);
  const blocked = new Uint8Array(size);
  const index = (x,z)=>(z-minZ)*width+(x-minX);

  for (const box of obstacles) {
    const x0 = Math.max(minX,Math.ceil((box.min.x-clearance)/step));
    const x1 = Math.min(minX+width-1,Math.floor((box.max.x+clearance)/step));
    const z0 = Math.max(minZ,Math.ceil((box.min.z-clearance)/step));
    const z1 = Math.min(minZ+depth-1,Math.floor((box.max.z+clearance)/step));
    if (x0>x1 || z0>z1) continue;
    for (let z=z0;z<=z1;z++) blocked.fill(1,index(x0,z),index(x1,z)+1);
  }

  function nearest(x,z,position) {
    let cell = -1, best = Infinity;
    for (let dz=-1;dz<=1;dz++) for (let dx=-1;dx<=1;dx++) {
      const nx=x+dx,nz=z+dz,candidate=index(nx,nz);
      const distance = Math.hypot(nx*step-position.x,nz*step-position.z);
      if (!blocked[candidate] && distance<best && Math.abs(nx*step)<80 && Math.abs(nz*step)<80) {
        best=distance;
        cell=candidate;
      }
    }
    return cell;
  }
  const from = nearest(sx,sz,start), to = nearest(tx,tz,target);
  if (from<0 || to<0) return null;

  const queue = new Int32Array(size);
  queue[0] = from;
  parents[from] = from;
  let length = 1;
  for (let head=0;head<length;head++) {
    const cell = queue[head], row = Math.floor(cell/width), column = cell%width;
    if (cell===to) {
      const result = [];
      for (let node=to;node!==from;node=parents[node]) {
        result.push({x:(node%width+minX)*step,z:(Math.floor(node/width)+minZ)*step});
      }
      result.reverse();
      if (canChaseAt(obstacles,target.x,target.z)) result.push({x:target.x,z:target.z});
      return result;
    }
    for (const [dx,dz] of offsets) {
      const x=column+dx,z=row+dz;
      if (x<0 || x>=width || z<0 || z>=depth ||
          Math.abs((x+minX)*step)>=80 || Math.abs((z+minZ)*step)>=80) continue;
      const next = z*width+x;
      if (blocked[next] || parents[next]!==-1) continue;
      const movementX = (x+minX-dx*.5)*step;
      const movementZ = (z+minZ-dz*.5)*step;
      if (!canChaseAt(obstacles,movementX,movementZ)) continue;
      parents[next] = cell;
      queue[length++] = next;
    }
  }
  return null;
}