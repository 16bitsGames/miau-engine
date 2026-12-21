import {characterState,watchStatuses} from './public/character-status.js';
import {Basketball,isBasketball} from './public/basketball.js';
import {Football,isFootball} from './public/football.js';
import {Tennis,isTennis} from './public/tennis.js';
import {Islands,isAmber} from './public/amber.js';
import {PoolRoom,isPool} from './room-pool.js';
import {resolveNumbers} from './public/graph-numbers.js';
import {createEventFlow,ensureEventIds} from './public/event-flow.js';
import {tryActions} from './public/zone-events.js';
import { vectorClipsForObject } from './public/vector-animation.js';
import { vectorEventSources } from './public/vector-collision.js';
import {dialogueDistance,dialogueLine,dialoguePresentation,replyAllowed} from './public/dialogue.js';
import { appearanceSchema } from './appearance-schema.js';
import {propertyNumber,readPropertyVariable,applyObjectProperty,objectProperty,validPropertyValue} from './public/object-properties.js';
import { defaultPlayerSettings,damageObject,damageObjectByAmount } from './public/object-health.js';
import {roomScripts} from './room-scripts.js';
import { punchHitsPlayer,playerPunchTarget,punchImpactMs,punchDurationMs } from './public/punch-hit.js';
import { resolveWeaponShot,blastTargets,shotTravelSeconds } from './public/shot-target.js';
import { weaponById,refreshWeapon,spendShot,setWeapon,normalizeWeaponScene } from './public/weapons.js';
import {dropInRange,inventoryAction,inventoryActions,inventoryEventByAction,inventoryReach,maxInventoryDrops} from './public/inventory-interactions.js';
import { createPlayerProgress, updatePlayerProgress } from './public/player-progress.js';
import { setupRoomPaths } from './room-paths.js';
import { setupRoomVehicles } from './room-vehicles.js';
import { setupRoomEffects } from './room-effects.js';
import { setupRoomPursuit, colliderBounds } from './room-pursuit.js';
import * as T from 'three';
import {deathDuration} from './public/avatar.js';
import { terrainHeight } from './public/terrain.js';
import { starter, triggerDefaults } from './catalog.js';
import {effectSwitches,initialDisabledEffects,setEffectEnabled} from './public/effect-switches.js';
import {accessoryLights} from './public/accessory-blueprint.js';
import { modelClipKey } from './public/model-animation.js';
import { activationSpec, zoneRules, runZoneEvents, runSceneEvents, runPlayerEvent, runMovementEvents, movementEvents, matchingDeliveryRule } from './public/zone-events.js';
import { randomUUID } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';

const vehicleInput=z.object({throttle:z.number().int().min(-1).max(1),steer:z.number().int().min(-1).max(1),brake:z.boolean()});
const playerState = z.object({
  position:z.tuple([z.number().min(-110).max(110),z.number().min(-30).max(105),z.number().min(-110).max(110)]),
  yaw:z.number().min(-Math.PI).max(Math.PI),
  pose:z.object({
    stride:z.number().min(-1).max(1),crouch:z.number().min(0).max(1),airborne:z.boolean(),
    rise:z.number().min(-1).max(1),death:z.number().min(0).max(1),movement:z.enum(movementEvents).optional(),jumpCount:z.number().int().min(0).max(8).optional(),
    seatPose:z.enum(['driver','passenger']).optional(),headPitch:z.number().min(-1.35).max(1.35).optional(),
    swim:z.boolean().optional(),swimPhase:z.number().min(0).max(2*Math.PI).optional(),
    halfHeight:z.number().min(.42).max(.62),lift:z.number().min(0).max(.075),lean:z.number().min(0).max(.25)
  }),
  appearance:appearanceSchema, vehicleInput:vehicleInput.optional()
});
const roomQuery = z.object({world:z.uuid(),room:z.uuid()});
import {eliminationRound} from './room-elimination.js';
const maxPlayers = 16;

