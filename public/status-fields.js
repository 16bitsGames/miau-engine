import {labels} from './character-status.js';

export function statusTargets(sources,isCharacter,name){
  return sources.filter(o=>o&&(o.id==='player'||o.components?.pursue||o.behavior==='monster-spawn'||isCharacter(o)))
    .map((o,i)=>[o.id,o.id==='player'?name(o):name(o)+' · '+i]);
}
export function initialStatus(targets,owner){
  return {target:targets.some(([id])=>id===owner?.id)?owner.id:'player',status:'idle'};
}
export function choices(target){
  return Object.entries(labels).filter(([key])=>target==='player'?!['chasing','patrolling'].includes(key):
    !['beingChased','reloading','driving','seated','flying','swimming','falling'].includes(key));
}
export function switchTarget(ref,target){
  return {...ref,target,status:choices(target).some(([key])=>key===ref.status)?ref.status:'idle'};
}
