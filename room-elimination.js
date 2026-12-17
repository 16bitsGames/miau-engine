import {createPlayerProgress} from './public/player-progress.js';

// The server owns the roster. A newly connected socket never inherits an eliminated seat.
export function eliminationRound(room,spawns){
  let phase='waiting',deadline=0,round=1,winner=null,seconds=0;
  const roster=()=>[...room.peers.values()];
  const survivors=()=>roster().filter(p=>p.inRound && p.health>0);
  function seat(peer){
    const used=new Set(roster().map(p=>p.seatNumber));
    peer.seatNumber=spawns.findIndex((_,i)=>!used.has(i));
    peer.inRound=phase==='waiting'||phase==='countdown';
    peer.victories=0;
    if(!peer.inRound)peer.health=0;
  }
  function tick(now){
    const peers=roster();
    const ready=peers.filter(p=>p.state);
    if(phase==='finished' && now>=deadline){
      round++;
      winner=null;
      phase='waiting';
      for(const p of peers){
        p.inRound=true;
        p.health=p.maxHealth;
        p.progress=createPlayerProgress(room.playerSettings.weapon);
        p.respawns++;
        p.lastMovementPosition=null;
      }
      room.dirty=true;
    }
    if(phase==='waiting' && ready.length>=2){
      phase='countdown';
      deadline=now+5;
    }
    if(phase==='countdown'){
      if(ready.length<2)phase='waiting';
      else if(now>=deadline){
        for(const p of peers){
          p.inRound=Boolean(p.state);
          if(!p.inRound)p.health=0;
        }
        phase='active';
      }
    }
    if(phase==='active'){
      const alive=survivors();
      if(alive.length<=1){
        winner=alive[0]?.seatNumber??null;
        if(alive.length)alive[0].victories++;
        phase='finished';
        deadline=now+8;
        room.dirty=true;
      }
    }
    const left=['countdown','finished'].includes(phase)?Math.ceil(deadline-now):0;
    if(left!==seconds){seconds=left;room.dirty=true;}
  }
  function snapshot(peer){
    return {phase,round,seconds,winner,number:peer.seatNumber,spawn:spawns[peer.seatNumber],
      alive:survivors().length,late:!peer.inRound,victories:peer.victories};
  }
  function accept(peer,state){
    if(phase==='waiting'||phase==='countdown'){
      const [x,z]=spawns[peer.seatNumber];
      state.position=[x,.615,z];
    }else if(!peer.inRound||!peer.health||phase==='finished')return false;
    return true;
  }
  return {seat,tick,snapshot,accept,canPlay:p=>phase==='active'&&p.inRound&&p.health>0};
}
