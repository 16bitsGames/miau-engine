// Keep foliage, floor markings, effects and pickups traversable.
const solidModels=new Set([
  'lamp','fence','gate','astral-arch','obelisk','column','rampart','void-spire',
  'kiln','anvil','throne','bank','rose','blue','honey','mill','pine'
]);

export function addSceneryCollisions(objects,makeId){
  for(const o of objects.slice()){
    if(o.behavior!=='decor'||!o.assetId.startsWith('dawn-'))continue;
    const model=o.assetId.slice(5);
    if(solidModels.has(model)){
      o.behavior='solid';
      continue;
    }
    // Standard empty solids grouped with their model, so the canopy and
    // overhead decorations don't block the path beneath them.
    function box(name,dx,width,height,depth){
      o.groupId??=makeId();
      o.groupName??=o.name??name;
      const yaw=o.rotation*Math.PI/180;
      const offset=dx*o.scale;
      objects.push({
        id:makeId(),assetId:'empty',name:'Colisão · '+name,behavior:'solid',
        groupId:o.groupId,groupName:o.groupName,
        x:o.x+offset*Math.cos(yaw),y:o.y,z:o.z-offset*Math.sin(yaw),
        rotation:o.rotation,scale:width*o.scale/.36,
        scaleY:height*(o.scaleY??o.scale)/.36,scaleZ:depth*(o.scaleZ??o.scale)/.36
      });
    }
    switch(model){
      case 'bloom':case 'oak':case 'amber':box('Tronco',0,.62,2.92,.67);break;
      case 'elder':box('Cedro',0,1.76,7.2,1.66);break;
      case 'banner':
        for(const side of [-1,1])box('Mastro',side*2.6,.14,3.18,.14);
        break;
      case 'altar':
        box('Altar',0,3.36,.63,3.36);
        for(const side of [-1,1])box('Pilar',side*1.27,.72,3.5,.6);
        break;
    }
  }
}
