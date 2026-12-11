export function createRaceSession(route){
  const laps=route.at(-1).components.raceGate.laps;
  const countdown=route[0].components.raceGate.countdown ?? 3;
  const driversOnly=route[0].components.raceGate.vehicleOnly;
  const ready=new Set(), racers=new Map();
  let startAt=null,phase='waiting',eligible=[];
  let lastClock=0;
  const inside=(gate,[x,y,z])=>Math.hypot(x-gate.x,z-gate.z)<=gate.components.raceGate.radius && Math.abs(y-gate.y)<3;
  function finishIfDone(){
    if(racers.size && [...racers.values()].every(racer=>racer.finished!==null || racer.retired))phase='finished';
  }
  function sync(clock,entries){
    lastClock=clock;
    eligible=entries;
    if(phase==='running' || phase==='finished')return;
    for(const id of ready)if(!eligible.some(entry=>entry.id===id))ready.delete(id);
    if(!eligible.length || !eligible.every(entry=>ready.has(entry.id))){
      startAt=null;
      phase='waiting';
      return;
    }
    startAt??=clock+countdown;
    phase='countdown';
    if(clock<startAt)return;
    phase='running';
    for(const {id,name,order} of eligible){
      racers.set(id,{id,name,order,index:0,lap:1,passed:0,previous:null,distance:Infinity,
        lapAt:startAt,bestLap:null,finished:null,retired:false});
    }
  }
  function toggle(id){
    if((phase!=='waiting' && phase!=='countdown') || !eligible.some(entry=>entry.id===id))return;
    if(ready.has(id))ready.delete(id);
    else ready.add(id);
  }
  function advance(id,position,driver,visible){
    const racer=racers.get(id);
    if(phase!=='running' || !racer || racer.finished!==null || racer.retired)return null;
    const gate=route[racer.index],config=gate.components.raceGate;
    racer.distance=Math.hypot(position[0]-gate.x,position[2]-gate.z);
    if(racer.previous && !inside(racer.previous,position))racer.previous=null;
    if(racer.previous || !visible(gate.id) || (config.vehicleOnly && !driver) || !inside(gate,position))return null;
    racer.passed++;
    racer.previous=gate;
    if(config.finish){
      const lapTime=lastClock-racer.lapAt;
      racer.bestLap=Math.min(racer.bestLap ?? Infinity,lapTime);
      racer.lapAt=lastClock;
      if(racer.lap>=laps)racer.finished=lastClock-startAt;
      else{racer.lap++;racer.index=0;}
    }else racer.index++;
    if(racer.finished===null){
      const next=route[racer.index];
      racer.distance=Math.hypot(position[0]-next.x,position[2]-next.z);
    }
    finishIfDone();
    return {gate,finished:racer.finished!==null};
  }
  function retire(id){
    const racer=racers.get(id);
    if(racer && racer.finished===null)racer.retired=true;
    ready.delete(id);
    finishIfDone();
  }
  function view(id){
    const order=[...racers.values()].sort((a,b)=>{
      if(a.finished!==null || b.finished!==null)return (a.finished ?? Infinity)-(b.finished ?? Infinity) || a.order-b.order;
      return Number(a.retired)-Number(b.retired) || b.passed-a.passed || a.distance-b.distance || a.order-b.order;
    });
    const ranking=order.map((racer,index)=>({id:racer.id,name:racer.name,rank:index+1,lap:racer.lap,
      passed:racer.passed,bestLap:racer.bestLap,time:racer.finished,retired:racer.retired}));
    const own=racers.get(id);
    return {phase,driversOnly,laps,count:route.length,ready:ready.has(id),readyCount:ready.size,
      eligibleCount:eligible.length,canReady:eligible.some(entry=>entry.id===id),
      countdown:phase==='countdown'?Math.ceil(startAt-lastClock):null,
      elapsed:phase==='running' || phase==='finished' ? (own?.finished ?? lastClock-startAt):0,
      lap:own?.lap,index:own?.index,bestLap:own?.bestLap,finished:own?.finished!==null && own?.finished!==undefined,
      rank:ranking.find(entry=>entry.id===id)?.rank,ranking,ownId:id};
  }
  return {sync,toggle,advance,retire,view,isRacing:id=>phase==='running' && racers.has(id) &&
    !racers.get(id).retired && racers.get(id).finished===null,get phase(){return phase;}};
}
