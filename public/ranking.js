import {games,achievements} from './achievement-list.js';
const $=id=>document.getElementById(id);
let page=1;
async function load(n){
  $('prev').disabled=$('next').disabled=true;
  try{
    const res=await fetch('/api/ranking?page='+n);
    if(!res.ok)throw Error();
    const {players,total,me,unlocked}=await res.json();
    page=n;
    $('me').textContent=me?'Your rank  #'+me.rank+'  ·  '+me.points+' G':'Sign in on the home page before playing to save your points.';
    $('rows').replaceChildren(...players.map(p=>{
      const row=document.createElement('div');
      row.className='row'+(p.mine?' mine':'')+(p.rank<=3?' top':'');
      row.innerHTML='<i>#'+p.rank+'</i><b></b><small>'+(p.sample?'Demo':p.mine?'You':'')+'</small><strong>'+p.points+' G</strong>';
      row.querySelector('b').textContent=p.name;
      return row;
    }));
    $('page').textContent=page+' / '+Math.ceil(total/10);
    $('prev').disabled=page===1;
    $('next').disabled=page*10>=total;
    $('progress').textContent=achievements.filter(a=>unlocked.includes(a.id)).length+' / '+achievements.length+' unlocked · '+achievements.reduce((n,a)=>n+(unlocked.includes(a.id)?a.points:0),0)+' / '+achievements.reduce((n,a)=>n+a.points,0)+' G';
    $('badges').replaceChildren(...Object.entries(games).map(([game,[title]])=>{
      const card=document.createElement('article');
      const cover={lumina:'lumina.png',porto:'porto.png',graph:'nucleo.png'}[game]||game+'.webp';
      card.innerHTML='<footer><img alt="" src="/examples/'+cover+'"><b>'+title+'</b><a href="/?exemplo='+game+'&jogar=1">Play ↗</a></footer>';
      for(const a of achievements.filter(a=>a.game===game)){
        const got=unlocked.includes(a.id);
        card.insertAdjacentHTML('beforeend','<div class="badge '+(got?'got':'')+'"><span>'+a.points+' G</span><div><b>'+(got?'✓ ':'')+a.name+'</b><small>'+a.description+'</small></div></div>');
      }
      return card;
    }));
  }catch{$('me').textContent='Could not load the ranking. Refresh to retry.'}
}
$('prev').onclick=()=>load(page-1);
$('next').onclick=()=>load(page+1);
window.addEventListener('pageshow',e=>{if(e.persisted)load(page)});
load(1);
