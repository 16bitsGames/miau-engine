import {makeItem} from './item-mesh.js';

// Attach editable mesh parts to the same joints used by the standard avatar.
// Pivots are expressed in model coordinates, measured from the feet.
export function bindModel(avatar, parts, rig) {
  if (!parts?.length) return;
  const model=makeItem(parts);
  avatar.traverse(node=>{if(node.isMesh)node.visible=false;});
  const {limbs,neck,materials}=avatar.userData;
  const joints={head:neck,body:avatar};
  for(const {side,arm,leg} of limbs){
    const prefix=side<0?'left':'right';
    joints[prefix+'Arm']=arm;
    joints[prefix+'Leg']=leg;
  }
  const scale=1.23/rig.height;
  const bends=[],soles=[];
  avatar.userData.motion=createMotion(limbs,neck,bends,soles);
  for(const {arm,leg,side} of limbs){
    arm.position.set(.105*side,.244,0);
    leg.position.set(.066*side,-.103,0);
  }
  avatar.userData.modelGeometry=[];
  for(const [i,mesh] of [...model.children].entries()){
    const joint=joints[rig.parts[i]]??avatar;
    mesh.scale.multiplyScalar(scale);
    mesh.position.multiplyScalar(scale);
    mesh.position.y-=avatar.userData.footOffset;
    if(joint!==avatar)mesh.position.sub(joint.position);
    joint.add(mesh);
    if(mesh.geometry.userData.editable){
      for(const limb of limbs){
        if(joint===limb.arm || joint===limb.leg){
          if(joint===limb.leg)soles.push(footHeight(mesh,joint,avatar));
          bends.push(makeBend(mesh,limb.side,joint===limb.arm));
        }
      }
    }
    materials.push(mesh.material);
    if(mesh.geometry.userData.editable)avatar.userData.modelGeometry.push(mesh.geometry);
  }
}

