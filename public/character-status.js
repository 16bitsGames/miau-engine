const animations={walk:'walking',run:'running',jump:'jumping',crouch:'crouching',punch:'attacking',kick:'attacking',shoot:'attacking'};
export function characterState(s){
  const states=[];
  if(s.dead||s.animation==='death')states.push('dead');
  else if(s.disabled)states.push('disabled');
  else{
    if(s.hit)states.push('hit');
    if(s.attack||animations[s.animation]==='attacking')states.push('attacking');
    if(s.reload)states.push('reloading');
    const move=s.seated?(s.driver?'driving':'seated'):s.swim?'swimming':s.fly?'flying':
      s.air?(s.falling?'falling':'jumping'):s.crouch?'crouching':animations[s.animation]||s.move;
    if(move&&!states.includes(move))states.push(move);
    if(s.player){if(s.chased)states.push('beingChased')}
    else if(s.chasing)states.push('chasing');
    else if(s.patrol)states.push('patrolling');
    if(!states.length)states.push('idle');
  }
  return {status:states[0],statuses:states};
}
export const labels={idle:'Idle',walking:'Andando',running:'Correndo',jumping:'Pulando',falling:'Caindo',crouching:'Agachado',swimming:'Nadando',flying:'Voando',driving:'Dirigindo',seated:'Sentado',hit:'Sofrendo hit',attacking:'Atacando',reloading:'Recarregando',dead:'Morto',disabled:'Desativado',chasing:'Perseguindo jogador',beingChased:'Sendo perseguido',patrolling:'Patrulhando'};
export function statusPanel(panel){
  const title=panel.querySelector('summary'),body=panel.querySelector('div');
  let next=0,last='';
  return (now,show,player,others)=>{
    panel.hidden=!show;
    if(!show||now<next)return;
    next=now+90;
    const rows=panel.open?others():[];
    const key=JSON.stringify([player,rows,panel.open]);
    if(key===last)return;
    last=key;
    function draw(row,name,state){
      row.replaceChildren();
      const who=document.createElement('b');
      who.translate=false;who.textContent=name;row.append(who);
      for(const id of state.statuses){
        const chip=document.createElement('span');
        chip.dataset.state=id;chip.textContent=labels[id]||id;row.append(chip);
      }
    }
    if(player)draw(title,'Player',player);
    else title.textContent='Personagens';
    body.replaceChildren(...rows.map(([name,state])=>{
      const row=document.createElement('section');
      draw(row,name,state);return row;
    }));
  };
}

export const CharacterStatus=Object.freeze(Object.fromEntries(
  Object.keys(labels).map(key=>[key[0].toUpperCase()+key.slice(1),key])
));
export const statusTriggers=['statusEnter','statusExit','statusWhile'];
export function watchStatuses(entries,read){
  const watches=entries.filter(({rule})=>statusTriggers.includes(rule.event)&&rule.statusWatch)
    .map(({rule})=>({rule,active:false,next:0}));
  return (time,run,effect)=>{
    for(const w of watches){
      const {rule}=w;
      const active=read(rule.statusWatch);
      const fire=rule.event==='statusWhile'?active&&time>=w.next:
        rule.event==='statusEnter'?active&&!w.active:!active&&w.active;
      w.active=active;
      if(!active)w.next=0;
      if(!fire)continue;
      if(rule.event==='statusWhile'){
        const source=rule.graph?.inputs?.interval;
        const interval=source?effect.number(source):rule.interval;
        w.next=time+Math.max(.01,Number(interval)||.01);
      }
      run(rule.eventId);
    }
  };
}
