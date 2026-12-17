import assert from 'node:assert/strict';
import {coastExample} from './public/examples/costa.js';
import {setupRoomVehicles} from './room-vehicles.js';

import {circuit,manualStep,circuitStep,driveMode} from './public/circuit.js';
import {raceRoute} from './public/vehicle-components.js';
const scene=coastExample(()=>crypto.randomUUID());
const room={objects:new Map(scene.objects.map(o=>[o.id,o])),peers:new Map(),sources:new Map(),
  disabled:new Set(),consumed:new Set(),collected:new Set(),paths:{position:()=>null}};
const track=circuit(raceRoute(scene.objects));
const cars=scene.objects.filter(o=>o.components?.vehicle);
assert.deepEqual(cars.map(o=>driveMode(o.components.vehicle)),['manual','cpu','cpu','cpu']);
const config=cars[0].components.vehicle;
let p={...cars[0],yaw:Math.PI,speed:32};
for(let i=0;i<240;i++)p=manualStep(track,p,p.yaw,config,Math.min(32,p.speed+14/60),0,1/60);
assert.equal(p.yaw,Math.PI);
assert.ok(p.speed<3 && p.z>-50 && p.z<-25,JSON.stringify(p));
const assisted=track.nearest(cars[0].x,cars[0].z);
let guided;
for(let i=0;i<300;i++)guided=circuitStep(track,assisted,config,18,0,1/60);
assert.ok(guided.x>-40);
const session=setupRoomVehicles(room,null,()=>{});
for(const car of scene.objects.filter(o=>o.components?.vehicle).slice(0,2)){
  const peer={id:crypto.randomUUID(),state:{position:[car.x,.62,car.z]},health:100,canAct:()=>true};
  room.peers.set(peer.id,peer);
  session.register(peer);
  session.enter(peer,car.id);
  assert.equal(session.self(peer).car,car.id);
  session.toggleReady(peer);
}
const start=performance.now()/1000;
for(let i=0;i<3600;i++){
  const at=start+i/60;
  for(const peer of room.peers.values()){
    const car=peer.car,target=track.sample(track.nearest(car.x,car.z).s+9);
    const delta=Math.atan2(target.x-car.x,target.z-car.z)-car.yaw;
    const lane=-Math.atan2(Math.sin(delta),Math.cos(delta));
    peer.vehicleInput={at,steer:Math.abs(lane)>.03?-Math.sign(lane):0,throttle:Number(car.speed<20),brake:false};
  }
  session.update(at);
}
const race=session.self([...room.peers.values()][0]).race;
assert.equal(race.phase,'finished');
assert.equal(race.ranking.length,2);
for(const driver of race.ranking)assert.equal(driver.passed,40);
console.log(race.ranking);
session.restartRace();
for(const peer of room.peers.values())assert.equal(peer.car.pathState,null);
