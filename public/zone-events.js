import {resolveNumbers} from './graph-numbers.js';
import * as T from 'three';
import {defaultVision} from './vision.js';
import { effectSwitches } from './effect-switches.js';

const zoneBounds = new T.Box3(new T.Vector3(-2,0,-2),new T.Vector3(2,2,2));
const localPoint = new T.Vector3();

export function insideTrigger(mesh,position){
  return zoneBounds.containsPoint(mesh.worldToLocal(localPoint.copy(position)));
}

export function activationSpec(object) {
  if (object.activation) return object.activation;
  if (object.behavior==='monster-spawn') return {channel:object.encounter?.channel ?? 'principal'};
  const pursuit = object.components?.pursue ?? object.features?.pursue;
  return pursuit?.hideUntilTriggered ? {channel:pursuit.channel ?? 'principal'} : null;
}

export function zoneRules(object,defaults) {
  if (object.eventRules) return object.eventRules;
  if (object.behavior!=='trigger') return [];
  const {event,chance,interval,action,channel,execution} = {...defaults,...object.encounter};
  return [{...object.triggerEvent,event,chance,interval,actions:[{action:action==='disable' ? 'disable' : 'enable',channel,execution}]}];
}

const isBooleanAction=action=>action.action==='createBoolean'||action.action==='setBoolean';
const isVariableAction = action=>isBooleanAction(action)||action.action==='createVariable' || action.action==='setVariable' || action.action==='addVariable';
const compare = {eq:(a,b)=>a===b,gte:(a,b)=>a>=b,lte:(a,b)=>a<=b};

export function runZoneEvents({zones,position,health,states,variables,isTouching,clock,rulesFor,channelTargets,setEnabled,effect,diagnose,items,distanceTo,canSee}) {
  for (const mesh of zones) {
    const object = mesh.userData.object;
    const touching = object.behavior==='trigger'
      ? insideTrigger(mesh,position)
      : isTouching(mesh);
    for (const [index,raw] of rulesFor(object).entries()) {
      const rule=resolveNumbers(raw,effect,true);
      if (!['enter','exit','while','near','seePlayer'].includes(rule.event)) continue;
      const nearby = rule.event==='near';
      const inside = rule.event==='seePlayer' ? Boolean(canSee?.(mesh,{range:rule.distance ?? defaultVision.range,angle:rule.visionAngle ?? defaultVision.angle}))
        : nearby ? (distanceTo?.(mesh) ?? Infinity)<=(rule.distance ?? 1.4) : touching;
      const key = object.id+':'+index;
      let state = states.get(key);
      if (!state) {
        state = {inside:false,nextAttempt:0};
        states.set(key,state);
      }
      const entered = inside && !state.inside;
      const exited = !inside && state.inside;
      state.inside = inside;
      const fires = rule.event==='exit' ? exited : (rule.event==='while' || nearby) ? inside : entered;
      if (!fires || clock<state.nextAttempt) continue;
      const report = diagnose && (result=>diagnose(object,index,result));
      if (health>(rule.maxHealth ?? 100)) { report?.('Vida acima do limite'); continue; }
      if (tryActions(rule,{variables,channelTargets,setEnabled,effect,report,items})) {
        state.nextAttempt = clock+((rule.event==='while' || nearby) ? rule.interval : 0);
      }
    }
  }
}

const isDoorAction = action=>action.action==='openDoor' || action.action==='closeDoor';

const isEffect = action=>Object.hasOwn(effectSwitches,action.action) || ['unlockAchievement','saveProgress','loadProgress','toggleSound','toggleFullscreen','quitGame','cameraOn','cameraOff','playTween','stopTween','callScript','changeScene','readProperty','changeProperty','alertPursuer','showMessage','consoleLog','playSound','collectObject','healPlayer','damagePlayer','teleportPlayer','giveItem','removeItem','addScore','completeObjective','completeMission','startObjectives','equipWeapon','unequipWeapon','animateModel','animateCharacter','punchPlayer'].includes(action.action);

export function tryActions(rule,options) {
  const {variables,channelTargets,setDoor,effect,report,items}=options;
  rule=resolveNumbers(rule,effect);
  if(rule.statusCondition&&!effect?.hasStatus?.(rule.statusCondition)){
    report?.('Condição de estado não atendida');
    return false;
  }
  const item = rule.itemCondition;
  if (item && (items?.get(item.item) ?? 0)<item.amount) {
    report?.('Item necessário no inventário');
    return false;
  }
  const condition = rule.variableCondition;
  if (condition && !compare[condition.comparison](variables.get(condition.name) ?? 0,condition.value)) {
    report?.('Condição de variável não atendida');
    return false;
  }
  if (!rule.graph && !rule.actions.some(action=>action.action==='chainEvent' || isVariableAction(action) || (isDoorAction(action) && setDoor) ||
      (isEffect(action) && effect) || channelTargets(action.channel,action.action!=='disable').length)) {
    report?.('Sem ações aplicáveis ou alvos disponíveis');
    return false;
  }
  if (Math.random()*100>=rule.chance) { report?.('Sorteio não passou'); return true; }
  // Test conditions and chance once per trigger, then defer the entire action list.
  if(rule.startDelay>0)return effect.defer(rule.startDelay,()=>executeActions(rule,options));
  return executeActions(rule,options);
}

