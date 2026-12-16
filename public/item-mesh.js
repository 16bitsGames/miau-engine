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

// Batch only static catalogue models. Keep the source parts untouched for editing,
// animated tracks and per-part collisions.
export function sceneItem(item){
  const group=makeItem(item.parts);
  if(item.source!=='model'||item.collision==='parts'||item.animations?.length||item.parts.length<4)return group;
  const positions=[],colors=[],point=new T.Vector3(),rgb=new T.Color();
  for(const child of group.children){
    child.updateMatrix();
    const {geometry:g,material}=child;
    const count=g.index?.count??g.attributes.position.count;
    for(let k=0;k<count;k++){
      const i=g.index?.getX(k)??k;
      point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(child.matrix);
      const c=g.attributes.color?rgb.fromBufferAttribute(g.attributes.color,i):material.color;
      positions.push(point.x,point.y,point.z);
      colors.push(c.r,c.g,c.b);
    }
    material.dispose();
    if(g.userData.editable)g.dispose();
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.userData.editable=true;
  group.clear();
  group.add(new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.65,side:T.DoubleSide})));
  return group;
}