export function attachRooms(server,loadWorld,publicOrigin) {
  const rooms = new Map(),restarts=new Map();
  const sockets = new WebSocketServer({noServer:true,maxPayload:16384,perMessageDeflate:false});

  function broadcast(room) {
    const players = [...room.peers.values()].filter(peer=>peer.state && (!room.elimination || peer.inRound && peer.health>0)).map(peer=>({id:peer.id,...peer.state,weapon:peer.progress.weapon,shot:peer.shot,punch:peer.punch}));
    const snapshot = {type:'snapshot',sync:room.scripts?.snapshot(),players,count:room.peers.size,sceneScoped:room.sceneScoped,actors:room.pursuit.snapshot(),vehicles:room.vehicles.snapshot(),pathTime:room.paths.time,drops:[...room.drops.values()],
      world:{revision:room.revision,doors:[...room.doors],collected:[...room.collected],
        disabled:[...room.disabled],consumed:[...room.consumed],
        disabledLights:[...room.disabledEffects.light],disabledParticles:[...room.disabledEffects.particles],
        accessoryLightOverrides:[...room.accessoryLightOverrides],properties:[...room.propertyChanges.values()]}};
    for (const [socket,peer] of room.peers) {
      if (socket.readyState===WebSocket.OPEN && socket.bufferedAmount<65536) {
        const world=peer.pickups.size ? {...snapshot.world,collected:[...room.collected,...peer.pickups],
          consumed:[...room.consumed,...peer.pickups]} : snapshot.world;
        socket.send(JSON.stringify({...snapshot,world,self:{...(room.sport?{[room.sportType]:{seat:peer.sportSeat,ready:room.peers.size===2,state:room.sport.s}}:{}),amberError:peer.amberError,amber:room.amber?.snapshot(peer),pool:room.pool?.snapshot(peer.poolSeat,room.peers.size===2),duel:room.elimination?.snapshot(peer),...room.vehicles.self(peer),health:peer.health,won:peer.won,respawns:peer.respawns,checkpoint:peer.checkpoint,progress:{...peer.progress,items:[...peer.progress.items]}}}));
        delete peer.amberError;
      }
    }
  }
  const aim = z.tuple([z.number().min(-1).max(1),z.number().min(-1).max(1),z.number().min(-1).max(1)]);
  const interaction = z.discriminatedUnion('type',[
    z.object({type:z.literal('dialogueOpen'),id:z.uuid()}),
    z.object({type:z.literal('dialogueReply'),id:z.uuid(),node:z.uuid(),reply:z.uuid()}),
    z.object({type:z.literal('dialogueClose'),id:z.uuid(),node:z.uuid()}),
    z.object({type:z.literal('inventoryAction'),operation:z.enum(inventoryActions),item:z.string().trim().min(1).max(40),id:z.uuid().optional()}),
    z.object({type:z.literal('inventoryPickup'),id:z.uuid()}),
    z.object({type:z.literal('eventKey'),key:z.string().regex(/^[a-z0-9 ]$/)}),
    z.object({type:z.literal('raceReady')}),
    z.object({type:z.literal('raceRestart')}),
    z.object({type:z.literal('vehicleEnter'),id:z.uuid()}),
    z.object({type:z.literal('vehicleExit')}),
    z.object({type:z.literal('door'),id:z.uuid(),open:z.boolean()}),
    z.object({type:z.literal('interact'),id:z.uuid()}),
    z.object({type:z.literal('fireWeapon'),direction:aim}),
    z.object({type:z.literal('playerPunch'),direction:aim}),
    z.object({type:z.literal('respawn'),keepCheckpoint:z.boolean().default(false)})
  ]);

  function roomShotTargets(room,includeDecor=false) {
    const actors = new Map(room.pursuit.snapshot().map(actor=>[actor.id,actor]));
    const targets = [];
    for (const [id,source] of room.sources) {
      const object = source.object;
      if (!source.bounds || room.disabled.has(id) || room.consumed.has(id) || room.collected.has(id)) continue;
      const reacts = object.components?.health || room.rules.get(id)?.some(rule=>rule.event==='hit');
      if (!reacts && object.behavior!=='solid' && object.behavior!=='door' && !(includeDecor && object.behavior==='decor')) continue;
      let boxes = room.doors.has(id) && source.openBounds ? source.openBounds : source.bounds;
      const actor = actors.get(id);
      if (actor) {
        const delta = new T.Vector3(actor.position[0]-object.x,actor.position[1]-object.y,actor.position[2]-object.z);
        boxes = boxes.map(box=>box.clone().translate(delta));
      }
      targets.push({object,reacts,boxes});
    }

    return targets;
  }
  const playerTarget = Symbol('playerTarget');
  function attackTargets(room,attacker,includeDecor=false) {
    const targets = roomShotTargets(room,includeDecor);
    if (!room.playerSettings.friendlyFire) return targets;
    for (const other of room.peers.values()) {
      if (other===attacker || !other.state || !other.canAct()) continue;
      const {position,pose} = other.state;
      const box = new T.Box3().setFromCenterAndSize(new T.Vector3(...position),new T.Vector3(.57,2*pose.halfHeight,.57));
      // Only the shared hit tests use this proxy. Health belongs to the player.
      targets.push({object:{[playerTarget]:other,components:{health:true}},reacts:true,boxes:[box]});
    }
    return targets;
  }

  function startRoomPunch(room,peer,action) {
    const id = action.target;
    const now = performance.now();
    if (!peer.state || !peer.canAct() || now<(room.punchUntil.get(id) ?? 0) ||
        !peer.effect({action:'animateCharacter',target:id,animation:'punch'})) return false;
    const animation = room.animations.get(id);
    const respawns = peer.respawns;
    room.punchUntil.set(id,now+punchDurationMs);
    const timer = setTimeout(()=>{
      if (peer.respawns!==respawns || !peer.canAct() || ![...room.peers.values()].includes(peer) ||
          room.disabled.has(id) || room.consumed.has(id) || room.animations.get(id)!==animation) return;
      const object = room.objects.get(id), source = room.sources.get(id);
      if (!source?.bounds) return;
      const actor = room.pursuit.snapshot().find(actor=>actor.id===id);
      const [x,y,z] = actor?.position ?? [object.x,object.y,object.z];
      const delta = new T.Vector3(x-object.x,y-object.y,z-object.z);
      const boxes = source.bounds.map(box=>box.clone().translate(delta));
      const position = new T.Vector3(x,y+.62,z);
      const yaw = actor?.yaw ?? T.MathUtils.degToRad(object.rotation);
      const direction = new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
      const cover = roomShotTargets(room).filter(entry=>entry.object.id!==id &&
        (entry.object.behavior==='solid' || entry.object.behavior==='door'));
      if (punchHitsPlayer({position,direction,boxes,player:new T.Vector3(...peer.state.position),range:action.range,cover})) {
        room.applyDamage(peer,action.amount,true);
      }
    },punchImpactMs);
    timer.unref();
    return true;
  }
  function applyRoomWeaponHits(room,peer,hits,weaponId) {
    for (const hit of hits) {
      if (hit[playerTarget]) {
        room.applyDamage(hit[playerTarget],weaponById(weaponId).damage,true);
        continue;
      }
      const damage = damageObject(room.objectHealth,hit,weaponId);
      showRoomObjectDamage(room,peer,hit,damage,true);
    }

  }

  function showRoomObjectDamage(room,peer,hit,damage,isShot) {
    if(damage)room.hitUntil.set(hit.id,performance.now()+350);
    const options = {rules:room.rules.get(hit.id) ?? [],health:100*peer.health/peer.maxHealth,variables:room.variables,
      ...roomActions(room),effect:peer.effect,items:peer.progress.items};
    if (damage?.health>0) peer.effect({action:'showMessage',text:'Vida do alvo: '+damage.health+'/'+damage.max});
    if (isShot) runPlayerEvent({event:'hit',...options});
    if (isShot || damage) runPlayerEvent({event:'receiveHit',...options});
    if (damage?.health===0) {
      if (damage.hide) { room.consumed.add(hit.id); room.revision++; }
      runPlayerEvent({event:'destroyed',...options});
    }
  }

  function applyInventoryInteraction(room,peer,action){
    if(!peer.state || !peer.canAct())return;
    if(action.type==='inventoryPickup'){
      const drop=room.drops.get(action.id);
      if(!drop || peer.car || !dropInRange(drop,peer.state.position))return;
      if(!updatePlayerProgress(peer.progress,{action:'giveItem',item:drop.item,amount:1}))return;
      room.drops.delete(drop.id);
      room.dirty=true;
      room.playerEvent('inventoryCollect',peer,drop.item);
      return;
    }
    const {operation,item}=action;
    if(peer.car && ['drop','deliver'].includes(operation))return;
    if(operation==='drop' && room.drops.size>=maxInventoryDrops){
      peer.effect({action:'showMessage',text:'Há muitos itens no chão.'});
      return;
    }
    const inventoryBefore=operation==='deliver'?new Map(peer.progress.items):null;
    let rules;
    if(operation==='deliver'){
      const id=action.id, source=room.sources.get(id);
      rules=room.rules.get(id) ?? [];
      const point=new T.Vector3(...peer.state.position);
      const bounds=room.doors.has(id) && source?.openBounds ? source.openBounds : source?.bounds;
      if(!bounds || room.disabled.has(id) || room.collected.has(id) || room.consumed.has(id) ||
        !bounds.some(box=>box.distanceToPoint(point)<=inventoryReach) ||
        !matchingDeliveryRule(rules,item,inventoryBefore,room.variables,100*peer.health/peer.maxHealth)){
        peer.effect({action:'showMessage',text:'Esse objeto não aceita a entrega agora.'});
        return;
      }
    }
    if(!inventoryAction(peer.progress,operation,item))return;
    if(operation==='drop'){
      const [x,y,z]=peer.state.position, yaw=peer.state.yaw;
      const id=randomUUID();
      room.drops.set(id,{id,item,x:x+Math.sin(yaw)*.75,y:y-peer.state.pose.halfHeight+.24,z:z+Math.cos(yaw)*.75});
    }
    if(operation==='deliver'){
      runPlayerEvent({event:'inventoryDeliver',inventoryItem:item,rules,health:100*peer.health/peer.maxHealth,variables:room.variables,
        ...roomActions(room),effect:peer.effect,items:inventoryBefore});
    }
    room.playerEvent(inventoryEventByAction[operation],peer,item);
    room.dirty=true;
  }

  function dialogueReachable(room,peer,object){
    if(!object?.dialogue || !peer.state || !peer.canAct() || peer.car || room.disabled.has(object.id) ||
        room.collected.has(object.id) || room.consumed.has(object.id))return false;
    const source=room.sources.get(object.id);
    const bounds=room.doors.has(object.id) && source?.openBounds ? source.openBounds : source?.bounds;
    const point=new T.Vector3(...peer.state.position);
    const actor=room.pursuit.snapshot().find(actor=>actor.id===object.id);
    if(actor)point.sub(new T.Vector3(actor.position[0]-object.x,actor.position[1]-object.y,actor.position[2]-object.z));
    return bounds?.some(box=>box.distanceToPoint(point)<=dialogueDistance);
  }
  function applyDialogue(room,peer,action){
    const close=()=>{peer.dialogue=null;peer.sendDialogue(null);};
    if(action.type==='dialogueClose'){
      if(peer.dialogue?.id===action.id && peer.dialogue.node===action.node)peer.dialogue=null;
      return;
    }
    const object=room.objects.get(action.id);
    if(!dialogueReachable(room,peer,object))return close();
    const show=node=>{
      if(!node)return close();
      peer.dialogue={id:object.id,node:node.id};
      peer.sendDialogue(dialoguePresentation(object,node,peer.progress.items));
    };
    if(action.type==='dialogueOpen')return show(dialogueLine(object,object.dialogue.start));
    if(peer.dialogue?.id!==action.id || peer.dialogue.node!==action.node)return;
    const node=dialogueLine(object,peer.dialogue.node);
    const reply=node?.replies.find(reply=>reply.id===action.reply);
    if(!reply || !replyAllowed(reply,peer.progress.items))return show(node);
    peer.dialogue=null;
    runPlayerEvent({event:'dialogueChoice',dialogueReply:reply.id,rules:room.rules.get(object.id) ?? [],
      health:100*peer.health/peer.maxHealth,variables:room.variables,...roomActions(room),effect:peer.effect,items:peer.progress.items});
    if(!dialogueReachable(room,peer,object))return close();
    show(dialogueLine(object,reply.next));
  }

  function applyInteraction(room,peer,action) {
    if(action.type==='dialogueOpen' || action.type==='dialogueReply' || action.type==='dialogueClose')return applyDialogue(room,peer,action);
    if(action.type==='inventoryAction' || action.type==='inventoryPickup')return applyInventoryInteraction(room,peer,action);
    if(action.type==='eventKey'){
      if (!peer.state || !peer.canAct()) return;
      room.playerEvent('keyPressed',peer,undefined,action.key);
      if (!peer.canAct() || peer.car) return;
      const point = new T.Vector3(...peer.state.position);
      let nearest, best = 2.1;
      for (const [id,rules] of room.rules) {
        if (room.disabled.has(id) || room.consumed.has(id) || room.collected.has(id) ||
            !rules.some(rule=>rule.event==='keyPressed' && (rule.inputKey ?? 'q')===action.key)) continue;
        const source = room.sources.get(id);
        const parts = room.doors.has(id) && source?.openBounds ? source.openBounds : source?.bounds;
        if (!parts?.length) continue;
        const distance = parts.reduce((box,part)=>box.union(part),new T.Box3()).distanceToPoint(point);
        if (distance<best) { best=distance; nearest=source; }
      }
      if (nearest) {
        const object = nearest.object;
        runPlayerEvent({event:'keyPressed',inputKey:action.key,rules:room.rules.get(object.id),
          health:100*peer.health/peer.maxHealth,variables:room.variables,...roomActions(room),effect:peer.effect,
          items:peer.progress.items,setDoor:object.behavior==='door' && object.assetId==='house-door'
            ? open=>changeSharedDoor(room,object,open,nearest) : undefined});
      }
      return;
    }
    if(action.type==='raceReady')return room.vehicles.toggleReady(peer);
    if(action.type==='raceRestart')return room.vehicles.restartRace();
    if(action.type==='vehicleEnter')return room.vehicles.enter(peer,action.id);
    if(action.type==='vehicleExit')return room.vehicles.release(peer);
    if (action.type==='playerPunch') {
      const now = performance.now();
      const direction = new T.Vector3(...action.direction);
      if (!peer.state || !peer.canAct() || peer.progress.weapon || now<(peer.nextPunch ?? 0) ||
          direction.lengthSq()<=.99 || direction.lengthSq()>=1.01) return;
      direction.normalize();
      peer.attackUntil=now+460;
      peer.nextPunch = now+punchDurationMs;
      peer.punch = (peer.punch ?? 0)+1;
      peer.effect({action:'playerPunch'});
      room.dirty = true;
      const respawns = peer.respawns;
      const timer = setTimeout(()=>{
        if (peer.respawns!==respawns || !peer.canAct() || peer.progress.weapon || ![...room.peers.values()].includes(peer)) return;
        const origin = new T.Vector3(...peer.state.position).add(new T.Vector3(0,.3,0));
        const target = playerPunchTarget(origin,direction,room.playerSettings.punchRange,attackTargets(room,peer));
        if (!target) return;
        if (target[playerTarget]) {
          room.applyDamage(target[playerTarget],room.playerSettings.punchDamage,true);
          return;
        }
        const damage = damageObjectByAmount(room.objectHealth,target,room.playerSettings.punchDamage);
        showRoomObjectDamage(room,peer,target,damage,false);
        room.dirty = true;
      },punchImpactMs);
      timer.unref();
      return;
    }
    if (action.type==='fireWeapon') {
      const weapon = weaponById(peer.progress.weapon);
      const now = performance.now();
      const direction = new T.Vector3(...action.direction);
      if (!peer.state || !peer.canAct() || !weapon || direction.lengthSq()<=.99 || direction.lengthSq()>=1.01 || !spendShot(peer.progress,now)) return;
      peer.shot = (peer.shot ?? 0)+1;
      room.dirty = true;
      direction.normalize();
      const origin = new T.Vector3(...peer.state.position);
      origin.y += .3;
      peer.attackUntil=now+300;
      const {hits,ends,impact} = resolveWeaponShot(origin,direction,attackTargets(room,peer,Boolean(weapon.blastRadius)),weapon);
      const weaponId = peer.progress.weapon;
      for (const viewer of room.peers.values()) viewer.effect({action:viewer===peer?'weaponFired':'weaponTrace',
        weapon:weaponId,origin:origin.toArray(),ends});
      if (impact) {
        const respawns = peer.respawns;
        const timer = setTimeout(()=>{
          if (!room.peers.size || peer.respawns!==respawns || ![...room.peers.values()].includes(peer)) return;
          for (const viewer of room.peers.values()) viewer.effect({action:'weaponBlast',position:impact.toArray(),radius:weapon.blastRadius});
          applyRoomWeaponHits(room,peer,blastTargets(impact,direction,attackTargets(room,peer),weapon.blastRadius,hits),weaponId);
          room.dirty = true;
        },shotTravelSeconds(origin.distanceTo(impact),weapon)*1000);
        timer.unref();
      } else if (!weapon.blastRadius) applyRoomWeaponHits(room,peer,hits,weaponId);
      room.playerEvent('shoot',peer);
      return;
    }
    if (action.type==='respawn') {
      if(room.elimination)return;
      if (peer.awaitingPosition || (!peer.health && room.playerSettings.restartOnDeath)) return;
      room.vehicles.release(peer,true);
      peer.dialogue=null;
      room.vehicles.retire(peer);
      peer.health = peer.maxHealth;
      peer.rising = false;
      peer.jumpCount=0;
      runMovementEvents(undefined,peer.movementState,0);
      if (!action.keepCheckpoint) {
        peer.checkpoint = null;
        peer.progress.stage = 0;
        peer.progress.objectivesActive=room.objectivesAtStart;
        setWeapon(peer.progress,room.playerSettings.weapon);
      }
      peer.won = false;
      peer.respawns++;
      peer.teleportUntil = 0;
      peer.awaitingPosition = true;
      peer.lastUpdate = -Infinity;
      peer.damageCooldowns.clear();
      peer.healingContacts.clear();
      peer.zoneStates.clear();
      room.dirty = true;
      return;
    }
    const object = room.objects.get(action.id);
    if (!peer.state || !peer.canAct() || !object || room.disabled.has(object.id) || room.consumed.has(object.id) ||
        (room.collected.has(object.id) && !object.components?.healOnTouch) || peer.pickups.has(object.id)) return;
    const rules = room.rules.get(object.id) ?? [];
    const custom = rules.some(rule=>rule.event==='interact');
    if (action.type==='interact') {
      if (!custom || object.behavior==='trigger') return;
      const source = room.sources.get(object.id);
      const bounds = room.doors.has(object.id) && source?.openBounds ? source.openBounds : source?.bounds;
      if (!bounds) return;
      const point = new T.Vector3(...peer.state.position);
      const body = bounds.reduce((box,part)=>box.union(part),new T.Box3());
      const actor = room.pursuit.snapshot().find(actor=>actor.id===object.id);
      if (actor) body.translate(new T.Vector3(actor.position[0]-object.x,actor.position[1]-object.y,actor.position[2]-object.z));
      if (body.distanceToPoint(point)>2.25) return;
      const setDoor = object.behavior==='door' && object.assetId==='house-door'
        ? open=>changeSharedDoor(room,object,open,source)
        : undefined;
      runPlayerEvent({event:'interact',rules,health:100*peer.health/peer.maxHealth,variables:room.variables,
        ...roomActions(room),setDoor,effect:peer.effect,items:peer.progress.items});
      return;
    }
    if (custom || rules.some(rule=>rule.event==='keyPressed') || object.components?.pursue || object.features?.pursue) return;
    const [x,y,z] = peer.state.position;
    if (object.behavior!=='door' || object.assetId!=='house-door' ||
        Math.hypot(x-object.x,z-object.z)>2.85 || Math.abs(y-object.y-1)>2.1) return;
    changeSharedDoor(room,object,action.open);
  }
  function changeSharedDoor(room,object,open,source) {
    if (room.doors.has(object.id)===open) return;
    const bounds = open ? source?.openBounds : source?.bounds;
    if (bounds && [...room.peers.values()].some(peer=>{
      if (!peer.state || !peer.canAct()) return false;
      const [x,y,z] = peer.state.position;
      const h = peer.state.pose.halfHeight;
      return bounds.some(box=>x+.27>box.min.x && x-.27<box.max.x &&
        y+h>box.min.y && y-h<box.max.y && z+.27>box.min.z && z-.27<box.max.z);
    })) return;
    if (open) room.doors.add(object.id);
    else room.doors.delete(object.id);
    room.revision++;
    room.dirty = true;
  }
  function buildRoom(world) {
    normalizeWeaponScene(world);
    const vector=structuredClone(world.vector);
    const drawings=vector?.mode==='2d' ? vectorEventSources(vector) : [];
    const drawingBounds=new Map(drawings.map(({object,bounds})=>[object.id,bounds]));
    const objects = new Map([...structuredClone(world.objects),...drawings.map(({object})=>object)].map(object=>[object.id,object]));
    const zones = [], disabled = new Set(), rules = new Map(), sources = new Map();
    const assets = new Map([...starter,...(world.assetDefinitions ?? [])].map(asset=>[asset.id,asset]));
    for (const object of objects.values()) {
      if (object.behavior==='trigger' || object.dialogue || object.eventRules?.length || object.components?.health || object.components?.damageOnTouch || object.components?.vehicle || object.components?.seats || object.components?.path) {
        const mesh = new T.Object3D();
        mesh.userData.object = object;
        const asset = assets.get(object.assetId);
        if (object.behavior!=='trigger') mesh.userData.bounds = object.vectorId ? [drawingBounds.get(object.id)] : colliderBounds(object,asset);
        if (object.behavior==='door' && asset?.behavior==='door') mesh.userData.openBounds = colliderBounds(object,asset,true);
        mesh.position.set(object.x,object.y,object.z);
        mesh.rotation.set(...[object.rotationX ?? 0,object.rotation ?? 0,object.rotationZ ?? 0].map(T.MathUtils.degToRad));
        mesh.scale.set(object.scale,object.scaleY ?? object.scale,object.scaleZ ?? object.scale);
        zones.push(mesh);
        sources.set(object.id,mesh.userData);
        rules.set(object.id,zoneRules(object,triggerDefaults));
      }
      if (!sources.has(object.id)) {
        const asset = assets.get(object.assetId);
        sources.set(object.id,{object,bounds:object.vectorId ? [drawingBounds.get(object.id)] : colliderBounds(object,asset),
          openBounds:object.behavior==='door' ? colliderBounds(object,asset,true) : undefined});
      }
      const activation = activationSpec(object);
      if (!activation) continue;
      if (activation.startsDisabled!==false) disabled.add(object.id);
    }
    return {peers:new Map(),drops:new Map(),dirty:false,vector,propertyChanges:new Map(),objectHealth:new Map(),playerSettings:{...defaultPlayerSettings,...world.playerSettings},objectives:world.objectives ?? [],objectivesAtStart:world.hud?.objectivesAtStart!==false,objects,assets,zones,disabled,disabledEffects:initialDisabledEffects(world.objects),accessoryLightOverrides:new Map(),rules,sources,characterIds:new Set([...objects.values()].filter(o=>assets.get(o.assetId)?.prefab==='character').map(o=>o.id)),animations:new Map(),punchUntil:new Map(),variables:new Map(),sceneRules:world.sceneRules ?? [],playerRules:world.playerRules ?? [],sceneState:new Map(),doors:new Set(),collected:new Set(),consumed:new Set(),revision:0};
  }
  const playerPosition = new T.Vector3();
  const playerBounds = new T.Box3(), movingBounds = new T.Box3(), shift = new T.Vector3();
  const transformFields = new Set(['x','y','z','rotation','rotationX','rotationZ','scale','scaleY','scaleZ']);
  function roomPropertyObject(room,id){
    const object=room.objects.get(id),pose=room.pursuit.pose(id);
    return pose ? {...object,...pose} : object;
  }
  function retainPursuitPose(room,object){
    if(object.behavior==='monster-spawn')return;
    const pose=room.pursuit.pose(object.id);
    if(!pose)return;
    // Publish the final transform before the actor disappears from snapshots.
    for(const [property,value] of Object.entries(pose)){
      if(object[property]!==value)changeRoomProperty(room,{action:'changeProperty',target:object.id,property,value});
    }
  }
  function changeRoomProperty(room,action) {
    const {target,property,value} = action;
    const field=objectProperty(property),object=room.objects.get(target);
    if(!object&&field?.vector){
      const item=room.vector?.elements.find(entry=>entry.id===target&&entry.layer!=='world');
      if(!item||!validPropertyValue(field,value))return false;
      if(property==='2d.enabled'){
        if(value)room.disabled.delete(target);
        else room.disabled.add(target);
      }else if(!applyObjectProperty(item,property,value,true))return false;
      room.propertyChanges.set(target+':'+property,action);
      room.revision++;
      room.dirty=true;
      return true;
    }
    if (!object || !validPropertyValue(field,value) || Boolean(object.vectorId)!==field.vector) return false;
    const key=target+':'+property;
    if (property==='enabled' || property==='2d.enabled') {
      if (room.disabled.has(target)===value) roomActions(room).setEnabled(object,value);
      return true;
    }
    if (room.propertyChanges.get(key)?.value===value && (!transformFields.has(property) ||
        roomPropertyObject(room,target)[property]===value)) return true;
    if(property==='component.pursue' && !value)retainPursuitPose(room,object);
    const source=room.sources.get(target);
    if (field.vector) {
      const index=room.vector.elements.findIndex(item=>item.id===target && item.layer==='world');
      if (index<0) return false;
      const item=room.vector.elements[index];
      if (!applyObjectProperty(item,property,value,true)) return false;
      const drawing=vectorEventSources({elements:[item]})[0];
      Object.assign(object,drawing.object);
      source.bounds=[drawing.bounds];
      room.zones.find(zone=>zone.userData===source)?.position.copy(drawing.position);
      if (property==='2d.startsDisabled') roomActions(room).setEnabled(object,!value);
    } else {
      if (!applyObjectProperty(object,property,value)) return false;
      if (transformFields.has(property) || property==='behavior') {
        const asset=room.assets.get(object.assetId);
        if (object.behavior!=='trigger') source.bounds=colliderBounds(object,asset);
        if (object.behavior==='door') source.openBounds=colliderBounds(object,asset,true);
        const zone=room.zones.find(zone=>zone.userData===source);
        if (zone) {
          zone.position.set(object.x,object.y,object.z);
          zone.rotation.set(...[object.rotationX ?? 0,object.rotation,object.rotationZ ?? 0].map(T.MathUtils.degToRad));
          zone.scale.set(object.scale,object.scaleY ?? object.scale,object.scaleZ ?? object.scale);
        }
      }
      if (property==='activation.startsDisabled') roomActions(room).setEnabled(object,!value);
      if (property==='components.light.startsOff' || property==='components.particles.startsOff') {
        setEffectEnabled(room.disabledEffects[field.path[1]],target,!value);
      }
      if (property==='component.health') room.objectHealth.delete(target);
      if (property==='components.health.health' && room.objectHealth.has(target)) {
        room.objectHealth.set(target,Math.min(room.objectHealth.get(target),value));
      }
    }
    if (field.vector || property==='behavior' || transformFields.has(property) || property.startsWith('components.pursue.') ||
        property.startsWith('components.path.') || ['component.water','component.pursue'].includes(property)) room.pursuit.refresh(object,property);
    if (transformFields.has(property) || property.startsWith('components.path.')) room.paths.refresh(object,transformFields.has(property));
    if (transformFields.has(property) || property.startsWith('components.seats.') || property.startsWith('components.vehicle.') || property.startsWith('components.raceGate.')) {
      room.vehicles.refresh(object,property,transformFields.has(property));
    }
    room.propertyChanges.set(key,action);
    room.rules.set(target,zoneRules(object,triggerDefaults));
    room.revision++;
    room.dirty=true;
    return true;
  }
  function roomPropertyNumber(room,action){
    const item=room.vector?.elements.find(entry=>entry.id===action.target);
    return propertyNumber(item??roomPropertyObject(room,action.target),room.disabled,action,Boolean(item));
  }
  function roomActions(room) {
    const channelTargets = (channel,enabled)=>[...room.objects.values()].filter(object=>
      activationSpec(object)?.channel===channel && room.disabled.has(object.id)===enabled && !room.collected.has(object.id) && !room.consumed.has(object.id));
    const setEnabled = (object,enabled)=>{
      if (enabled) room.disabled.delete(object.id);
      else {
        retainPursuitPose(room,object);
        room.disabled.add(object.id);
      }
      room.revision++;
      room.dirty = true;
    };
    return {channelTargets,setEnabled};
  }
  function setupRoomFlow(room){
    const entries=[...room.sceneRules,...room.playerRules].map(rule=>({rule}));
    for(const [owner,rules] of room.rules)for(const rule of rules)entries.push({owner,rule});
    const broadcast=action=>{
      let applied=false;
      for(const peer of room.peers.values())if(peer.effect(action))applied=true;
      return applied;
    };
    room.hitUntil=new Map();
    room.statusFor=(id,peer)=>{
      const now=performance.now();
      if(id==='player'){
        if(!peer?.state)return;
        const p=peer.state.pose;
        return characterState({player:true,dead:peer.health<=0,hit:peer.hitUntil>now,attack:peer.attackUntil>now,
          reload:Boolean(peer.progress.reloadUntil),seated:p.seatPose,driver:p.seatPose==='driver',swim:p.swim,
          air:p.airborne,falling:p.rise<0,crouch:p.crouch>.1,move:peer.movement,
          chased:room.pursuit.snapshot().some(a=>a.targetId===peer.id)});
      }
      const obj=room.objects.get(id);
      if(!obj||!(obj.components?.pursue||room.characterIds.has(id)||obj.behavior==='monster-spawn'))return;
      const actor=room.pursuit.snapshot().find(a=>a.id===id),anim=room.animations.get(id);
      return characterState({dead:room.objectHealth.get(id)===0,disabled:room.disabled.has(id)||room.consumed.has(id),
        hit:room.hitUntil.get(id)>now,animation:anim&&now-anim.time<500?anim.animation:null,
        move:actor?.moving?(actor.running?'running':'walking'):undefined,chasing:actor?.alerted,patrol:obj.components?.path});
    };
    room.checkStatus=(ref,peer)=>{
      if(!ref)return false;
      const state=room.statusFor(ref.target,peer);
      return Boolean(state&&state.statuses.includes(ref.status)!==Boolean(ref.not));
    };
    room.watchEntries=entries.filter(({rule})=>rule.statusWatch);
    broadcast.hasStatus=ref=>room.checkStatus(ref,room.peers.values().next().value);
    room.flow=createEventFlow(entries,({owner,rule},context)=>{
      const peer=context?.peer;
      if(peer && (peer.epoch!==context.epoch||!room.peers.has(context.socket)))return false;
      rule=resolveNumbers(rule,peer?.effect??broadcast,true);
      if(peer && 100*peer.health/peer.maxHealth>(rule.maxHealth??100))return false;
      const object=room.objects.get(owner);
      const setDoor=object?.behavior==='door'?open=>changeSharedDoor(room,object,open,room.sources.get(owner)):undefined;
      return tryActions(rule,{...roomActions(room),setDoor,variables:room.variables,items:peer?.progress.items,effect:peer?.effect??broadcast});
    },(name,context)=>{
      room.scripts?.event(name);
      if(room.scripts)(context?.peer.effect??broadcast)({action:'eventComplete',name});
    });
    room.flow.tick(performance.now()/1000);
    broadcast.booleans=new Map();
    broadcast.number=(id,cache)=>room.flow.number(id,(key,action)=>{
      if(key==='status')return broadcast.hasStatus(action);
      if(key==='booleanVariable')return broadcast.booleans.get(action);
      if(key==='variable')return room.variables.get(action)??0;
      if(key==='property')return roomPropertyNumber(room,action);
      const peer=room.peers.values().next().value;
      return key==='health'?peer?.health:key==='maxHealth'?peer?.maxHealth:peer?.progress.points;
    },cache);
    broadcast.defer=room.flow.defer;
    broadcast.complete=(rule,pass)=>room.flow.complete(rule,undefined,pass);
    room.broadcast=broadcast;
  }
  function updateRoomEvents(room,clock) {
    room.flow.tick(clock);
    if(room.watchEntries.length)for(const [socket,peer] of room.peers){
      if(!peer.state)continue;
      peer.statusWatch??=watchStatuses(room.watchEntries,peer.effect.hasStatus);
      peer.statusWatch(clock,id=>room.flow.run(id,{peer,socket,epoch:peer.epoch}),peer.effect);
    }
    const {channelTargets,setEnabled} = roomActions(room);
    if (room.startedAt===undefined && [...room.peers.values()].some(peer=>peer.state)) room.startedAt = clock;
    if (room.startedAt!==undefined && room.sceneRules.length) {
      runSceneEvents({rules:room.sceneRules,clock:clock-room.startedAt,states:room.sceneState,
        variables:room.variables,channelTargets,setEnabled,effect:room.broadcast});
    }
    if (!room.zones.length) return;
    const actors = new Map(room.pursuit.snapshot().map(actor=>[actor.id,actor]));
    for (const peer of room.peers.values()) {
      if (!peer.state || !peer.canAct()) {
        peer.zoneStates.clear();
        continue;
      }
      const [x,y,z] = peer.state.position;
      const h = peer.state.pose.halfHeight;
      playerBounds.min.set(x-.285,y-h-.015,z-.285);
      playerBounds.max.set(x+.285,y+h+.015,z+.285);
      runZoneEvents({
        zones:room.zones,position:playerPosition.fromArray(peer.state.position),health:100*peer.health/peer.maxHealth,
        canSee:(mesh,config)=>room.pursuit.canSee(mesh.userData.object,playerPosition,config),
        distanceTo:mesh=>{
          const object = mesh.userData.object;
          if (!mesh.userData.bounds || room.disabled.has(object.id) || room.consumed.has(object.id) || room.collected.has(object.id)) return Infinity;
          const actor = actors.get(object.id);
          const bounds = (room.doors.has(object.id) && mesh.userData.openBounds) || mesh.userData.bounds;
          if (actor) shift.set(actor.position[0]-object.x,actor.position[1]-object.y,actor.position[2]-object.z);
          return Math.min(...bounds.map(box=>(actor ? movingBounds.copy(box).translate(shift) : box).distanceToPoint(playerPosition)));
        },
        isTouching:mesh=>{
          const object = mesh.userData.object;
          if (room.disabled.has(object.id) || room.consumed.has(object.id) ||
              (room.collected.has(object.id) && !object.components?.healOnTouch) || peer.pickups.has(object.id)) return false;
          const moving = actors.get(object.id);
          const bounds = (room.doors.has(object.id) && mesh.userData.openBounds) || mesh.userData.bounds;
          if (!moving) return bounds.some(box=>box.intersectsBox(playerBounds));
          shift.set(moving.position[0]-object.x,moving.position[1]-object.y,moving.position[2]-object.z);
          return bounds.some(box=>movingBounds.copy(box).translate(shift).intersectsBox(playerBounds));
        },
        states:peer.zoneStates,variables:room.variables,clock,rulesFor:object=>room.rules.get(object.id),
        channelTargets,setEnabled,effect:peer.effect,items:peer.progress.items
      });
    }
  }
  function getSceneRoom(projectKey,project,sceneId) {
    const key=projectKey+':'+sceneId;
    const world=sceneId==='initial' ? project : {...project.scenes.find(scene=>scene.id===sceneId),assetDefinitions:project.assetDefinitions};
    let room = rooms.get(key);
    if (!room) {
      ensureEventIds(world);
      room = buildRoom(world);
      if(isAmber(world.objects))room.amber=new Islands();
      if(isTennis(world.objects)){room.sport=new Tennis();room.sportType='tennis'}
      else if(isBasketball(world.objects)){room.sport=new Basketball();room.sportType='basketball'}
      else if(isFootball(world.objects)){room.sport=new Football();room.sportType='football'}
      if(isPool(world))room.pool=new PoolRoom(world);
      if(project.eliminationSpawns)room.elimination=eliminationRound(room,project.eliminationSpawns);
      setupRoomFlow(room);
      room.scripts=roomScripts(room,world,changeRoomProperty);
      room.projectKey=projectKey;
      room.sceneId=sceneId;
      room.sceneScoped=Boolean(project.scenes?.length);
      room.pursuit = setupRoomPursuit(room,world);
      const actions = roomActions(room);
      room.pathArrival=(object,pathPoint)=>runPlayerEvent({
        event:'pathArrival',pathPoint,rules:room.rules.get(object.id) ?? [],health:100,variables:room.variables,...actions,
        effect:room.broadcast
      });
      room.paths=setupRoomPaths(room,room.pathArrival);
      room.vehicles=setupRoomVehicles(room,world.terrain,(event,object,peer)=>runPlayerEvent({
        event,rules:room.rules.get(object.id) ?? [],health:100*peer.health/peer.maxHealth,
        variables:room.variables,...actions,effect:peer.effect,items:peer.progress.items
      }));
      room.playerEvent = (event,peer,inventoryItem,inputKey)=>runPlayerEvent({
        event,inventoryItem,inputKey,rules:world.playerRules ?? [],health:100*peer.health/peer.maxHealth,variables:room.variables,...actions,effect:peer.effect,items:peer.progress.items
      });
      room.applyDamage = (peer,amount,hit=false)=>{
        if (!peer.health || peer.dispatchingDamage) return false;
        if(amount>0)peer.hitUntil=performance.now()+350;
        peer.health = Math.max(0,peer.health-amount);
        room.dirty = true;
        peer.dispatchingDamage = true;
        try {
          if (hit) room.playerEvent('receiveHit',peer);
          room.playerEvent('damage',peer);
        } finally { peer.dispatchingDamage = false; }
        if (!peer.health) room.playerEvent('death',peer);
        return true;
      };
      room.collect = (peer,item,force=false)=>{
        if (item?.behavior!=='collect' || item.components?.pursue || item.features?.pursue ||
            room.disabled.has(item.id) || room.consumed.has(item.id) || room.collected.has(item.id) || peer.pickups.has(item.id)) return false;
        const pickup = item.components?.inventoryPickup;
        if (pickup && ((!force && !pickup.onTouch) || !updatePlayerProgress(peer.progress,{...pickup,action:'giveItem'}))) return false;
        if(pickup?.perPlayer)peer.pickups.add(item.id);
        else{
          room.collected.add(item.id);
          if (force || pickup) room.consumed.add(item.id);
        }
        room.revision++;
        room.dirty = true;
        const inventoryItem = pickup?.item ?? room.assets.get(item.assetId)?.name;
        runPlayerEvent({event:'inventoryCollect',inventoryItem,rules:room.rules.get(item.id) ?? [],
          health:100*peer.health/peer.maxHealth,variables:room.variables,...actions,effect:peer.effect,items:peer.progress.items});
        room.playerEvent('inventoryCollect',peer,inventoryItem);
        return true;
      };
      room.applyEffects = setupRoomEffects(room,world);
      rooms.set(key,room);
    }
    return room;
  }

  function join(socket,projectKey,project) {
    const siblings=()=>[...rooms.values()].filter(room=>room.projectKey===projectKey);
    if (siblings().reduce((total,room)=>total+room.peers.size,0)>=((isPool(project)||isTennis(project.objects)||isFootball(project.objects)||isBasketball(project.objects))?2:project.eliminationSpawns?.length??maxPlayers)) {
      socket.close(1008,'Sala cheia');
      return;
    }
    // Skip solo title screens when the main scene is playable.
    const intro=project.scenes?.find(scene=>scene.id===project.startScene);
    const entry= intro?.playerSettings?.enabled===false && project.playerSettings?.enabled!==false
      ? 'initial' : project.startScene ?? 'initial';
    let room=getSceneRoom(projectKey,project,entry);
    const pickupsByScene=new Map();
    const scenePickups=id=>{
      if(!pickupsByScene.has(id))pickupsByScene.set(id,new Set());
      return pickupsByScene.get(id);
    };
    const peer = {
      id:randomUUID(),alive:true,epoch:0,pickups:scenePickups(room.sceneId),lastUpdate:-Infinity,lastAction:-Infinity,zoneStates:new Map(),movementState:{event:undefined,next:new Map()},
      progress:createPlayerProgress(room.playerSettings.weapon,room.objectivesAtStart),health:room.playerSettings.health,maxHealth:room.playerSettings.health,won:false,respawns:0,awaitingPosition:false,damageCooldowns:new Map(),healingContacts:new Set(),
      sendDialogue(presentation){
        if(socket.readyState===WebSocket.OPEN && socket.bufferedAmount<65536)socket.send(JSON.stringify({type:'dialogue',presentation}));
      },
      effect(action) {
        if(action.action==='readProperty'){
          const item=room.vector?.elements.find(entry=>entry.id===action.target);
          return readPropertyVariable(item??roomPropertyObject(room,action.target),room.disabled,room.variables,action,Boolean(item));
        }
        if (action.action==='changeProperty') return changeRoomProperty(room,action);
        if(action.action==='alertPursuer')return peer.canAct() && room.pursuit.alert(action.target,peer.id);
        if(action.action==='changeScene'){
          if(peer.pendingScene || !peer.state || (room.playerSettings.enabled!==false && !peer.canAct()) || action.scene===room.sceneId ||
              (action.scene!=='initial' && !project.scenes?.some(scene=>scene.id===action.scene)))return false;
          peer.pendingScene=action;
          return true;
        }
        const effect=effectSwitches[action.action];
        if(effect && effect.component!=='flashlight'){
          const object=room.objects.get(action.target);
          const attachment=effect.component==='light' && accessoryLights(room.assets.get(object?.assetId)?.appearance).length>0;
          if(!object?.components?.[effect.component] && !attachment)return false;
          const accessoryChanged=attachment && room.accessoryLightOverrides.get(object.id)!==effect.enabled;
          if(accessoryChanged)room.accessoryLightOverrides.set(object.id,effect.enabled);
          const objectChanged=object.components?.[effect.component] &&
            setEffectEnabled(room.disabledEffects[effect.component],object.id,effect.enabled);
          if(accessoryChanged || objectChanged){
            room.revision++;
            room.dirty=true;
          }
          return true;
        }
        if(effect && !room.playerSettings.flashlight && !accessoryLights(peer.state?.appearance).some(light=>light.type==='spot'))return false;
        if (action.action==='punchPlayer') return startRoomPunch(room,peer,action);
        if(action.action==='cameraOn'||action.action==='cameraOff'){
          if(!room.objects.get(action.target)?.components?.camera)return false;
          const packet=JSON.stringify({type:'eventEffect',action});
          for(const connection of room.peers.keys()){
            if(connection.readyState===WebSocket.OPEN&&connection.bufferedAmount<65536)connection.send(packet);
          }
          return true;
        }
        if(action.action==='playTween'||action.action==='stopTween'){
          const slot=action.slot==='tween2'?'tween2':'tween';
          if(!room.objects.get(action.target)?.components?.[slot]&&!room.vector?.elements.some(item=>item.id===action.target&&item[slot]))return false;
          const packet=JSON.stringify({type:'eventEffect',action});
          for(const connection of room.peers.keys()){
            if(connection.readyState===WebSocket.OPEN&&connection.bufferedAmount<65536)connection.send(packet);
          }
          return true;
        }
        if (action.action==='animateCharacter' || action.action==='animateModel') {
          const id = action.target;
          if (room.disabled.has(id) || room.consumed.has(id) || room.collected.has(id)) return false;
          const object=room.objects.get(id);
          const clips=object?.vectorId ? vectorClipsForObject(room.vector,object.vectorId) : room.assets.get(object?.assetId)?.animations ?? [];
          const animation=action.animation ?? action.clip;
          if(action.action==='animateCharacter' ? !room.characterIds.has(id)
            : !clips.some(clip=>modelClipKey(clip)===animation && clip.tracks.length)) return false;
          const now = performance.now();
          const previous = room.animations.get(id);
          if (previous?.animation===animation && now-previous.time<80) return true;
          room.animations.set(id,{animation,time:now});
          const packet = JSON.stringify({type:'eventEffect',action});
          for (const connection of room.peers.keys()) {
            if (connection.readyState===WebSocket.OPEN && connection.bufferedAmount<65536) connection.send(packet);
          }
          return true;
        }
        if (action.action==='collectObject') return room.collect(peer,room.objects.get(action.target),true);
        if (['startObjectives','completeObjective','completeMission'].includes(action.action) && !peer.canAct()) return false;
        const updated = updatePlayerProgress(peer.progress,action,room.objectives);
        if (updated!==undefined) {
          if (updated) {
            const completed = ['completeObjective','completeMission'].includes(action.action) && peer.progress.stage===room.objectives.length;
            if (completed) peer.won = true;
            room.dirty = true;
            if (completed) room.playerEvent('missionCompleted',peer);
          }
          return updated;
        }
        if (action.action==='healPlayer') {
          if (!peer.canAct() || peer.health===peer.maxHealth) return false;
          peer.health = Math.min(peer.maxHealth,peer.health+action.amount);
          room.dirty = true;
          return true;
        }
        if (action.action==='damagePlayer') return peer.canAct() && room.applyDamage(peer,action.amount);
        if (socket.readyState!==WebSocket.OPEN || socket.bufferedAmount>=65536) return false;
        if (action.action==='teleportPlayer') {
          if (!peer.state || !peer.canAct()) return false;
          peer.state.position = [action.x,action.y+peer.state.pose.halfHeight,action.z];
          peer.teleportUntil = performance.now()+250;
          room.dirty = true;
        }
        socket.send(JSON.stringify({type:'eventEffect',action}));
        return true;
      },
      canAct() { return (!room.elimination || room.elimination.canPlay(peer)) && room.playerSettings.enabled!==false && this.health>0 && !this.won && !this.awaitingPosition; },
      restartMatch(){
        pickupsByScene.clear();
        peer.pendingScene=undefined;
        peer.respawns++;
        peer.commitScene({scene:entry});
      },
      commitScene(action){
        const next=getSceneRoom(projectKey,project,action.scene);
        const {progress,health}=peer;
        room.vehicles.release(peer,true);
        room.vehicles.retire(peer);
        room.peers.delete(socket);
        room.dirty=true;
        room=next;
        const data=room.sceneId==='initial' ? project : project.scenes.find(scene=>scene.id===room.sceneId);
        const spawns=[...room.objects.values()].filter(object=>object.behavior==='spawn' && !room.disabled.has(object.id));
        const spawn=spawns.find(object=>object.id===action.arrival) ?? spawns[0];
        const x=spawn?.x ?? 0,z=spawn?.z ?? 0;
        const y=spawn?.y ?? 0;
        const position=[x,(spawn?.vectorId && !data.terrain ? y : Math.max(y,terrainHeight(data.terrain,x,z)))+.62,z];
        const maxHealth=room.playerSettings.health;
        const nextProgress=createPlayerProgress(room.playerSettings.weapon,room.objectivesAtStart);
        if(action.keepInventory){
          nextProgress.items=new Map(progress.items);
          if(nextProgress.items.has(progress.equippedItem))nextProgress.equippedItem=progress.equippedItem;
        }
        if(action.keepScore){
          nextProgress.points=progress.points;
          nextProgress.scoring=progress.scoring;
        }
        Object.assign(peer,{pickups:scenePickups(room.sceneId),progress:nextProgress,maxHealth,
          health:action.keepHealth ? Math.min(health || maxHealth,maxHealth) : maxHealth,
          won:false,checkpoint:null,dialogue:null,rising:false,jumpCount:0,awaitingPosition:true,
          lastMovementPosition:undefined,lastUpdate:-Infinity,lastAction:-Infinity,lastEventKey:-Infinity,
          teleportUntil:0,vehicleInput:undefined,nextPunch:0,shot:undefined,punch:undefined,exit:undefined
        });
        peer.zoneStates.clear();
        peer.damageCooldowns.clear();
        peer.healingContacts.clear();
        runMovementEvents(undefined,peer.movementState,0);
        peer.epoch++;
        if(peer.state)peer.state={...peer.state,position,yaw:Math.PI,pose:{...peer.state.pose,halfHeight:.62,
          crouch:0,airborne:false,rise:0,death:0,swim:false,seatPose:undefined,movement:undefined,jumpCount:0,headPitch:0}};
        room.vehicles.register(peer);
        if(room.sport)peer.sportSeat=[...room.peers.values()].some(p=>p.sportSeat===0)?1:0;
        if(room.pool)peer.poolSeat=[...room.peers.values()].some(p=>p.poolSeat===0)?1:0;
        room.peers.set(socket,peer);
        room.dirty=true;
        if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:'sceneChange',scene:room.sceneId,position,epoch:peer.epoch}));
      }
    };
    room.vehicles.register(peer);
    peer.effect.hasStatus=ref=>room.checkStatus(ref,peer);
    peer.effect.booleans=room.broadcast.booleans;
    peer.effect.number=(id,cache)=>room.flow.number(id,(key,action)=>key==='status'?peer.effect.hasStatus(action):key==='booleanVariable'?room.broadcast.booleans.get(action):key==='variable'?(room.variables.get(action)??0):key==='property'?roomPropertyNumber(room,action):key==='health'?peer.health:key==='maxHealth'?peer.maxHealth:peer.progress.points,cache);
    peer.effect.defer=(delay,callback)=>{
      const epoch=peer.epoch;
      return room.flow.defer(delay,()=>{
        if(peer.epoch===epoch&&room.peers.get(socket)===peer)callback();
      });
    };
    peer.effect.complete=(rule,pass)=>room.flow.complete(rule,{peer,socket,epoch:peer.epoch},pass);
    room.elimination?.seat(peer);
    if(room.sport)peer.sportSeat=[...room.peers.values()].some(p=>p.sportSeat===0)?1:0;
    if(room.pool)peer.poolSeat=[...room.peers.values()].some(p=>p.poolSeat===0)?1:0;
    room.peers.set(socket,peer);
    socket.send(JSON.stringify({type:'welcome',id:peer.id,scene:room.sceneId,epoch:peer.epoch}));
    room.dirty = true;
    socket.on('pong',()=>{ peer.alive = true; });
    socket.on('error',()=>socket.terminate());
    socket.on('message',(raw,binary)=>{
      const now = performance.now();
      if (binary) return;
      let data;
      try { data = JSON.parse(raw.toString()); } catch { return; }
      if ((data?.epoch ?? 0)!==peer.epoch || peer.pendingScene) return;
      if(data?.type==='amber'){
        if(!room.amber||!peer.state||now-(peer.lastAmber??-Infinity)<150)return;
        peer.lastAmber=now;
        const players=[...room.peers.values()].filter(p=>p.state).map(p=>p.state.position);
        if(!room.amber.apply(data,peer.state.position,players,peer.state.pose.halfHeight)){
          peer.amberError=data.operation==='place'?'Verifique o espaço, a distância e os outros jogadores':'Mire novamente no bloco';
        }
        room.dirty=true;
        return;
      }
      if(room.sport&&data?.type===room.sportType){
        if(room.peers.size===2){
          room.sport.input(peer.sportSeat,data);
          peer.sportAt=now;
        }
        return;
      }
      if(data?.type==='pool'){
        if(room.pool && room.peers.size===2 && room.pool.action(peer,data,performance.now()/1000))room.dirty=true;
        return;
      }
      if(data?.type==='scriptRpc'){room.scripts?.receive(peer,data,now);return}
      if (data?.type)  {
        if (data.type==='eventKey') {
          if (now-(peer.lastEventKey ?? -Infinity)<45) return;
          peer.lastEventKey = now;
          const action = interaction.safeParse(data);
          if (action.success) applyInteraction(room,peer,action.data);
          return;
        }
        if (data.type!=='respawn' && now-peer.lastAction<45) return;
        peer.lastAction = now;
        const action = interaction.safeParse(data);
        if (action.success) applyInteraction(room,peer,action.data);
        return;
      }
      if (now-peer.lastUpdate<25) return;
      peer.lastUpdate = now;
      const parsed = playerState.safeParse(data);
      if (!parsed.success) return;
      const {vehicleInput,...state}=parsed.data;
      if(room.elimination && !room.elimination.accept(peer,state))return;
      if(peer.car){
        peer.jumpCount=0;
        runMovementEvents(undefined,peer.movementState,0);
        if(peer.car.owner===peer.id)peer.vehicleInput=vehicleInput && {...vehicleInput,at:now/1000};
        peer.state.appearance=state.appearance;
        return;
      }
      if (now<(peer.teleportUntil ?? 0) && parsed.data.position.some((value,i)=>Math.abs(value-peer.state.position[i])>1)) return;
      peer.teleportUntil = 0;
      peer.state = state;
      peer.awaitingPosition = false;
      const previous=peer.lastMovementPosition;
      peer.lastMovementPosition=state.position;
      const rising = peer.state.pose.airborne && peer.state.pose.rise>0;
      const count=state.pose.jumpCount;
      const nextJump=count===undefined ? rising && !peer.rising :
        rising && count>(peer.jumpCount ?? 0) && count<=room.playerSettings.maxJumps;
      peer.jumpCount=count ?? 0;
      if(nextJump && peer.canAct())room.playerEvent('jump',peer);
      peer.rising = rising;
      const {pose,position}=state;
      const moving=previous && Math.hypot(position[0]-previous[0],position[2]-previous[2])>1e-5;
      const movement=peer.canAct() && !pose.swim && !pose.seatPose && !pose.death &&
        (pose.movement==='jumping' ? pose.airborne : !pose.airborne && moving) ? pose.movement : undefined;
      peer.movement=movement;
      runMovementEvents(movement,peer.movementState,now/1000,{
        rules:room.playerRules,health:100*peer.health/peer.maxHealth,variables:room.variables,...roomActions(room),
        effect:peer.effect,items:peer.progress.items
      });
      room.dirty = true;
    });
    socket.on('close',()=>{
      room.vehicles.release(peer,true);
      room.vehicles.retire(peer);
      room.peers.delete(socket);
      const remaining=siblings();
      if(!remaining.some(scene=>scene.peers.size)){
        for(const [key,scene] of rooms)if(scene.projectKey===projectKey){scene.scripts?.stop();rooms.delete(key)}
        restarts.delete(projectKey);
      }else room.dirty=true;
    });
  }
  async function upgrade(request,socket,head) {
    const url = new URL(request.url,'http://localhost');
    if (url.pathname!=='/api/rooms') return socket.destroy();
    socket.on('error',()=>socket.destroy());
    const origin = request.headers.origin;
    if (publicOrigin ? origin!==publicOrigin || request.headers.host!==new URL(publicOrigin).host
      : origin && new URL(origin).host!==request.headers.host) return socket.destroy();
    const ids = roomQuery.safeParse(Object.fromEntries(url.searchParams));
    if (!ids.success) return socket.destroy();
    const {world,room} = ids.data;
    const data = await loadWorld(world);
    if (!data || socket.destroyed) return socket.destroy();
    sockets.handleUpgrade(request,socket,head,client=>join(client,world+':'+room,data));
  }
  server.on('upgrade',(request,socket,head)=>upgrade(request,socket,head).catch(()=>socket.destroy()));
  const snapshots = setInterval(()=>{
    const clock = performance.now()/1000;
    const transitions=[];
    for (const room of rooms.values()) {
      if(!room.peers.size)continue;
      for (const peer of room.peers.values()) if (refreshWeapon(peer.progress,clock*1000)) room.dirty = true;
      room.elimination?.tick(clock);
      if(room.sport){
        if(room.peers.size===2){
          for(const peer of room.peers.values())if(clock*1000-(peer.sportAt??0)>.6*1000)
            room.sport.input(peer.sportSeat,{x:0,z:0});
          const from=Math.max(room.sportClock??clock,clock-.25);
          let t=from;
          while(t+1/120<=clock){room.sport.step(1/120);t+=1/120}
          room.sportClock=t;
          room.dirty=true;
        }else{
          room.sportClock=clock;
          room.sport.inputs.forEach((_,i)=>room.sport.input(i,{x:0,z:0}));
        }
      }
      if(room.pool?.tick(clock))room.dirty=true;
      room.paths.update(clock);
      room.vehicles.update(clock);
      updateRoomEvents(room,clock);
      room.scripts?.tick(clock);
      if(room.playerSettings.enabled!==false)room.pursuit.update(clock);
      room.applyEffects(clock);
      if(room.playerSettings.restartOnDeath && [...room.peers.values()].some(peer=>!peer.health) && !restarts.has(room.projectKey)){
        restarts.set(room.projectKey,clock+deathDuration);
      }
      for(const peer of room.peers.values())if(peer.pendingScene)transitions.push(peer);
    }
    for(const [projectKey,at] of restarts){
      if(clock<at)continue;
      restarts.delete(projectKey);
      const peers=[];
      for(const [key,room] of rooms){
        if(room.projectKey!==projectKey)continue;
        peers.push(...room.peers.values());
        room.scripts?.stop();
        rooms.delete(key);
      }
      for(const peer of peers)peer.restartMatch();
    }
    for(const peer of transitions){
      const action=peer.pendingScene;
      if(!action)continue;
      peer.pendingScene=undefined;
      peer.commitScene(action);
    }
    for(const room of rooms.values()){
      if (!room.dirty || !room.peers.size) continue;
      room.dirty = false;
      broadcast(room);
    }
  },65);
  const heartbeat = setInterval(()=>{
    for (const room of rooms.values()) {
      for (const [socket,peer] of room.peers) {
        if (!peer.alive) socket.terminate();
        else {
          peer.alive = false;
          socket.ping();
        }
      }
    }
  },20000);
  snapshots.unref();
  heartbeat.unref();
  return {
    closeWorlds(ids) {
      const worlds = new Set(ids);
      for (const [key,room] of rooms) {
        if (!worlds.has(key.split(':',1)[0])) continue;
        for (const [socket] of room.peers) socket.close(4004,'Jogo indisponível');
      }
    },
    stop() {
      for(const room of rooms.values())room.scripts?.stop();
      clearInterval(snapshots);
      clearInterval(heartbeat);
      for (const socket of sockets.clients) socket.terminate();
      sockets.close();
    }
  };
}