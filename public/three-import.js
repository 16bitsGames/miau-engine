import * as T from 'three';

// Local, trusted Object3D exports. Each top-level node becomes an editor object.
export function importThreeScene(data, catalog, makeId, prefix){
 const root=new T.ObjectLoader().parse(data);
 if(root.children.length>240)throw Error('Limite de objetos da cena excedido');
 return root.children.map((node,index)=>{
  const assetId=prefix+'-'+index;
  const {x,y,z}=node.position;
  const {x:rx,y:ry,z:rz}=node.rotation;
  const scale=node.scale.clone();
  node.position.set(0,0,0);node.rotation.set(0,0,0);node.scale.setScalar(1);
  const name=node.name||'Objeto '+(index+1);
  catalog.set(assetId,{id:assetId,name,source:'base',legacy:true,behavior:'decor',parts:[],threeTemplate:node});
  return {assetId,id:makeId(),name,x,y,z,rotation:T.MathUtils.radToDeg(ry),
   rotationX:T.MathUtils.radToDeg(rx),rotationZ:T.MathUtils.radToDeg(rz),
   scale:scale.x,scaleY:scale.y,scaleZ:scale.z,behavior:'decor'};
 });
}
export function instantiateThree(template){
 const group=template.clone();
 group.userData.threeInstance=true;
 group.traverse(o=>{if(o.isMesh)o.material=o.material.clone()});
 return group;
}
