import {milestone} from './achievements.js';
const $=id=>document.getElementById(id);
const seconds=value=>value==null?'—':value.toFixed(2)+' s';

export function renderRace(view){
  if(view)milestone('costa',view.lap>1||view.finished,view.finished);
  const hud=$('race-hud'), board=$('race-board'), ready=$('race-ready');
  hud.hidden=!view;
  board.hidden=!view?.ranking.length;
  ready.hidden=!(view && (view.phase==='waiting' || view.phase==='countdown' || view.phase==='finished'));
  if(!view)return;
  const canStart=view.phase==='waiting' || view.phase==='countdown';
  ready.disabled=canStart&&!view.canReady;
  ready.textContent=view.phase==='finished'?'Nova corrida · K':view.ready?'Cancelar pronto · K':'Marcar pronto · K';
  if(view.phase==='waiting')hud.textContent=view.canReady ?
    'Largada · '+view.readyCount+'/'+view.eligibleCount+' prontos' :
    view.driversOnly?'Entre em um veículo para alinhar.':'Aguardando corredores.';
  else if(view.phase==='countdown')hud.textContent='Largada em '+view.countdown;
  else if(view.finished)hud.textContent='Chegada · '+view.rank+'º lugar · '+seconds(view.elapsed)+' · Melhor volta '+seconds(view.bestLap);
  else if(view.phase==='finished')hud.textContent='Corrida encerrada';
  else if(!view.rank)hud.textContent='Corrida em andamento · Espectador';
  else{
    const start=view.elapsed<1?'Vai! · ':'';
    hud.textContent=start+view.rank+'º/'+view.ranking.length+' · Volta '+view.lap+'/'+view.laps+
      ' · Ponto '+(view.index+1)+'/'+view.count+' · '+seconds(view.elapsed)+' · Melhor volta '+seconds(view.bestLap);
  }
  if(board.hidden)return;
  const title=view.phase==='finished'?'Placar final':'Classificação';
  $('race-board-title').textContent=title;
  const rows=$('race-board-rows');
  const signature=JSON.stringify([title,view.ownId,view.ranking]);
  if(rows.dataset.signature===signature)return;
  rows.dataset.signature=signature;
  rows.replaceChildren(...view.ranking.map(row=>{
    const tr=document.createElement('tr');
    if(row.id===view.ownId)tr.className='race-own';
    const progress=row.retired?'Abandono':row.time!==null?seconds(row.time):'Volta '+row.lap+'/'+view.laps;
    for(const value of [row.rank+'º',row.name,progress,seconds(row.bestLap)]){
      const td=document.createElement('td');td.textContent=value;tr.append(td);
    }
    return tr;
  }));
}
