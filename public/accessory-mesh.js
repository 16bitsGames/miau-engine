import * as T from 'three';
import { accessoryMounts } from './accessory-blueprint.js';

const geometry = {
  box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(.5,18,12),
  cylinder:new T.CylinderGeometry(.5,.5,1,20),cone:new T.ConeGeometry(.5,1,20),
  torus:new T.TorusGeometry(.35,.13,10,24),gem:new T.OctahedronGeometry(.5),
  capsule:new T.CapsuleGeometry(.24,.52,6,12)
};
export function accessoryPart(data) {
  const material = new T.MeshStandardMaterial({color:data.color,roughness:.68});
  const mesh = new T.Mesh(geometry[data.shape],material);
  mesh.position.fromArray(data.position);
  mesh.rotation.set(...data.rotation.map(T.MathUtils.degToRad));
  mesh.scale.fromArray(data.scale);
  return mesh;
}
export function accessoryRoot(slot,index=0,mirror=false) {
  const root = new T.Group();
  root.position.fromArray(accessoryMounts[slot].origin);
  if (mirror && index===1) root.scale.x = -1;
  return root;
}
