import {Vector3} from 'three';

// Project the same bounds used for hits, including moving pursuers.
export function objectHealthBars(container){
  const bars=new Map(),point=new Vector3();
  function clear(){
    for(const bar of bars.values())bar.remove();
    bars.clear();
  }
  function update(objects,meshes,view,states){
    if(!objects.length){if(bars.size)clear();return;}
    for(const bar of bars.values())bar.hidden=true;
    for(const obj of objects){
      const config=obj.components?.health;
      if(!config?.showBar)continue;
      const mesh=meshes.get(obj.id),box=mesh?.userData.bounds;
      const life=states.get(obj.id)??config.health;
      if(!mesh?.visible||!box||!life)continue;
      box.getCenter(point);
      point.y=box.max.y+.28;
      point.project(view);
      if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))>1)continue;
      let bar=bars.get(obj.id);
      if(!bar){
        bar=document.createElement('div');
        bar.className='object-life';
        bar.append(document.createElement('span'));
        bar.setAttribute('role','meter');
        bar.setAttribute('aria-label',obj.name??obj.assetId);
        container.append(bar);
        bars.set(obj.id,bar);
      }
      bar.hidden=false;
      bar.style.left=(point.x+1)*50+'%';
      bar.style.top=(1-point.y)*50+'%';
      bar.firstChild.style.transform='scaleX('+life/config.health+')';
      bar.setAttribute('aria-valuemax',config.health);
      bar.setAttribute('aria-valuenow',life);
    }
  }
  function hit(id){
    bars.get(id)?.animate([{filter:'brightness(3)'},{filter:'none'}],{duration:220});
  }
  return {update,hit,clear};
}
