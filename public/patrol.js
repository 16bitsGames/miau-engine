import {compilePath,pathArrivals,pathPosition} from './motion-path.js';
import {advancePursuit} from './pursuit.js';
import {chaseObstacles,chasePath} from './chase-navigation.js';

export const patrolMemory=5;

export function createPatrol(object){
  if(!object.components?.path)return null;
  return {route:compilePath(object),speed:object.components.path.speed,time:0,returnTo:null,lost:0};
}

export function returnToPatrol(actor,solidBounds){
  const patrol=actor.patrol;
  const walls=chaseObstacles(solidBounds(),actor.floor);
  const closest=patrol.route.points.map((point,index)=>({point,index})).sort((a,b)=>
    actor.position.distanceToSquared(a.point)-actor.position.distanceToSquared(b.point));
  const destination=closest.find(({point})=>chasePath(actor.position,point,walls)!==null);
  patrol.returnTo=destination ?? closest[0];
  actor.repath=0;
}

export function advancePatrol(actor,dt,solidBounds,openDoors,arrived){
  const patrol=actor.patrol;
  if(patrol.returnTo){
    const {point,index}=patrol.returnTo;
    if(Math.hypot(actor.position.x-point.x,actor.position.z-point.z)>.12){
      if(!advancePursuit(actor,dt,{position:point,feet:actor.floor},solidBounds,openDoors,patrol.speed,false))actor.idle();
      return;
    }
    actor.floor=point.y;
    actor.move(point.x,point.z,actor.yaw,actor.stride,false,point.y);
    patrol.time=index ? (patrol.route.legs.find(leg=>leg.index===index+1)?.arrival ?? 0) : 0;
    patrol.returnTo=null;
    return;
  }
  const previous=patrol.time;
  patrol.time+=dt;
  const {x,y,z}=pathPosition(patrol.route,patrol.time);
  const dx=x-actor.position.x,dz=z-actor.position.z;
  const distance=Math.hypot(dx,y-actor.position.y,dz);
  if(distance>1e-5){
    actor.floor=y;
    actor.stride+=distance;
    if(Math.hypot(dx,dz)>1e-5)actor.yaw=Math.atan2(dx,dz);
    actor.move(x,z,actor.yaw,actor.stride,false,y);
  }else actor.idle();
  for(const point of pathArrivals(patrol.route,previous,patrol.time))arrived(point);
}