// The modeler's editable meshes have no skeleton. Blend the lower part of
// each limb around its hinge in joint space, always from the original pose.
function makeBend(mesh,side,arm){
  mesh.updateMatrix();
  const {position,normal}=mesh.geometry.attributes;
  const original=position.array.slice(), normals=normal.array.slice();
  const pivot=arm?-.151:-.208;
  const weight=new Float32Array(position.count);
  const inverse=mesh.matrix.clone().invert();
  const v=mesh.position.clone(),q=mesh.quaternion.clone().invert();
  for(let i=0;i<position.count;i++){
    const y=v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrix).y;
    const t=Math.max(0,Math.min(1,(pivot+.048-y)/.096));
    weight[i]=t*t*(3-2*t);
  }
  let last;
  return (elbow,kneeLeft,kneeRight)=>{
    const angle=arm?elbow:side<0?kneeLeft:kneeRight;
    if(Math.abs(last-angle)<.001)return;
    last=angle;
    for(let i=0;i<weight.length;i++){
      if(!weight[i])continue;
      const a=angle*weight[i],s=Math.sin(a),c=Math.cos(a);
      v.fromArray(original,i*3).applyMatrix4(mesh.matrix);
      const y=v.y-pivot,z=v.z;
      v.set(v.x,pivot+c*y-s*z,s*y+c*z).applyMatrix4(inverse);
      position.setXYZ(i,v.x,v.y,v.z);
      v.fromArray(normals,i*3).applyQuaternion(mesh.quaternion);
      v.set(v.x,c*v.y-s*v.z,s*v.y+c*v.z).applyQuaternion(q);
      normal.setXYZ(i,v.x,v.y,v.z);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

// Work in avatar space so a camera turn never affects ground contact.
function footHeight(mesh,joint,model){
  const position=mesh.geometry.attributes.position;
  const matrix=mesh.matrix.clone();
  const foot=[];
  mesh.updateMatrix();
  const height=i=>matrix.elements[1]*position.getX(i)+matrix.elements[5]*position.getY(i)+
    matrix.elements[9]*position.getZ(i)+matrix.elements[13];
  matrix.copy(mesh.matrix);
  for(let i=0;i<position.count;i++)if(height(i)<-.36)foot.push(i);
  return ()=>{
    joint.updateMatrix();
    matrix.multiplyMatrices(model.matrix,joint.matrix).multiply(mesh.matrix);
    let y=Infinity;
    for(const i of foot)y=Math.min(y,height(i));
    return y;
  };
}

function createMotion(limbs,neck,bends,soles){
  const {sin,cos,exp,atan2,hypot,min,max}=Math;
  const m={};
  m.reset=()=>Object.assign(m,{x:0,z:0,time:0,phase:0,weight:0,run:0,air:0,fall:0,step:0,bank:0,pace:1,footOffset:0,dt:0});
  m.reset();
  m.input=(x,z,dt,pace)=>{
    m.pace+=(pace-m.pace)*(1-exp(-9*dt));
    const n=max(1,hypot(x,z)),a=1-exp(-dt*(x||z?12:17));
    m.x+=(x/n-m.x)*a;
    m.z+=(z/n-m.z)*a;
    if(hypot(m.x,m.z)<.012)m.x=m.z=0;
    return m;
  };
  m.turn=(yaw,x,z,dt)=>{
    const diff=atan2(x,z)-yaw;
    const delta=atan2(sin(diff),cos(diff));
    m.bank+=(max(-.13,min(.13,-delta*.105))-m.bank)*(1-exp(-11*dt));
    return yaw+delta*(1-exp(-12*dt));
  };
  m.advance=(dt,distance,speed,running,grounded,step,rise)=>{
    m.time+=dt;
    m.dt=dt;
    const blend=1-exp(-10*dt);
    const amount=min(1,distance/max(.0001,dt*speed*.85));
    m.weight+=(amount-m.weight)*blend;
    m.run+=(Number(running)*amount-m.run)*(1-exp(-9*dt));
    m.air+=(Number(!grounded)-m.air)*blend;
    m.fall+=(rise-m.fall)*blend;
    m.step=max(-.21,min(.21,m.step*exp(-18*dt)-step));
    // A half-cycle travels one step. Blend step length instead of snapping
    // cadence when the sprint key changes.
    if(grounded)m.phase+=Math.PI*distance/(.76+.27*m.run);
    if(!distance)m.bank*=exp(-10*dt);
  };
  m.pose=(model,pose)=>{
    const {phase:p,time:t,weight:w,run:r,air,fall,step,bank}=m;
    const moving=w*(1-air),swing=sin(p),breath=sin(t*2.65)*(1-w);
    const knee=side=>.055+moving*(.09+(.63+.48*r)*max(0,side*cos(p))**2)+air*(side<0?.86:.45);
    const elbow=-.18-moving*(.28+.72*r)-air*.42;
    for(const bend of bends)bend(elbow,knee(-1),knee(1));
    if(pose.action||pose.seatPose||pose.death||pose.swim)return;
    model.scale.y*=1+.006*breath;
    model.position.y+=.0037*breath;
    model.rotation.y+=swing*moving*.09;
    model.rotation.z+=bank+moving*cos(p)*.025;
    model.rotation.x+=(.065+.14*r)*moving+.08*air;
    neck.rotation.y=-swing*moving*.067+sin(t*1.36)*.045*(1-w);
    neck.rotation.x-=model.rotation.x*.54;
    for(const {arm,leg,side} of limbs){
      const wave=side*swing*moving;
      arm.rotation.z=side*(-.36+.065*moving+.42*air+.018*breath);
      arm.rotation.x=.07+wave*(.49+.32*r)-elbow*.36+air*(.23*side-.48*fall);
      leg.rotation.x=-wave*(.56+.18*r)-knee(side)*.41-.31*pose.crouch+air*(.33*side-.16);
    }
    model.updateMatrix();
    let floor=Infinity;
    for(const lowest of soles)floor=min(floor,lowest());
    if(Number.isFinite(floor)){
      const correction=max(-.12,min(.08,-pose.halfHeight-floor));
      m.footOffset+=(correction-m.footOffset)*(1-exp(-32*m.dt));
      model.position.y+=m.footOffset*(1-air)*(1-pose.crouch);
    }
    model.position.y+=step+.03*moving*r*cos(p)**2;
  };
  return m;
}
