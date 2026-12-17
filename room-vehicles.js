import {Box3,Vector3,MathUtils} from 'three';
import {colliderBounds} from './room-pursuit.js';
import {terrainHeight} from './public/terrain.js';
import {freeSeat,objectSeats,seatPosition} from './public/seats.js';
import {createRaceSession} from './public/race-session.js';
import {circuit,circuitStep,manualStep,driveMode} from './public/circuit.js';
import {raceRoute} from './public/vehicle-components.js';

const standing=.62;
const neutral={throttle:0,steer:0,brake:true};
export function setupRoomVehicles(room,terrain,emit) {
  const cars=new Map();
  const terrainY=(x,z)=>terrainHeight(terrain,x,z);
  const visible=id=>!room.disabled.has(id) && !room.consumed.has(id) && !room.collected.has(id);
  for(const object of room.objects.values()){
    const seats=objectSeats(object);
    if(!seats.length)continue;
    const drivable=Boolean(object.components?.vehicle);
    const {id,x,y,z,rotation}=object;
    const bounds=room.sources.get(id)?.bounds ?? colliderBounds(object);
    const size=bounds.reduce((box,part)=>box.union(part),new Box3()).getSize(new Vector3());
    cars.set(id,{object,seats,drivable,occupants:Array(seats.length).fill(null),x,y:y+(drivable?terrainY(x,z):0),z,yaw:MathUtils.degToRad(rotation),speed:0,
      radius:MathUtils.clamp(Math.min(size.x,size.z)*.48,.35,1.4),height:Math.max(.5,size.y),exitDistance:Math.hypot(size.x,size.z)/2+.55});
  }
  let route=raceRoute([...room.objects.values()]) ?? [];
  let guide=circuit(route);
  let race=route.length?createRaceSession(route):null;
  let lastClock,pilotCount=0;
  const driver=peer=>peer.car?.owner===peer.id;
  const eligible=()=>[...room.peers.values()]
    .filter(peer=>peer.state && peer.canAct() && (!route[0].components.raceGate.vehicleOnly || driver(peer)))
    .map(peer=>({id:peer.id,name:'Piloto '+peer.pilotNumber,order:peer.pilotNumber}));
  function toggleReady(peer){
    if(!race)return;
    race.sync(performance.now()/1000,eligible());
    race.toggle(peer.id);
    room.dirty=true;
  }
  function restartRace(){
    if(race?.phase!=='finished')return;
    race=createRaceSession(route);
    for(const car of cars.values()){
      if(!car.drivable)continue;
      const {x,y,z,rotation}=car.object;
      Object.assign(car,{pathState:null,x,y:y+terrainY(x,z),z,yaw:MathUtils.degToRad(rotation),speed:0});
    }
    for(const peer of room.peers.values()){
      peer.won=false;
      peer.vehicleInput=null;
      if(peer.state && peer.car)seat(peer,peer.car);
    }
    room.dirty=true;
  }
  function blockers(id,x,y,z,radius,height){
    for(const [otherId,source] of room.sources){
      if(otherId===id || cars.has(otherId) || !visible(otherId) || source.object.components?.pursue ||
        (source.object.components?.water || !['solid','door'].includes(source.object.behavior)))continue;
      const boxes=room.doors.has(otherId) && source.openBounds ? source.openBounds : source.bounds;
      if(boxes.some(box=>box.max.y>y+.06 && box.min.y<y+height &&
        x+radius>box.min.x && x-radius<box.max.x && z+radius>box.min.z && z-radius<box.max.z))return true;
    }
    for(const [otherId,car] of cars){
      if(race?.phase==='running' && car.drivable && (!car.owner || !race.isRacing(car.owner)))continue;
      if(otherId!==id && visible(otherId) && (car.drivable || ['solid','door'].includes(car.object.behavior)) && Math.hypot(x-car.x,z-car.z)<radius+car.radius &&
        y+height>car.y && y<car.y+car.height)return true;
    }
    return false;
  }
  function seat(peer,car){
    peer.state.position=seatPosition(car.seats[peer.seatIndex],car.x,car.y,car.z,car.yaw);
    peer.state.yaw=Math.atan2(Math.sin(car.yaw),Math.cos(car.yaw));
    peer.state.pose={...peer.state.pose,crouch:0,seatPose:car.owner===peer.id?'driver':'passenger',swim:false,swimPhase:0,halfHeight:standing,stride:0,airborne:false,rise:0,lift:0,lean:0};
  }
  function release(peer,forced=false){
    const car=peer.car;
    if(!car)return;
    if(!forced){
      const offset=car.exitDistance;
      const angles=[Math.PI/2,-Math.PI/2,Math.PI,0];
      const exits=angles.map(angle=>[car.x+Math.sin(car.yaw+angle)*offset,car.z+Math.cos(car.yaw+angle)*offset]);
      const exit=exits.find(([x,z])=>Math.abs(x)<79 && Math.abs(z)<79 && !blockers(car.object.id,x,terrainY(x,z),z,.29,1.24));
      if(!exit){peer.effect({action:'showMessage',text:'Sem espaço para sair.'});return;}
      peer.state.position=[exit[0],terrainY(...exit)+standing,exit[1]];
      peer.teleportUntil=performance.now()+450;
    }
    const driver=car.owner===peer.id;
    car.occupants[peer.seatIndex]=null;
    if(driver){car.owner=null;car.speed=0;}
    peer.car=null;
    peer.seatIndex=null;
    delete peer.state.pose.seatPose;
    peer.vehicleInput=null;
    room.dirty=true;
    if(!forced && driver)emit('vehicleExit',car.object,peer);
  }
  function enter(peer,id){
    const car=cars.get(id);
    if(!peer.state || !peer.canAct() || peer.car || !car || !visible(id))return;
    const index=freeSeat(car.seats,car.occupants);
    if(index<0)return;
    const [x,y,z]=peer.state.position;
    if(Math.hypot(x-car.x,z-car.z)>car.radius+2 || Math.abs(y-car.y)>Math.max(3,car.height))return;
    const driver=car.drivable && car.seats[index].role==='driver';
    car.occupants[index]=peer.id;
    if(driver)car.owner=peer.id;
    peer.car=car;
    peer.seatIndex=index;
    peer.vehicleInput=null;
    peer.teleportUntil=0;
    seat(peer,car);
    room.dirty=true;
    if(driver)emit('vehicleEnter',car.object,peer);
  }
  function retire(peer){
    if(!race)return;
    race.retire(peer.id);
    room.dirty=true;
  }
  return {
    enter,release,retire,toggleReady,restartRace,
    register:peer=>{peer.pilotNumber=++pilotCount;},
    refresh(object,property,transform){
      if (property.startsWith('components.raceGate.')) {
        route=raceRoute([...room.objects.values()]) ?? [];
        guide=circuit(route);
        for(const car of cars.values())car.pathState=null;
        race=route.length ? createRaceSession(route) : null;
      }
      const car=cars.get(object.id);
      if (!car) return;
      car.seats=objectSeats(object);
      if (transform) {
        if (property==='x' || property==='y' || property==='z') car[property]=object[property]+(property==='y' && car.drivable ? terrainY(car.x,car.z) : 0);
        if (property==='rotation') car.yaw=MathUtils.degToRad(object.rotation);
        const bounds=room.sources.get(object.id)?.bounds ?? colliderBounds(object);
        const size=bounds.reduce((box,part)=>box.union(part),new Box3()).getSize(new Vector3());
        car.radius=MathUtils.clamp(Math.min(size.x,size.z)*.48,.35,1.4);
        car.height=Math.max(.5,size.y);
        car.exitDistance=Math.hypot(size.x,size.z)/2+.55;
      }
    },
    snapshot:()=>[...cars].map(([id,c])=>({id,position:[c.x,c.y,c.z],yaw:c.yaw,speed:c.speed,owner:c.owner ?? null,occupants:c.occupants})),
    self:peer=>({car:peer.car?.object.id ?? null,seat:peer.seatIndex ?? null,driver:peer.car?.owner===peer.id,exit:!peer.car && peer.teleportUntil>performance.now()?peer.state?.position:null,
      race:race?.view(peer.id)}),
    update(clock){
      const elapsed=Math.min(.13,Math.max(0,clock-(lastClock ?? clock)));
      lastClock=clock;
      if(race){
        for(const peer of room.peers.values())if(!peer.health)retire(peer);
        race.sync(clock,eligible());
        room.dirty=true;
      }
      for(const car of cars.values()){
        const position=room.paths.position(car.object.id);
        if(position){car.x=position.x;car.y=position.y;car.z=position.z;room.dirty=true;}
      }
      for(const peer of room.peers.values()){
        const car=peer.car;
        if(car && (!peer.health || !visible(car.object.id)))release(peer,true);
        else if(driver(peer) && peer.canAct() && (!race || race.isRacing(peer.id))){
          const {throttle,steer,brake} = clock-(peer.vehicleInput?.at ?? -Infinity)<.28 ? peer.vehicleInput : neutral;
          const config=car.object.components.vehicle;
          const steps=Math.max(1,Math.ceil(elapsed/.025)), dt=elapsed/steps;
          for(let i=0;i<steps;i++){
            const target=brake ? 0 : throttle*config.maxSpeed*(throttle<0?.45:1);
            const change=config.acceleration*(brake?3:1)*dt;
            car.speed+=MathUtils.clamp(target-car.speed,-change,change);
            if(guide && driveMode(config)==='assisted'){
              car.pathState??=guide.nearest(car.x,car.z);
              Object.assign(car,circuitStep(guide,car.pathState,config,car.speed,steer,dt));
              continue;
            }
            const {x,z,yaw,speed}=manualStep(guide,car,car.yaw,config,car.speed,steer,dt);
            car.speed=speed;
            const y=terrainY(x,z)+car.object.y;
            if(Math.abs(x)>78 || Math.abs(z)>78 || blockers(car.object.id,x,y,z,car.radius,car.height)){car.speed=0;break;}
            car.x=x;car.y=y;car.z=z;car.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
          }
          room.dirty=true;
        }
      }
      for(const peer of room.peers.values()){
        if(peer.car && peer.health)seat(peer,peer.car);
        if(!peer.state || !peer.canAct())continue;
        const result=race?.advance(peer.id,peer.state.position,driver(peer),visible);
        if(!result)continue;
        emit('racePass',result.gate,peer);
        if(result.finished){
          peer.won=true;
          if(driver(peer))peer.car.speed=0;
        }
      }
    }
  };
}