function executeActions(rule,{variables,channelTargets,setEnabled,setDoor,effect,report,items}){
  let applied = Boolean(rule.graph);
  const test=rule.graph?.test;
  const predicate=rule.graph?.inputs?.predicate;
  const pass=test&&predicate ? effect?.number?.(predicate)===true : !test || compare[test.comparison]((test.source==='item'?items:variables)?.get(test.name)??0,test.value);
  for (const [index,action] of rule.actions.entries()) {
    if(isBooleanAction(action)){
      const store=effect?.booleans;
      if(!store)continue;
      if(action.action==='setBoolean'||!store.has(action.name)){
        const id=rule.graph?.inputs?.[index+'.value'];
        const value=id?effect.number?.(id):action.value;
        if(typeof value!=='boolean')continue;
        store.set(action.name,value);
      }
      applied=true;
      continue;
    }
    if(action.action==='chainEvent'){applied=true;continue}
    if (isEffect(action)) {
      let value=action;
      if((action.action==='consoleLog'||action.action==='showMessage')&&rule.graph?.input&&action===rule.actions[0]){
        const n=effect?.number?.(rule.graph.input);
        value=Number.isFinite(n)?{...action,text:String(n)}:{...action,dataFrom:rule.graph.input};
      }
      applied = (effect?.(value)!==false && Boolean(effect)) || applied;
      continue;
    }
    if (isDoorAction(action)) {
      if (setDoor) { setDoor(action.action==='openDoor'); applied = true; }
      continue;
    }
    if (isVariableAction(action)) {
      if(action.action==='createVariable'&&variables.has(action.name)){applied=true;continue}
      const next = action.action==='addVariable' ? (variables.get(action.name) ?? 0)+action.value : action.value;
      variables.set(action.name,Math.max(-1000000,Math.min(1000000,next)));
      applied = true;
      continue;
    }
    const enabled = action.action!=='disable';
    const targets = channelTargets(action.channel,enabled);
    if (!targets.length) continue;
    applied = true;
    if (action.execution==='all') {
      for (const target of targets) setEnabled(target,enabled);
    } else {
      setEnabled(targets[Math.floor(Math.random()*targets.length)],enabled);
    }
  }
  if(applied)effect?.complete?.(rule,pass);
  report?.(applied ? 'Executado' : 'Sem ações aplicáveis ou alvos disponíveis');
  return applied;
}

export function runSceneEvents({rules,clock,states,variables,channelTargets,setEnabled,effect,diagnose}) {
  for (const [index,rule] of rules.entries()) {
    if(!['start','timer','update'].includes(rule.event))continue;
    if(rule.event==='update'){
      if(clock<=0 || states.get(index)===clock)continue;
      states.set(index,clock);
    }else{
      if(!states.has(index)&&rule.event==='timer'&&rule.graph?.inputs?.interval)states.set(index,resolveNumbers(rule,effect,true).interval);
      const next = states.get(index) ?? (rule.event==='start' ? 0 : rule.interval);
      if (clock<next) continue;
      const interval=resolveNumbers(rule,effect,true).interval;
      states.set(index,rule.event==='start' ? Infinity : next+(Math.floor((clock-next)/interval)+1)*interval);
    }
    tryActions(rule,{variables,channelTargets,setEnabled,effect,report:diagnose && (result=>diagnose(null,index,result))});
  }
}
export function matchingDeliveryRule(rules,inventoryItem,items,variables,health) {
  return rules.some(rule=>rule.event==='inventoryDeliver' &&
    (!rule.inventoryItem || rule.inventoryItem===inventoryItem) && health<=(rule.maxHealth ?? 100) &&
    (!rule.itemCondition || (items.get(rule.itemCondition.item) ?? 0)>=rule.itemCondition.amount) &&
    (!rule.variableCondition || compare[rule.variableCondition.comparison](
      variables.get(rule.variableCondition.name) ?? 0,rule.variableCondition.value)));
}
export const movementEvents=['walking','jumping','running'];

export function runMovementEvents(event,state,clock,options) {
  if(state.event!==event){
    state.event=event;
    state.next.clear();
  }
  if(!event)return;
  runPlayerEvent({...options,event,shouldRun:(rule,index)=>{
    if(clock<(state.next.get(index) ?? -Infinity))return false;
    state.next.set(index,clock+rule.interval);
    return true;
  }});
}

export function runPlayerEvent({event,pathPoint,inventoryItem,dialogueReply,inputKey,rules,health,variables,channelTargets,setEnabled,setDoor,effect,report,items,shouldRun}) {
  for (const [index,raw] of rules.entries()) {
    if(raw.event!==event)continue;
    const rule=resolveNumbers(raw,effect,true);
    if (rule.event!==event || (event==='pathArrival' && rule.pathPoint && rule.pathPoint!==pathPoint) ||
        (event.startsWith('inventory') && rule.inventoryItem && rule.inventoryItem!==inventoryItem) ||
        (event==='keyPressed' && (rule.inputKey ?? 'q')!==inputKey) ||
        (event==='dialogueChoice' && rule.dialogueReply && rule.dialogueReply!==dialogueReply)) continue;
    if (shouldRun && !shouldRun(rule,index)) continue;
    const reportRule = report && (result=>report(index,result));
    if (health>(rule.maxHealth ?? 100)) { reportRule?.('Vida acima do limite'); continue; }
    tryActions(rule,{variables,channelTargets,setEnabled,setDoor,effect,items,report:reportRule});
  }
}