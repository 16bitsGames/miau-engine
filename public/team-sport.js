import {teamScore} from './achievements.js';
// Common input, room status and fixed-step solo simulation for team sports.
export function teamSport(game,avatar,canvas,send,hud,touchHelp){
  const btn=hud.querySelector('button');
  let state=game.s,seat=0,ready=!send,notice='Conectando…',initial=true,carry=0,timer=0,ctx;
  const held=new Set(),ctrl=new AbortController(),opts={signal:ctrl.signal,capture:true};
  let pad='';
  function transmit(again=false){
    const has=(...keys)=>keys.some(k=>held.has(k)||(k.length===1&&pad.includes(k)));
    const input={x:+has('d','arrowright')-has('a','arrowleft'),z:+has('s','arrowdown')-has('w','arrowup'),
      hit:has(' ','mouse'),pass:has('e'),swap:has('q'),run:has('shift','+'),again};
    if(!ready)return;
    if(send)send(input);else game.input(0,input);
    timer=0;
  }
  function tone(freq,duration){
    if(!ctx)return;
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
    osc.type='triangle';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*.52,t+duration);
    gain.gain.setValueAtTime(.19,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(gain).connect(ctx.destination);osc.start();osc.stop(t+duration);
  }
  function press(k){
    if(window.AudioContext){ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume()}
    held.add(k);transmit();
  }
  function clear(){held.clear();pad='';transmit()}
  window.addEventListener('keyup',e=>{if(held.delete(e.key.toLowerCase()))transmit()},opts);
  window.addEventListener('blur',clear,opts);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button===0){e.stopImmediatePropagation();press('mouse')}
  },opts);
  window.addEventListener('pointerup',()=>{if(held.delete('mouse'))transmit()},opts);
  btn.onclick=()=>{btn.blur();if(!ready)document.getElementById('open-game-exit').click();else transmit(true)};
  return {
    key(e){
      const k=e.key.toLowerCase();
      if(!['w','a','s','d','arrowup','arrowdown','arrowright','arrowleft','shift',' ','e','q','r','f','i'].includes(k))return false;
      if(!e.repeat)press(k);return true;
    },
    pad(frame){
      const h=frame?.held;
      const keys=frame?(frame.x<-.25?'a':frame.x>.25?'d':'')+(frame.y<-.25?'w':frame.y>.25?'s':'')+
        (h.attack?' ':'')+(h.interact?'e':'')+(h.jump?'q':'')+(h.run?'+':''):'';
      if(keys!==pad){pad=keys;transmit()}
      if(frame?.touch)hud.querySelector('small').textContent=touchHelp;
    },
    connection(text){if(!ready&&!/jogador/.test(text))notice=text},
    sync(data){
      if(!send)return;
      if(!data){ready=false;clear();return}
      if(!ready||seat!==data.seat)initial=true;
      ready=data.ready;seat=data.seat;state=data.state;
      if(!ready){notice='Aguardando o segundo jogador';held.clear()}
    },
    frame(dt){
      avatar.visible=false;
      if(send){timer+=dt;if(timer>.16)transmit()}
      else{
        carry+=dt;
        while(carry>=1/120){game.step(1/120);carry-=1/120}
        state=game.s;
      }
      const blend=initial||!send?1:1-Math.exp(-26*dt);
      initial=false;
      if(ready)teamScore(state,seat);
      return {s:state,seat,ready,notice,blend};
    },
    tone,
    dispose(){ctrl.abort();hud.remove();ctx?.close();avatar.visible=true}
  };
}
