import { CylinderGeometry,Mesh,MeshBasicMaterial,SphereGeometry,Vector3 } from 'three';
import { shotTravelSeconds } from './shot-target.js';
import { weaponById } from './weapons.js';

const core = new SphereGeometry(.075,10,8);
const trail = new CylinderGeometry(.025,.052,1,8);
const up = new Vector3(0,1,0);

export function createShotVisuals(scene) {
  const pulses = [], blasts = [];
  const materials = new Map();
  function remove(pulse) { pulse.tip.removeFromParent(); pulse.tail.removeFromParent(); }
  function add({weapon,origin,end,ends}) {
    if (ends) { for (const end of ends) add({weapon,origin,end}); return; }
    const style = weaponById(weapon);
    if (!style || !origin || !end) return;
    const start = new Vector3().fromArray(origin);
    const stop = new Vector3().fromArray(end);
    const direction = stop.clone().sub(start);
    const distance = direction.length();
    if (distance<.05) return;
    direction.normalize();
    const right = direction.clone().cross(up);
    if (right.lengthSq()>1e-5) right.normalize();
    // The offset is cosmetic. The hit result still comes from the gameplay ray.
    start.addScaledVector(right,.25).addScaledVector(direction,Math.min(.45,distance*.25));
    start.y -= .11;
    if (!materials.has(weapon)) materials.set(weapon,new MeshBasicMaterial({color:style.color,fog:false,toneMapped:false}));
    const material = materials.get(weapon);
    const tip = new Mesh(core,material), tail = new Mesh(trail,material);
    tip.position.copy(start);
    if (weapon==='bazooka') tip.scale.setScalar(2.8);
    tail.visible = false;
    scene.add(tip,tail);
    if (pulses.length>=48) remove(pulses.shift());
    pulses.push({tip,tail,start,stop,elapsed:0,duration:shotTravelSeconds(distance,style)});
  }
  function explode(position,radius) {
    const material = new MeshBasicMaterial({color:'#ff9e43',transparent:true,opacity:.72,depthWrite:false,toneMapped:false});
    const mesh = new Mesh(core,material);
    mesh.position.fromArray(position);
    mesh.scale.setScalar(4);
    scene.add(mesh);
    if (blasts.length>=24) removeBlast(blasts.shift());
    blasts.push({mesh,radius,age:0});
  }
  function removeBlast(blast) {
    blast.mesh.removeFromParent();
    blast.mesh.material.dispose();
  }
  function update(dt) {
    for (let i=blasts.length-1;i>=0;i--) {
      const blast = blasts[i];
      blast.age += dt;
      if (blast.age>=.38) { removeBlast(blast); blasts.splice(i,1); continue; }
      const progress = blast.age/.38;
      blast.mesh.scale.setScalar((.28+blast.radius*(1-(1-progress)**2))/.075);
      blast.mesh.material.opacity = .72*(1-progress);
    }
    for (let i=pulses.length-1;i>=0;i--) {
      const pulse = pulses[i];
      pulse.elapsed += dt;
      if (pulse.elapsed>pulse.duration+.045) { remove(pulse); pulses.splice(i,1); continue; }
      const front = Math.min(1,pulse.elapsed/pulse.duration);
      const back = Math.max(0,front-.23);
      const {tip,tail,start,stop} = pulse;
      tip.position.lerpVectors(start,stop,front);
      tail.position.lerpVectors(start,stop,(front+back)/2);
      tail.quaternion.setFromUnitVectors(up,stop.clone().sub(start).normalize());
      tail.scale.y = start.distanceTo(stop)*(front-back);
      tail.visible = true;
    }
  }
  return {add,explode,update,clear(){
    for (const pulse of pulses) remove(pulse);
    for (const blast of blasts) removeBlast(blast);
    pulses.length=0; blasts.length=0;
  }};
}
