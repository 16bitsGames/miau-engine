import * as T from 'three';
import { applyObjectColor,makeItem } from './item-mesh.js';
import { terrainGrid, terrainHeight, terrainHalf, terrainSize } from './terrain.js';
import { disposeAvatar, makeAvatar } from './avatar.js';

export function createWorldPreview(items) {
  const catalog = new Map(items.map(item=>[item.id,item]));
  const renderer = new T.WebGLRenderer({antialias:true});
  renderer.setSize(480,270,false);
  const scene = new T.Scene();
  scene.background = new T.Color('#24233a');
  scene.add(new T.HemisphereLight(0xffefff,0x777991,2));
  const sun = new T.DirectionalLight(0xffdfb6,2);
  sun.position.set(5,10,4);
  scene.add(sun);
  const camera = new T.OrthographicCamera();
  function render(world) {
    const data = world.scenes?.find(entry=>entry.id===world.startScene) ?? world;
    const models = new T.Group();
    let terrainGeometry;
    const avatars = [];
    try {
      for (const object of data.objects) {
        const item = catalog.get(object.assetId);
        if (!item || ['empty','trigger'].includes(item.prefab) || ['trigger','spawn','monster-spawn'].includes(item.behavior)) continue;
        const mesh = item.prefab==='character' ? makeAvatar(item.appearance) : makeItem(item.parts);
        if (item.prefab==='character') avatars.push(mesh);
        if (object.color) applyObjectColor(mesh,object.color,item.prefab==='character' ? mesh : null);
        mesh.position.set(object.x,object.y,object.z);
        mesh.scale.set(object.scale ?? 1,object.scaleY ?? 1,object.scaleZ ?? 1);
        mesh.rotation.set(...[object.rotationX,object.rotation,object.rotationZ].map(value=>T.MathUtils.degToRad(value ?? 0)));
        models.add(mesh);
      }
      if (data.terrain?.heights?.length) {
        terrainGeometry = new T.PlaneGeometry(terrainSize,terrainSize,terrainGrid-1,terrainGrid-1).rotateX(-Math.PI/2);
        const vertices = terrainGeometry.attributes.position;
        for (let index=0;index<vertices.count;index++) {
          const x = T.MathUtils.clamp(vertices.getX(index),-terrainHalf,terrainHalf);
          const z = T.MathUtils.clamp(vertices.getZ(index),-terrainHalf,terrainHalf);
          vertices.setY(index,terrainHeight(data.terrain,x,z));
        }
        terrainGeometry.computeVertexNormals();
        models.add(new T.Mesh(terrainGeometry,new T.MeshStandardMaterial({color:data.terrain.color ?? '#63835a'})));
      }
      const bounds = new T.Box3().setFromObject(models);
      if (bounds.isEmpty()) return null;
      const center = bounds.getCenter(new T.Vector3());
      const size = bounds.getSize(new T.Vector3());
      const distance = Math.max(size.length(),1);
      camera.position.copy(center).addScaledVector(new T.Vector3(1,.85,1),distance);
      camera.lookAt(center);
      camera.updateMatrixWorld(true);
      const extent = new T.Box3();
      for (const x of [bounds.min.x,bounds.max.x]) {
        for (const y of [bounds.min.y,bounds.max.y]) {
          for (const z of [bounds.min.z,bounds.max.z]) {
            extent.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
          }
        }
      }
      const span = extent.getSize(new T.Vector3());
      const aspect = 480/270;
      const halfHeight = Math.max(span.y,span.x/aspect,1)*.56;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.left = -halfHeight*aspect;
      camera.right = halfHeight*aspect;
      camera.far = distance*4+10;
      camera.updateProjectionMatrix();
      scene.add(models);
      renderer.render(scene,camera);
      return renderer.domElement.toDataURL('image/webp',.8);
    } finally {
      scene.remove(models);
      for (const avatar of avatars) disposeAvatar(avatar);
      models.traverse(node=>node.material?.dispose());
      terrainGeometry?.dispose();
    }
  }
  return {render,dispose(){renderer.dispose(); renderer.forceContextLoss();}};
}
