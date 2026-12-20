import {pockets,rack,free,group,adjudicate,strike,step} from './pool-physics.js';
import {poolView} from './pool-view.js';
import {tint} from './sinuca.js';

const clamp=(v,h)=>Math.max(-h,Math.min(h,v));
function predict(balls,angle){
  const {x,z}=balls[0],u=Math.sin(angle),v=-Math.cos(angle);
  const edge=(p,w,h)=>w?(Math.sign(w)*h-p)/w:Infinity;
  let d=Math.min(edge(x,u,10.5),edge(z,v,21.5)),ball;
  for(const b of balls){
    if(!b.n||b.out)continue;
    const a=b.x-x,c=b.z-z,t=a*u+c*v,h=a*v-c*u;
    if(t<=0||Math.abs(h)>1)continue;
    const dist=Math.max(0,t-Math.sqrt(1-h*h));
    if(dist<d){d=dist;ball=b}
  }
  return {d,ball};
}
let audio;
function unlock(){
  if(!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
}
let lastSound=-1;
function sound(type,speed){
  if(!audio||speed<.65||audio.currentTime-lastSound<.025)return;
  const t=lastSound=audio.currentTime,osc=audio.createOscillator(),env=audio.createGain();
  const hz={ball:1020,rail:285,pot:176,cue:530}[type];
  osc.type='triangle';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*.55,t+.06);
  env.gain.setValueAtTime(Math.min(.19,speed*.013),t);env.gain.exponentialRampToValueAtTime(.0001,t+(type==='pot' ? .28 : .075));
  osc.connect(env).connect(audio.destination);osc.start();osc.stop(t+.3);
}
export function startPool(scene,objects,meshes,avatar,canvas,keys,look){
  if(!objects.some(o=>o.assetId==='primitive-cube'&&o.activation?.channel==='pool-eight'))return;
  const source=objects.filter(o=>o.assetId==='primitive-sphere'&&/^pool-ball-(?:[0-9]|1[0-5])$/.test(o.activation?.channel)).map(o=>meshes.get(o.id)).filter(Boolean);
  if(new Set(source.map(m=>m.userData.object.activation.channel)).size!==16)return;
  for(const m of source)m.visible=false;
  const view=poolView(scene),panel=document.createElement('div');
  panel.id='pool';panel.className='notranslate';panel.translate=false;
  panel.innerHTML=`<style>
  #pool{position:absolute;inset:0;pointer-events:none;z-index:8;color:#fff9e6;font:600 clamp(12px,1.1vw,16px) system-ui}
  #pool section{position:absolute;left:50%;transform:translateX(-50%);width:max-content;max-width:96%;background:#100f20f2;border:1px solid #d7ad6466;border-radius:14px;padding:9px 15px;text-align:center;box-shadow:0 4px 18px #0003}
  #pool section:first-of-type{top:10px;left:10px;transform:none;max-width:min(42%,340px);padding:8px}
  #pool canvas{position:absolute;display:block;top:54px;right:10px;width:min(13vw,18vh);height:auto;aspect-ratio:1/2;border:2px solid #f4b95d;border-radius:10px;pointer-events:none}
  @media(max-width:700px){#pool section:first-of-type div{display:none}#pool section:last-of-type{padding:4px}#pool button,#pool select{padding:4px;margin:1px}}
  #pool section:last-of-type{bottom:15px;pointer-events:auto}
  #pool b{color:#fcd894}#pool small{display:block;font-size:.86em;color:#bce6dd;margin-top:4px}
  #pool button,#pool select{font:inherit;background:#2c3746;color:white;padding:6px 10px;margin:3px;border-radius:7px;border:1px solid #77838e}
  #pool button[data-go]{background:#ffda89;color:#201525}#pool input{width:110px;vertical-align:middle;accent-color:#f8bc5b}
  #pool i{display:inline-block;text-align:center;margin:2px;width:19px;line-height:19px;font:700 12px/19px system-ui;color:white;text-shadow:0 1px 3px black;border-radius:50%;border:1px solid #fff7}
  #pool [hidden]{display:none!important}
  body:has(#pool) :is(#hint,#mode,#interaction,#event-diagnostics,#flashlight-hud,#open-inventory,#health,#score){display:none!important}
  </style><section><b></b><div></div><small></small></section><section></section>`;
  canvas.parentElement.append(panel);
  const [top,bar]=panel.querySelectorAll('section');
  const map=document.createElement('canvas');map.width=240;map.height=480;panel.append(map);
  const ctx=map.getContext('2d');
  function radar(hit){
    ctx.setTransform(9,0,0,9,120,240);ctx.fillStyle='#092733';ctx.fillRect(-14,-27,28,54);
    ctx.fillStyle='#096653';ctx.fillRect(-11,-22,22,44);
    function dot(x,z,r,color){
      ctx.beginPath();ctx.arc(x,z,r,0,7);ctx.fillStyle=color;ctx.fill();
    }
    const c=cue();
    if(mode==='aim'){
      ctx.strokeStyle='white';ctx.lineWidth=.16;ctx.beginPath();ctx.moveTo(c.x,c.z);
      ctx.lineTo(c.x+Math.sin(angle)*hit.d,c.z-Math.cos(angle)*hit.d);ctx.stroke();
    }
    pockets.forEach(([x,z],i)=>{
      const selected=mode==='aim'&&!opening&&!safe&&i===hole;
      dot(x,z,1.45,selected?'#ffcc60':'#111320');
      ctx.fillStyle=selected?'black':'white';ctx.font='bold 2.15px Arial';ctx.textAlign='center';ctx.fillText(i+1,x,z+.72);
    });
    for(const b of balls)if(!b.out){
      if(b.n>8)dot(b.x,b.z,.78,'white');
      dot(b.x,b.z,.57,tint(b.n));
    }
    ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-avatar.rotation.y);
    ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(-.85,-1);ctx.lineTo(.85,-1);ctx.closePath();ctx.fillStyle='#ffcf57';ctx.fill();ctx.restore();
  }
  const ctrl=new AbortController(),opts={signal:ctrl.signal,capture:true};
  function setupBalls(){
    const layout=rack();
    for(const m of source){
      const n=Number(m.userData.object.activation.channel.slice('pool-ball-'.length));
      if(layout[n]&&Math.abs(m.position.x)<=10.5&&Math.abs(m.position.z)<=21.5){
        layout[n].x=m.position.x;layout[n].z=m.position.z;
      }
    }
    return layout;
  }
  let swing=0,balls=setupBalls(),mode='walk',turn=0,groups=[0,0],opening=true,restricted=true,hand=false,
    angle=0,power=83,hole=0,called=0,safe=false,shot,elapsed=0,message='Saída • Encaçape uma bola ou leve quatro bolas às tabelas',drag=null;
  const cue=()=>balls[0],p=avatar.position;
  const nearby=()=>Math.hypot(p.x-cue().x,p.z-cue().z)<3.4;
  const action=(label,fn,main=false)=>{
    const b=document.createElement('button');b.textContent=label;b.type='button';if(main)b.dataset.go='';
    b.onclick=()=>{b.blur();unlock();fn()};bar.append(b);return b;
  };
  function status(){
    const own=groups[turn],remaining=balls.filter(b=>b.n&&!b.out&&b.n!==8&&(!own||group(b.n)===own));
    top.querySelector('b').textContent='AURORA   /   JOGADOR '+(turn+1)+'   ·   '+(!own?'Mesa aberta':!remaining.length?'Bola 8':own===1?'Lisas':'Listradas');
    top.querySelector('div').innerHTML=(remaining.length?remaining:[balls[8]]).filter(b=>!b.out).map(({n})=>
      '<i style="background:'+(n>8?'linear-gradient(white 16%,'+tint(n)+' 16% 84%,white 84%)':tint(n))+'">'+n+'</i>').join('');
    top.querySelector('small').textContent=message;
  }
  function choice(label,options,value,set){
    const s=document.createElement('select');s.ariaLabel=label;
    for(const [v,text] of options)s.add(new Option(text,v,false,v===value));
    s.onchange=()=>{set(+s.value);s.blur()};bar.append(s);
  }
  function render(){
    status();bar.replaceChildren();keys.clear();
    if(mode==='walk'){
      bar.textContent='WASD • Caminhar   /   Arraste para olhar   /   ';
      action('E  ·  Mirar na branca',interact,true);
    }else if(mode==='aim'){
      if(!opening){
        choice('Bola',[[0,'Bola automática'],...balls.filter(b=>b.n&&!b.out).map(b=>[b.n,'Bola '+b.n])],called,v=>called=v);
        choice('Caçapa',Array.from({length:6},(_,i)=>[i,'Caçapa '+(i+1)]),hole,v=>hole=v);
        action(safe?'✓ Defesa':'Defesa',()=>{safe=!safe;render()});
      }
      const slider=document.createElement('input');slider.type='range';slider.min=1;slider.max=100;slider.value=power;slider.ariaLabel='Força';
      slider.oninput=()=>power=+slider.value;slider.onchange=()=>slider.blur();bar.append(slider);
      action('Espaço · Tacada',shoot,true);
      if(hand||opening)action('Reposicionar',()=>{mode='place';render()});
      action('E · Sair',leave);
      bar.append(document.createElement('small'));
    }else if(mode==='place'){
      bar.textContent=(restricted?'Atrás da linha • ':'Bola na mão • ')+'WASD ou arraste a branca ';
      action('E · Confirmar',aim,true);
    }else if(mode==='stroke')bar.textContent='Tacada';
    else if(mode==='rolling')bar.textContent='Bolas em movimento';
    else if(mode==='end')action('Nova partida',()=>restart(1-turn),true);
    else {
      const black=shot.pots.some(a=>a.n===8);
      if(black)action('Repor a 8',()=>next(hand),true);
      else{
        if(!cue().out)action('Aceitar mesa',()=>{hand=restricted=false;next(false)},true);
        if(shot.pots.some(a=>!a.n)||shot.first===null||shot.firstBehind||shot.rails.size>=4)
          action('Branca atrás da linha',()=>next(true));
      }
      if(black||(!shot.pots.some(a=>a.n)&&shot.rails.size<4)){
        action('Nova saída · J'+(turn+1),()=>restart(turn));
        if(!black)action('Repetir saída · J'+(2-turn),()=>restart(1-turn));
      }
    }
  }
  function restart(player){
    turn=player;groups=[0,0];balls=rack();hand=false;opening=restricted=true;angle=0;power=83;message='Nova saída';
    p.set(0,p.y,13);mode='walk';look(0);render();
  }
  function aim(){
    mode='aim';called=0;safe=false;keys.clear();render();
  }
  function leave(){
    mode='walk';p.x=clamp(p.x,10.4);p.z=clamp(p.z,21.4);
    look(Math.atan2(cue().x-p.x,p.z-cue().z));render();
  }
  function interact(){
    unlock();
    if(mode==='walk'){
      if(nearby()){if(!opening)message='Declare bola e caçapa • 1 a 6 • Defesa passa a vez';aim()}
      else{message='Aproxime-se da bola branca para mirar';status()}
    }else if(mode==='aim')leave();
    else if(mode==='place')aim();
  }
  function shoot(){
    if(mode!=='aim')return;
    const target=called||predict(balls,angle).ball?.n;
    if(!target&&!safe&&!opening){message='Declare a bola no seletor para jogar por tabela';status();return}
    shot=strike(balls,angle,1+power*.48,target,hole,opening);shot.safe=safe;
    mode='stroke';swing=.16;render();
  }
  function impact(){
    sound('cue',15);mode='rolling';elapsed=0;message='';render();
  }
  function spot(b,x,z){
    b.out=true;
    for(let i=0;i<500;i++){
      const dz=(i%2?1:-1)*Math.ceil(i/2)*.1;
      if(free(balls,x,z+dz)){Object.assign(b,{x,z:z+dz,out:false,u:0,v:0});return}
    }
  }
  function next(place){
    if(cue().out)spot(cue(),0,12);
    const b=balls.find(a=>a.n&&a.n!==8&&!a.out&&(!groups[turn]||group(a.n)===groups[turn]))||balls[8];
    angle=Math.atan2(b.x-cue().x,cue().z-b.z);
    if(place){mode='place';render()}else leave();
  }
  function finish(){
    const result=adjudicate(shot,groups[turn],restricted);
    if(result.win!==undefined){
      if(!result.win)turn=1-turn;
      message='Jogador '+(turn+1)+' venceu! '+(result.win?'Bola 8 na caçapa declarada.':result.foul||'Bola 8 irregular.');
      mode='end';render();return;
    }
    if(result.assign){groups[turn]=result.assign;groups[1-turn]=3-result.assign}
    if(result.pass)turn=1-turn;
    hand=!!result.foul;restricted=opening&&hand;opening=false;
    message=hand?result.foul+' • Bola na mão':result.pass?'Troca de jogador':'Continue jogando';
    if(result.choice){
      if(result.choice==='black'){spot(balls[8],0,-11);message='Bola 8 na saída • Escolha como continuar'}
      else message='Saída irregular • Escolha como continuar';
      mode='choice';render();
    }else if(hand&&shot.opening&&!cue().out){
      mode='choice';render();
    }else next(hand);
  }
  function place(x,z){
    if(free(balls,x,z,restricted))Object.assign(cue(),{x,z});
  }
  function key(e){
    const k=e.key.toLowerCase();
    if(k==='r'||mode==='walk')return false;
    if(e.target.matches?.('button,select,input') && panel.contains(e.target) && (k===' '||k==='enter'))return false;
    if(e.ctrlKey||e.metaKey||e.altKey)return false;
    if(!e.repeat){
      if(k==='e'||k==='escape'&&mode==='aim')interact();
      if(k===' '){unlock();shoot()}
      if(mode==='aim'&&/^[1-6]$/.test(k)){hole=+k-1;render()}
    }
    if(['a','d','s','w','shift','arrowleft','arrowright','arrowup','arrowdown'].includes(k))keys.add(k);
    return true;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(mode==='walk')return;
    e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
  },opts);
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
    if(mode==='aim')angle+=dx*(e.shiftKey ? .0003 : .004);
    if(mode==='place')place(cue().x+dx*.026,cue().z+dy*.035);
  },opts);
  canvas.addEventListener('lostpointercapture',()=>drag=null,opts);
  render();
  return {interact,key,get locked(){return mode!=='walk'},
    update(dt,camera){
      const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
      const dx=pressed('d','arrowright')-pressed('a','arrowleft'),dz=pressed('s','arrowdown')-pressed('w','arrowup');
      if(mode==='stroke'&&(swing-=dt)<=0)impact();
      if(mode==='rolling'){
        elapsed+=Math.min(.12,dt);
        while(elapsed>=1/240){
          elapsed-=1/240;
          if(!step(balls,shot,1/240,sound)){finish();break}
        }
      }
      if(mode==='walk'){
        p.x=clamp(p.x,10.55);p.z=clamp(p.z,21.55);
        for(const b of balls)if(!b.out&&p.y<1.55){
          const x=p.x-b.x,z=p.z-b.z,d=Math.hypot(x,z);
          if(d<.83){p.x=clamp(b.x+.83*(d?x/d:1),10.55);p.z=clamp(b.z+.83*(d?z/d:0),21.55)}
        }
        const button=bar.querySelector('button');
        button.textContent=nearby()?'E · Mirar na branca':'Branca a '+Math.ceil(Math.hypot(p.x-cue().x,p.z-cue().z))+' m';
      }
      if(mode==='place')place(cue().x+dx*dt*7,cue().z+dz*dt*7);
      if(mode==='aim'){
        angle+=dx*dt*(keys.has('shift') ? .074 : 1.22);
        power=Math.min(100,Math.max(1,power-dz*dt*45));
        bar.querySelector('input').value=power;
      }
      const hit=predict(balls,angle),{x,z}=cue();
      if(mode==='aim'){
        bar.querySelector('small').textContent='Arraste ou A/D • Shift: precisão • W/S: força '+Math.round(power)+'%'+(opening?' • Saída':safe?' • Defesa':' • Bola '+(called||hit.ball?.n||'—')+' → '+(hole+1));
      }
      radar(hit);
      if(mode!=='walk'){
        const a=mode==='place'?0:angle,u=Math.sin(a),v=-Math.cos(a);

        const watch=mode==='rolling'||mode==='end'||mode==='choice';
        if(watch){
          const distance=Math.max(1,1.12/camera.aspect);
          camera.position.set(0,41*distance,27*distance);camera.lookAt(0,0,4);
        }
        else{
          p.set(clamp(x-1.25*u+1.05*v,10.6),.615,clamp(z-1.25*v-1.05*u,21.6));avatar.rotation.y=Math.PI-a;
          camera.position.set(x-7*u,mode==='place'?13:4.4,z-7*v);
          camera.lookAt(x+3*u,.36,z+3*v);
        }
      }
      view.update(balls,mode==='aim',angle,hit,opening||safe?-1:hole,power,dt,mode==='place',mode==='stroke'?swing/.16:0);
    },
    dispose(){ctrl.abort();panel.remove();view.dispose();for(const m of source)m.visible=true}
  };
}
