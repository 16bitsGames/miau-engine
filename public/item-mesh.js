import {meshGeometry} from './editable-mesh.js';
import * as T from 'three';

function makeWingGeometry() {
  const outline=new T.Shape();
  outline.moveTo(-.5,-.35);
  outline.quadraticCurveTo(-.25,.23,.45,.5);
  outline.quadraticCurveTo(.57,.52,.47,.31);
  outline.lineTo(.25,.02);
  outline.quadraticCurveTo(.41,.11,.32,-.06);
  outline.lineTo(.11,-.185);
  outline.quadraticCurveTo(.27,-.12,.18,-.27);
  outline.lineTo(-.07,-.40);
  outline.quadraticCurveTo(-.08,-.48,-.2,-.49);
  outline.lineTo(-.5,-.35);
  return new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:5}).center();
}
const rightWing=makeWingGeometry();
const triangleProfile=new T.Shape();
triangleProfile.moveTo(-.5,-.5);
triangleProfile.lineTo(.5,-.5);
triangleProfile.lineTo(0,.5);
triangleProfile.closePath();
export const geometries = {
  triangle:new T.ExtrudeGeometry(triangleProfile,{depth:1,bevelEnabled:false}).translate(0,0,-.5),
  box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(.5,16,10),
  cylinder:new T.CylinderGeometry(.5,.5,1,14),cone:new T.ConeGeometry(.5,1,12),gem:new T.OctahedronGeometry(.5),
  capsule:new T.CapsuleGeometry(.25,.5,4,12).scale(2,1,2),taper:new T.CylinderGeometry(.27,.5,1,12),
  wing_right:rightWing,wing_left:rightWing.clone().rotateY(Math.PI)
};
const originalColors = new WeakMap();

export function applyObjectColor(mesh,color,character) {
  const apply = material=>{
    if (!material?.color) return;
    if (!originalColors.has(material)) originalColors.set(material,material.color.clone());
    if (color) material.color.set(color);
    else material.color.copy(originalColors.get(material));
  };
  if (character) {
    apply(character.userData.shirtMaterial);
    return;
  }
  mesh.traverse(node=>{
    if (!node.isMesh) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) apply(material);
  });
}

export function makeItem(parts) {
  const group = new T.Group();
  for (const p of parts) {
    const mesh = new T.Mesh(p.mesh?meshGeometry(p.mesh,p.color):geometries[p.shape],new T.MeshStandardMaterial({vertexColors:!!p.mesh,side:p.mesh?T.DoubleSide:T.FrontSide,color:p.mesh?0xffffff:p.color,roughness:.65,flatShading:true}));
    mesh.position.set(p.x,p.y,p.z);
    mesh.scale.set(p.w,p.h,p.d);
    mesh.rotation.set(...[p.rx,p.ry,p.rz].map(T.MathUtils.degToRad));
    group.add(mesh);
  }
  return group;
}
