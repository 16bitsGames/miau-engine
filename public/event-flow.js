import {sampleNumber} from './graph-numbers.js';
export const nameKey=name=>name.trim().normalize('NFC').toLocaleLowerCase('pt-BR');
export const eventName=rule=>rule.eventName || 'Evento '+rule.eventId;

export function eventEntries(scene){
  const result=[];
  const add=(rules,owner)=>rules?.forEach(rule=>result.push({rule,owner}));
  add(scene.sceneRules,null);
  add(scene.playerRules,'player');
  for(const obj of [...scene.objects,...(scene.vector?.elements??[])]){
    add(obj.eventRules,obj.id);
    if(obj.behavior==='trigger'&&!obj.eventRules&&obj.triggerEvent)add([obj.triggerEvent],obj.id);
  }
  return result;
}

export function uniqueEvents(scene){
  const ids=new Set(),names=new Set();
  for(const {rule} of eventEntries(scene)){
    if(!rule.eventId){if(rule.eventName)return false;continue}
    const key=nameKey(eventName(rule));
    if(ids.has(rule.eventId)||names.has(key))return false;
    ids.add(rule.eventId);names.add(key);
  }
  return true;
}

// Keep old scenes editable. A copied rule gets its own identity, even after deleting the original.
export function ensureEventIds(scene){
  for(const obj of scene.objects)if(obj.behavior==='trigger'&&!obj.eventRules)obj.triggerEvent??={};
  const entries=eventEntries(scene);
  let seq=scene.eventSequence??0;
  for(const {rule} of entries)seq=Math.max(seq,rule.eventId??0);
  const ids=new Set(),names=new Set(entries.filter(({rule})=>rule.eventId).map(({rule})=>nameKey(eventName(rule))));
  for(const {rule} of entries){
    if(rule.eventId&&!ids.has(rule.eventId)){ids.add(rule.eventId);continue}
    do{rule.eventId=++seq}while(names.has(nameKey('Evento '+seq)));
    delete rule.eventName;
    ids.add(seq);names.add(nameKey(eventName(rule)));
  }
  return seq;
}

// Use simulation time, never browser timers. Process a snapshot so even zero-delay links
// cannot recursively exhaust the stack or keep a frame running forever.
export function createEventFlow(entries,execute,notify){
  const byId=new Map(entries.map(entry=>[entry.rule.eventId,entry]));
  let now=0,pending=[],path=[];
  function complete(rule,context,pass=true){
    if(!rule.eventId)return;
    notify(eventName(rule),context);
    const visited=[...path,rule.eventId];
    const destination=pass?rule.graph?.next:rule.graph?.no;
    const links=destination ? [...rule.actions,{action:'chainEvent',eventId:destination,delay:rule.graph.delay??0}] : rule.actions;
    for(const action of links){
      if(action.action!=='chainEvent'||!byId.has(action.eventId))continue;
      if(action.customOnly&&!byId.get(action.eventId).rule.graph?.custom)continue;
      const repeat=visited.indexOf(action.eventId);
      if(repeat>=0){
        // Only the loop itself may grant a repeat. A Wait before it doesn't count.
        const cycle=visited.slice(repeat).map(id=>byId.get(id)?.rule.graph);
        if(!cycle.some(g=>g?.custom)||!cycle.some(g=>g?.delay>0))continue;
      }
      if(pending.length<4096)pending.push({at:now+action.delay,id:action.eventId,context,visited:repeat<0?visited:[]});
    }
  }
  function run(id,context,visited=[]){
    const entry=byId.get(id);
    if(!entry)return false;
    const previous=path;
    path=visited;
    try{return execute(entry,context)}finally{path=previous}
  }
  function defer(delay,callback){
    if(pending.length>=4096)return false;
    pending.push({at:now+delay,callback,visited:path});
    return true;
  }
  function tick(time){
    now=time;
    const due=pending.filter(item=>item.at<=now).sort((a,b)=>a.at-b.at);
    pending=pending.filter(item=>item.at>now);
    for(const item of due){
      if(!item.callback){run(item.id,item.context,item.visited);continue}
      const previous=path;
      path=item.visited;
      try{item.callback()}finally{path=previous}
    }
  }
  return {complete,run,tick,defer,number:(id,player,cache)=>sampleNumber(byId,id,player,cache)};
}
