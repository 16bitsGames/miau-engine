import {watchStatuses} from './character-status.js';
import {resolveNumbers} from './graph-numbers.js';
import {createEventFlow} from './event-flow.js';
import { tryActions, runZoneEvents, runSceneEvents, runPlayerEvent, runMovementEvents } from './zone-events.js';
import {defaultVision} from './vision.js';
import {createPatrol,advancePatrol,returnToPatrol,patrolMemory} from './patrol.js';
import { advancePursuit } from './pursuit.js';

export const isEncounterMarker = object=>object.behavior==='trigger' || object.behavior==='monster-spawn';

export function createEncounters({
  eventObjects,doorFor,complete,playerNumber,player,triggerZones,rulesFor,sceneRules,playerRules,playerHealth,isTouching,distanceTo,canSee,channelTargets,setEnabled,effect,diagnose,items,enabledChasers,chaseSpeed,chaseVision,
  activateChaser,solidBounds,openDoors,playerFeet,hasStatus
}) {
  const zoneState = new Map(), sceneState = new Map(), variables = new Map();
  const actors = new Map(),pendingAlerts=new Set();
  const movementState={event:undefined,next:new Map()};
  let clock = 0,flow,watch;
  if(effect)effect.hasStatus=hasStatus;
  function eventFlow(){
    if(!flow){
      const entries=[...sceneRules(),...playerRules()].map(rule=>({rule}));
      for(const owner of eventObjects?.()??[])for(const rule of rulesFor(owner))entries.push({owner,rule});
      flow=createEventFlow(entries,({rule,owner})=>{
        rule=resolveNumbers(rule,effect,true);
        if(playerHealth()>(rule.maxHealth??100))return false;
        const source=owner??(playerRules().includes(rule)?'Jogador':null);
        const index=(owner?rulesFor(owner):source?playerRules():sceneRules()).findIndex(r=>r.eventId===rule.eventId);
        return tryActions(rule,{variables,channelTargets,setEnabled,setDoor:doorFor?.(owner),effect,items:items(),
          report:result=>diagnose?.(source,index,result)});
      },name=>complete?.(name));
      flow.tick(clock);
    }
    return flow;
  }
  if(effect)effect.booleans=new Map();
  if(effect)effect.number=(id,cache)=>eventFlow().number(id,(key,arg)=>key==='booleanVariable'?effect.booleans.get(arg):key==='variable'?variables.get(arg)??0:playerNumber?.(key,arg),cache);
  if(effect)effect.defer=(delay,callback)=>eventFlow().defer(delay,callback);
  if(effect)effect.complete=(rule,pass)=>eventFlow().complete(rule,undefined,pass);

  function reset() {
    for (const actor of actors.values()) actor.release();
    actors.clear();
    pendingAlerts.clear();
    zoneState.clear();
    sceneState.clear();
    variables.clear();
    effect?.booleans?.clear();
    clock = 0;flow=undefined;watch=undefined;
    movementState.event=undefined;
    movementState.next.clear();
  }

  function advancePending(elapsed) {
    clock += elapsed;
    flow?.tick(clock);
  }

  function updateStatuses() {
    if(hasStatus){
      if(!watch){
        const rules=[...sceneRules(),...playerRules()];
        for(const obj of eventObjects?.()??[])rules.push(...rulesFor(obj));
        watch=watchStatuses(rules.map(rule=>({rule})),hasStatus);
      }
      watch(clock,id=>eventFlow().run(id),effect);
    }
  }

  function update(dt,elapsed=dt,movement) {
    advancePending(elapsed);
    runSceneEvents({rules:sceneRules(),states:sceneState,variables,clock,channelTargets,setEnabled,effect,diagnose});
    runZoneEvents({zones:triggerZones(),position:player.position,health:playerHealth(),
      states:zoneState,variables,clock,rulesFor,isTouching,distanceTo,canSee,channelTargets,setEnabled,effect,diagnose,items:items()});
    runMovementEvents(movement,movementState,clock,{
      rules:playerRules(),health:playerHealth(),variables,channelTargets,setEnabled,effect,items:items(),
      report:(index,result)=>diagnose('Jogador',index,result)
    });
    const chasers = enabledChasers();
    const liveIds = new Set(chasers.map(object=>object.id));
    for (const [id,actor] of actors) {
      if (liveIds.has(id)) continue;
      actor.release();
      actors.delete(id);
    }
    for (const object of chasers) {
      if (actors.has(object.id)) continue;
      const view = activateChaser(object);
      const patrol=createPatrol(object);
      actors.set(object.id,{
        ...view,object,patrol,floor:object.y,speed:chaseSpeed(object),vision:chaseVision(object) ?? (patrol ? defaultVision : undefined),spotted:pendingAlerts.delete(object.id),path:[],index:0,repath:0,stride:0
      });
    }
    const target = {position:player.position,feet:playerFeet()};
    for(const actor of actors.values()){
      const patrol=actor.patrol;
      const sees=actor.vision && canSee(actor.mesh,actor.vision);
      if(sees && !actor.spotted)wake(actor);
      if(patrol && actor.spotted){
        patrol.lost=sees ? 0 : patrol.lost+dt;
        if(patrol.lost>=patrolMemory){
          actor.spotted=false;
          returnToPatrol(actor,solidBounds);
        }
      }
      if(patrol && !actor.spotted){
        advancePatrol(actor,dt,solidBounds,openDoors,point=>objectEvent('pathArrival',actor.object,undefined,point));
      }else if((!actor.vision || actor.spotted) && !advancePursuit(actor,dt,target,solidBounds,openDoors))actor.idle();
    }
    updateStatuses();
  }

  function playerEvent(event,inventoryItem,inputKey) {
    if(event==='scriptSignal'){
      runSceneEvents({rules:sceneRules().filter(r=>r.event===event && (r.signal??'ativar')===inventoryItem).map(r=>({...r,event:'start'})),states:new Map(),variables,clock,channelTargets,setEnabled,effect});
      return;
    }
    runPlayerEvent({event,inventoryItem,inputKey,rules:playerRules(),health:playerHealth(),variables,channelTargets,setEnabled,effect,items:items(),report:(index,result)=>diagnose('Jogador',index,result)});
  }
  function objectEvent(event,object,setDoor,pathPoint,inventoryItem,inventoryBefore,dialogueReply,inputKey) {
    runPlayerEvent({event,pathPoint,inventoryItem,dialogueReply,inputKey,rules:rulesFor(object),health:playerHealth(),
      variables,channelTargets,setEnabled,setDoor,effect,items:inventoryBefore ?? items(),report:(index,result)=>diagnose(object,index,result)});
  }
  function wake(actor){
    actor.spotted=true;
    actor.repath=0;
    if(actor.patrol){
      actor.patrol.lost=0;
      actor.patrol.returnTo=null;
    }
  }
  function alert(id){
    const actor=actors.get(id);
    if(actor)wake(actor);
    else pendingAlerts.add(id);
  }

  function refreshObject(object,property) {
    const actor=actors.get(object.id);
    if (!actor) return;
    if (!property || property.startsWith('components.pursue.')) {
      actor.speed=chaseSpeed(object);
      actor.vision=chaseVision(object) ?? (actor.patrol ? defaultVision : undefined);
    }
    if (property?.startsWith('components.path.')) {
      const time=actor.patrol?.time ?? 0;
      actor.patrol=createPatrol(object);
      if (actor.patrol) actor.patrol.time=time;
    }
    if (!property || ['x','y','z','rotation','rotationX','rotationZ'].includes(property)) {
      actor.floor=object.y;
      actor.repath=0;
    }
  }
  return {advancePending,updateStatuses,runEvent:id=>eventFlow().run(id),update,reset,refreshObject,playerEvent,objectEvent,variables,alert,isChasing:id=>{const a=actors.get(id);return Boolean(a&&(!a.vision||a.spotted))},isAlerted:id=>Boolean(actors.get(id)?.spotted)};
}