import {Vector3} from 'three';
import {compilePath,pathArrivals,pathPosition} from './public/motion-path.js';

export function setupRoomPaths(room,emit) {
  const entries=[];
  for(const object of room.objects.values()){
    if(!object.components?.path || object.components.vehicle || object.components.pursue)continue;
    const source=room.sources.get(object.id);
    const boxes=[...(source?.bounds ?? []),...(source?.openBounds ?? [])];
    entries.push({object,path:compilePath(object),boxes,original:boxes.map(box=>box.clone())});
  }
  const byId=new Map(entries.map(entry=>[entry.object.id,entry]));
  let start,previous=0;
  const displacement=new Vector3();
  return {
    get time(){return entries.length && start!==undefined ? previous : null;},
    position:id=>byId.has(id)?pathPosition(byId.get(id).path,previous):null,
    refresh(object,transform){
      const entry=byId.get(object.id);
      if (!entry) return;
      entry.path=compilePath(object);
      if (!transform) return;
      const source=room.sources.get(object.id);
      entry.boxes=[...(source?.bounds ?? []),...(source?.openBounds ?? [])];
      entry.original=entry.boxes.map(box=>box.clone());
    },
    update(clock){
      if(!entries.length || ![...room.peers.values()].some(peer=>peer.state))return;
      start??=clock;
      const time=clock-start;
      for(const {object,path,boxes,original} of entries){
        const {x,y,z}=pathPosition(path,time);
        displacement.set(x-object.x,y-object.y,z-object.z);
        for(const [index,box] of boxes.entries())box.copy(original[index]).translate(displacement);
        if(room.disabled.has(object.id)||room.consumed.has(object.id)||room.collected.has(object.id))continue;
        for(const point of pathArrivals(path,previous,time))emit(object,point);
      }
      previous=time;
      room.dirty=true;
    }
  };
}
