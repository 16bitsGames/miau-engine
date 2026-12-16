import * as T from 'three';

export function createSceneCamera(scene){
  const view=new T.PerspectiveCamera(48,1,.05,250);
  view.userData.sceneCamera=true;
  const guideCamera=new T.PerspectiveCamera(48,1,.1,2);
  const guide=new T.CameraHelper(guideCamera);
  guide.visible=false;
  scene.add(guide);
  const off=new Set(), order=new Set();
  function reset(objects){
    off.clear();
    order.clear();
    for(const object of objects){
      const config=object.components?.camera;
      if(config)(config.startsOff?off:order).add(object.id);
    }
  }
  function switchCamera(id,on){
    order.delete(id);
    if(on){off.delete(id);order.add(id)}
    else off.add(id);
    return true;
  }
  function align(target,mesh,root,fov,aspect){
    if(target.fov!==fov||target.aspect!==aspect){
      target.fov=fov;
      target.aspect=aspect;
      target.updateProjectionMatrix();
      if(target===guideCamera)guide.update();
    }
    root.getWorldPosition(target.position);
    target.quaternion.copy(mesh.quaternion);
    if(mesh.parent)target.quaternion.premultiply(mesh.parent.getWorldQuaternion(parentRotation));
    if(root!==mesh)target.quaternion.multiply(root.quaternion);
    target.updateMatrixWorld();
  }
  const parentRotation=new T.Quaternion();
  function resolve({objects,meshes,playing,preview,player,selected,aspect,rootFor,hidden}){
    guide.visible=false;
    if(player)return;
    if(!playing&&!preview){
      const mesh=meshes.get(selected?.id);
      if(mesh && selected.components?.camera){
        align(guideCamera,mesh,mesh,selected.components.camera.fov,aspect);
        guide.visible=true;
      }
      return;
    }
    const eligible=new Map();
    for(const object of objects){
      const config=object.components?.camera;
      if(!config || (preview?config.startsOff:off.has(object.id)))continue;
      const mesh=meshes.get(object.id);
      if(mesh?.visible)eligible.set(object.id,{mesh,config});
    }
    const stack=preview?new Set():order;
    for(const id of stack)if(!eligible.has(id))stack.delete(id);
    for(const id of eligible.keys())stack.add(id);
    const active=eligible.get([...stack].at(-1));
    if(!active)return;
    const {mesh,config}=active,root=rootFor(mesh);
    view.userData.overlay=config;
    align(view,mesh,root,config.fov,aspect);
    // Hide the mount only for this render, keeping its lights and game state intact.
    for(const node of new Set([mesh,root]))node.traverse(child=>{
      if(child.isMesh && child.visible){child.visible=false;hidden.push(child)}
    });
    return view;
  }
  return {resolve,reset,switchCamera};
}
