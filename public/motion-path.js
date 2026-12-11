export const defaultPath={speed:2,repeat:'pingpong',startPause:2,points:[{x:4,y:0,z:0,pause:2}]};
export const maxPathPoints=15;

export function pathPoints(object) {
  const {points,startPause}=object.components.path;
  const limit=(value,min,max)=>Math.min(max,Math.max(min,value));
  return [{x:object.x,y:object.y,z:object.z,pause:startPause},
    ...points.map(({x,y,z,pause})=>({
      x:limit(object.x+x,-80,80),y:limit(object.y+y,-8,40),z:limit(object.z+z,-80,80),pause
    }))];
}

export function compilePath(object) {
  const {speed,repeat}=object.components.path;
  const points=pathPoints(object);
  const order=points.map((_,index)=>index);
  if(repeat==='pingpong')order.push(...order.slice(0,-1).reverse());
  if(repeat==='loop')order.push(0);
  let duration=points[0].pause;
  const legs=[];
  for(let i=1;i<order.length;i++){
    const from=points[order[i-1]], to=points[order[i]];
    const travel=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)/speed;
    if(!travel && !to.pause)continue;
    const arrival=duration+travel;
    legs.push({from,to,start:duration,arrival,index:order[i]+1});
    duration=arrival+(i===order.length-1 && repeat!=='once'?0:to.pause);
  }
  return {duration:repeat==='once'?duration:Math.max(.1,duration),legs,points,repeat};
}

export function pathPosition(path,time) {
  const {points,legs,duration,repeat}=path;
  if(!duration || !legs.length)return points[0];
  const elapsed=repeat==='once'?Math.min(time,duration):time%duration;
  let position=points[0];
  for(const {start,arrival,from,to} of legs){
    if(elapsed<start)break;
    if(elapsed<arrival){
      const t=(elapsed-start)/(arrival-start);
      return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
    }
    position=to;
  }
  return position;
}

export function pathArrivals(path,previous,time) {
  const {duration,legs,repeat}=path;
  if(!duration || !legs.length || previous>=time)return [];
  const first=repeat==='once'?0:Math.floor(previous/duration);
  const last=repeat==='once'?0:Math.floor(time/duration);
  const arrivals=[];
  for(let cycle=first;cycle<=last;cycle++){
    for(const leg of legs){
      const at=cycle*duration+leg.arrival;
      if(at>previous && at<=time)arrivals.push(leg.index);
    }
  }
  return arrivals;
}
