import { vectorColliderEntries } from './public/vector-collision.js';
import * as T from 'three';
import { starter } from './catalog.js';
import {createPatrol,advancePatrol,returnToPatrol,patrolMemory} from './public/patrol.js';
import {defaultVision,seesPlayer} from './public/vision.js';
import { advancePursuit } from './public/pursuit.js';

const builtins = new Map(starter.map(asset=>[asset.id,asset]));
const radians = angles=>angles.map(T.MathUtils.degToRad);
const hasPursuit = object=>object.behavior==='monster-spawn' || object.components?.pursue || object.features?.pursue;

export function colliderBounds(object,asset,doorOpen=false) {
  const transform = new T.Matrix4().compose(
    new T.Vector3(object.x,object.y,object.z),
    new T.Quaternion().setFromEuler(new T.Euler(...radians([object.rotationX ?? 0,object.rotation ?? 0,object.rotationZ ?? 0]))),
    new T.Vector3(object.scale,object.scaleY ?? object.scale,object.scaleZ ?? object.scale)
  );
  const parts = asset?.parts ?? [{x:0,y:.6,z:0,w:.72,h:1.2,d:.72,rx:0,ry:0,rz:0}];
  const boxes = parts.map(part=>{
    const box = new T.Box3(
      new T.Vector3(-part.w/2,-part.h/2,-part.d/2),new T.Vector3(part.w/2,part.h/2,part.d/2)
    );
    if(part.mesh)box.setFromPoints(part.mesh.vertices.map(([x,y,z])=>new T.Vector3(x*part.w,y*part.h,z*part.d)));
    const angle = doorOpen ? 90 : 0;
    const local = new T.Matrix4().makeRotationFromEuler(new T.Euler(...radians([part.rx,part.ry+angle,part.rz])));
    local.setPosition(doorOpen ? -.74+part.z : part.x,part.y,doorOpen ? -.74-part.x : part.z);
    return box.applyMatrix4(local.premultiply(transform));
  });
  if (asset?.modular || asset?.collision==='parts') return boxes;
  return [boxes.reduce((box,part)=>box.union(part),new T.Box3())];
}
export function setupRoomPursuit(room,world) {
  const assets = new Map((world.assetDefinitions ?? []).map(asset=>[asset.id,asset]));
  const colliders = new Map();
  let vectorSolids = vectorColliderEntries(room.vector);
  for (const object of room.objects.values()) {
    if (hasPursuit(object) || object.components?.water || !['solid','door'].includes(object.behavior)) continue;
    colliders.set(object.id,colliderBounds(object,builtins.get(object.assetId) ?? assets.get(object.assetId)));
  }
  const actors = new Map(),pendingAlerts=new Map();
  let previousClock;

  function openDoors(x,floor,z) {
    for (const [id,boxes] of colliders) {
      const object = room.objects.get(id);
      if (object.behavior!=='door' || room.disabled.has(id) || room.consumed.has(id) || room.doors.has(id)) continue;
      if (!boxes.some(box=>x+.27>box.min.x && x-.27<box.max.x &&
          z+.27>box.min.z && z-.27<box.max.z && floor+1.23>box.min.y && floor<box.max.y)) continue;
      if (object.eventRules?.some(rule=>rule.event==='interact')) return false;
      room.doors.add(id);
      room.revision++;
      room.dirty = true;
    }
    return true;
  }

  function visionWalls(){
    return [...colliders].filter(([id])=>!room.disabled.has(id) && !room.consumed.has(id))
      .flatMap(([id,boxes])=>room.doors.has(id) ? room.sources.get(id)?.openBounds ?? [] : boxes).concat(vectorSolids.filter(([id])=>!room.disabled.has(id) && !room.consumed.has(id)).map(([,box])=>box));
  }
  function canSee(object,target,config,obstacles=visionWalls()){
    if(room.disabled.has(object.id) || room.consumed.has(object.id) || room.collected.has(object.id))return false;
    const actor=actors.get(object.id);
    const position=actor?.position ?? new T.Vector3(object.x,object.y,object.z);
    const yaw=actor?.yaw ?? T.MathUtils.degToRad(object.rotation);
    const ignored=room.doors.has(object.id) ? room.sources.get(object.id)?.openBounds : colliders.get(object.id);
    return seesPlayer(position,yaw,target,config,obstacles,ignored);
  }
  function wake(actor,peerId){
    if(actor.targetId!==peerId)actor.repath=0;
    actor.targetId=peerId;
    if(actor.patrol){
      actor.patrol.lost=0;
      actor.patrol.returnTo=null;
    }
    room.dirty=true;
  }
  return {
    canSee,
    pose(id){
      const actor=actors.get(id);
      if(!actor)return;
      const {x,y,z}=actor.position;
      return {x,y,z,rotation:T.MathUtils.radToDeg(actor.yaw)};
    },
    refresh(object,property){
      if (object.vectorId) {
        vectorSolids=vectorColliderEntries(room.vector);
        return;
      }
      const asset=builtins.get(object.assetId) ?? assets.get(object.assetId);
      if (!hasPursuit(object) && !object.components?.water && ['solid','door'].includes(object.behavior)) colliders.set(object.id,colliderBounds(object,asset));
      else colliders.delete(object.id);
      const actor=actors.get(object.id);
      if (!actor) return;
      if (!hasPursuit(object)) { actors.delete(object.id); return; }
      if (['x','y','z'].includes(property)) actor.position[property]=object[property];
      if (property==='y') actor.floor=object.y;
      if (property==='rotation') actor.yaw=T.MathUtils.degToRad(object.rotation);
      if (property.startsWith('components.path.')) {
        const time=actor.patrol?.time ?? 0;
        actor.patrol=createPatrol(object);
        if (actor.patrol) actor.patrol.time=time;
      }
      actor.speed=object.components?.pursue?.speed ?? 4.3;
      actor.repath=0;
    },
    alert(id,peerId){
      const object=room.objects.get(id);
      if(!object || !hasPursuit(object) || room.disabled.has(id) || room.consumed.has(id) || room.collected.has(id))return false;
      const actor=actors.get(id);
      if(!actor)pendingAlerts.set(id,peerId);
      else wake(actor,peerId);
      return true;
    },
    snapshot:()=>[...actors].map(([id,actor])=>({id,position:actor.position.toArray(),yaw:actor.yaw,stride:actor.stride,moving:actor.moving,running:actor.running,targetId:actor.targetId,alerted:Boolean(actor.targetId)})),
    update(clock) {
      const dt = Math.min(.1,Math.max(0,clock-(previousClock ?? clock)));
      previousClock = clock;
      const targets = [...room.peers.values()].filter(peer=>peer.state && peer.canAct()).map(peer=>({
        id:peer.id,position:new T.Vector3(...peer.state.position),feet:peer.state.position[1]-peer.state.pose.halfHeight
      }));
      const walls = [...colliders].flatMap(([id,boxes])=>
        !room.disabled.has(id) && !room.consumed.has(id) && room.objects.get(id).behavior==='solid' ? boxes : []);
      const obstacles=visionWalls();
      for (const object of room.objects.values()) {
        if (!hasPursuit(object)) continue;
        if (room.disabled.has(object.id) || room.collected.has(object.id) || room.consumed.has(object.id)) {
          pendingAlerts.delete(object.id);
          if (actors.delete(object.id)) room.dirty = true;
          continue;
        }
        let actor = actors.get(object.id);
        if (!actor) {
          actor = {
            object,position:new T.Vector3(object.x,object.y,object.z),floor:object.y,patrol:createPatrol(object),moving:false,running:false,
            speed:object.components?.pursue?.speed ?? object.features?.pursue?.speed ?? 4.3,
            yaw:T.MathUtils.degToRad(object.rotation),targetId:pendingAlerts.get(object.id),stride:0,path:[],index:0,repath:0,
            idle(){
              if(this.moving)room.dirty=true;
              this.moving=false;
            },
            move(x,z,yaw,stride,running=true,y=this.position.y) {
              this.moving=true;
              this.running=running;
              this.position.y=y;
              this.position.x = x;
              this.position.z = z;
              this.yaw = yaw;
              room.dirty = true;
            }
          };
          pendingAlerts.delete(object.id);
          actors.set(object.id,actor);
          room.dirty = true;
        }
        const patrol=actor.patrol;
        const vision=object.components?.pursue?.vision ?? (patrol ? defaultVision : undefined);
        const previousTarget=actor.targetId;
        let selected=vision ? targets.find(target=>target.id===actor.targetId) : undefined;
        if(patrol && selected){
          patrol.lost=canSee(object,selected.position,vision,obstacles) ? 0 : patrol.lost+dt;
          if(patrol.lost>=patrolMemory)selected=undefined;
        }
        let closest=Infinity;
        if(!selected) for (const target of targets) {
          if (Math.abs(target.feet-actor.position.y)>1.15) continue;
          const distance = actor.position.distanceToSquared(target.position);
          if (distance<closest && (!vision || canSee(object,target.position,vision,obstacles))) {
            closest = distance;
            selected = target;
          }
        }
        if(!selected){
          if(previousTarget){
            actor.targetId=undefined;
            room.dirty=true;
            if(patrol)returnToPatrol(actor,()=>walls);
          }
          if(patrol)advancePatrol(actor,dt,()=>walls,openDoors,point=>room.pathArrival(object,point));
          else actor.idle();
          continue;
        }
        if(selected.id!==actor.targetId)wake(actor,selected.id);
        if(!advancePursuit(actor,dt,selected,()=>walls,openDoors))actor.idle();
      }
    }
  };
}