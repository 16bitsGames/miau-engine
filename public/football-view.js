import * as T from 'three';
import {defaults,makeAvatar,poseAvatar,locomotionPose,actionPose,disposeAvatar} from './avatar.js';
import {Football} from './football.js';
const teams=['Azul','Coral'],kits=['#0959ff','#fa303e'],markers=['#47edff','#ff9166'];
function stadium(root){
  const box=new T.BoxGeometry(),head=new T.IcosahedronGeometry(.5,0);
  const batches=new Map(),matrix=new T.Matrix4();
  function part(x,y,z,w,h,d,color,geometry=box){
    if(!batches.has(geometry))batches.set(geometry,[]);
    batches.get(geometry).push([matrix.makeScale(w,h,d).setPosition(x,y,z).clone(),new T.Color(color)]);
  }
  const dark='#17243e',white='#fffde5';
  for(const side of [-1,1]){
    const fan=side===-1?'#2791fa':'#ff5950';
    for(let r=0;r<5;r++){
      for(let i=-27;i<=27;i++){
        if(i%9===0)continue;
        const y=1.45+.68*r;
        const colors=[fan,white,fan,'#ffca52','#25c7ab',fan,'#864a9d'];
        const person=(x,z,col)=>{
          part(x,y,z,.47,.53,.41,col);
          part(x,y+.42,z,.41,.47,.42,i%3?'#ecaa73':'#93513a',head);
          part(x,y+.59,z,.42,.14,.41,(i+r)%5?dark:white);
        };
        person(i*.73,side*(12+r),colors[Math.abs(i*5+r*3)%7]);
        if(Math.abs(i)<16)person(side*(21+r),i*.72,colors[Math.abs(i*3+r*5)%7]);
      }
    }
    for(let i=-5;i<=5;i++){
      const x=i*3.3;
      part(x,.51,side*10.09,3.22,.65,.04,i%2?'#102749':fan);
      for(let j=-1;j<=1;j++)part(x+j*.6,.52,side*10.05,.4,.11,.04,i%2?'#6ff8ce':white);
      part(x,5.12,side*17,.08,3,.08,white);
      part(x+.65,6.22,side*17,1.26,.74,.1,i%2?white:fan);
    }
    for(const end of [-1,1]){
      const x=19.5*end,z=13.2*side;
      part(x,4.7,z,.24,9.4,.24,dark);
      part(x,9.4,z,3.4,1.75,.44,dark);
      for(let i=-2;i<=2;i++)for(const y of [9,9.72])part(x+i*.63,y,z-side*.25,.52,.58,.16,white);
      part(end*18,.75,side*10,.065,1.5,.065,white);
      part(end*18+.25,1.31,side*10,.5,.38,.05,'#ffdc3d');
    }
    for(let i=-10;i<=10;i++){
      const h=7+Math.abs((i*137)%13),x=i*4,z=side*(33+i%3);
      part(x,h/2,z,3.9,h,5,i%2?'#544987':'#34527c');
      for(let j=3;j<h;j+=1.7)part(x,j,z-side*2.53,3,.44,.1,(i+j)%2>0?'#ffca70':'#8ea6d9');
    }
    for(let i=0;i<=20;i++){
      part(19.42*side,1.18,-3+i*.3,.035,2.36,.023,white);
      part(18.71*side,2.36,-3+i*.3,1.42,.02,.02,white);
    }
    for(let i=0;i<9;i++){
      part(side*19.42,i*.29,0,.025,.025,6,white);
      for(const end of [-3,3])part(side*18.71,i*.29,end,1.42,.024,.024,white);
    }
  }
  for(const [geo,list] of batches){
    const batch=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),list.length);
    list.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c)});
    root.add(batch);
  }
}

export function startFootball(scene,avatar,canvas,send){
  const root=new T.Group(),game=new Football(!send);
  scene.add(root);stadium(root);
  function ring(r,inner,color,opacity=1){
    const obj=new T.Mesh(new T.RingGeometry(inner,r,52),new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1}));
    obj.rotation.x=-Math.PI/2;obj.position.y=.045;root.add(obj);return obj;
  }
  ring(3.3,3.19,'#ffffed');ring(.16,0,'#ffffed');
  const ball=new T.Mesh(new T.IcosahedronGeometry(.245,1),new T.MeshStandardMaterial({color:'#ffffff'}));
  root.add(ball);
  const patch=new T.CircleGeometry(.084,5),ink=new T.MeshBasicMaterial({color:'#10203c'});
  const corners=new T.IcosahedronGeometry(1,0);
  const seen=new Set();
  for(let i=0;i<corners.attributes.position.count;i++){
    const v=new T.Vector3().fromBufferAttribute(corners.attributes.position,i);
    const key=v.toArray().join(',');
    if(seen.has(key))continue;
    seen.add(key);
    const face=new T.Mesh(patch,ink);
    face.position.copy(v).multiplyScalar(.246);face.lookAt(v);ball.add(face);
  }
  corners.dispose();
  const confetti=new T.InstancedMesh(new T.BoxGeometry(.16,.28,.035),new T.MeshBasicMaterial(),180);
  const flake=new T.Object3D();
  for(let i=0;i<confetti.count;i++)confetti.setColorAt(i,new T.Color(['#ffcc00','#ff3561','#10e4ff','#ffffff'][i%4]));
  confetti.frustumCulled=false;root.add(confetti);
  const ballShadow=ring(.25,0,'#00272b',.45);
  const athletes=game.s.players.map(({id,t,role})=>{
    const group=new T.Group();
    const model=makeAvatar({...defaults,shirt:role?kits[t]:t?'#e43cbb':'#ffb516',pants:role?(t?'#252143':'#f5fbff'):'#29283e',
      skin:['#d98b54','#884028','#efaf73','#b66a40'][id%4],hairColor:id%4?'#27203b':'#f2bd4e',hair:role===2?'curly':'short'});
    group.scale.setScalar(1.3);group.add(model);root.add(group);
    const badge=new T.Mesh(new T.ConeGeometry(.22,.41,4),new T.MeshBasicMaterial({color:'#fff04e'}));
    badge.rotation.x=Math.PI;root.add(badge);
    return {group,model,badge,ring:ring(.66,.545,markers[t]),shadow:ring(.43,0,'#05372a',.36),stride:0};
  });
  const hud=document.createElement('div');hud.id='horizon';hud.translate=false;
  hud.innerHTML=`<style>
  body:has(#horizon) :is(#hint,#mode,#score,#health,#interaction,#flashlight-hud,#open-inventory,#event-diagnostics){display:none!important}
  #horizon{position:absolute;inset:0;pointer-events:none;z-index:8;color:white;font:700 clamp(11px,1.2vw,17px) system-ui}
  #horizon .board,#horizon .guide,#horizon .banner{position:absolute;left:50%;transform:translateX(-50%);text-align:center;box-shadow:0 4px 20px #07153f55;background:#0e1b37ed;border-radius:12px;width:max-content;max-width:95%}
  #horizon .board{top:12px;display:flex;align-items:center;overflow:hidden;font-variant-numeric:tabular-nums}
  #horizon .board b{padding:9px 18px;background:#154cce}
  #horizon .board b:last-child{background:#c32240}
  #horizon .board strong{padding:0 12px;font-size:1.3em}
  #horizon .board time{color:#fff278}
  #horizon .guide{bottom:12px;padding:7px 14px}
  #horizon small{display:block;color:#c2d6ec;margin-top:3px}
  #horizon .banner{top:27%;padding:10px 20px;font-size:1.35em}
  #horizon button{pointer-events:auto;background:#ffeb64;color:#111e3c;margin-left:12px}
  #horizon [hidden]{display:none!important}
  @media(max-width:700px){#horizon .board b{padding:6px 10px}#horizon .guide{max-width:54%;bottom:5px}}
  </style><div class="board"><b></b><strong></strong><time></time><strong></strong><b></b></div>
  <div class="banner"><span></span><button hidden></button></div>
  <div class="guide"><span></span><small>WASD · mover e mirar　 Shift · correr　 Espaço · chute / desarme　 E · passe　 Q · trocar</small></div>`;
  canvas.parentElement.append(hud);
  const get=q=>hud.querySelector(q),banner=get('.banner'),btn=get('button');
  const labels=hud.querySelectorAll('b'),scores=hud.querySelectorAll('strong');
  let state=game.s,seat=0,ready=!send,notice='Conectando…',initial=true,carry=0,timer=0,serial=0,phase='',ctx;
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
  function paint(s){
    const n=Math.ceil(s.left),done=s.phase==='end';
    get('time').textContent=s.extra?'GOL DE OURO':Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
    for(let i=0;i<2;i++){
      const t=i?1-seat:seat;
      labels[i].textContent=teams[t].toUpperCase();labels[i].style.background=t?'#c32240':'#154cce';
      scores[i].textContent=s.scores[t];
    }
    const info=!ready?notice:done?(s.scores[seat]>s.scores[1-seat]?'Vitória!':'Derrota'):
      s.phase==='goal'?'GOL • '+teams[s.scorer]:s.phase==='kickoff'?'Saída • '+teams[s.players[s.owner].t]+' · '+Math.ceil(s.timer):'';
    banner.hidden=!info;get('.banner span').textContent=info;
    btn.hidden=ready&&!done;btn.textContent=ready?'Revanche':'Abrir convite';
    get('.guide span').textContent='Você • '+teams[seat]+'　→　'+(s.owner===s.active[seat]?'Com a bola · W/S para mirar nos cantos':s.owner<0?'Bola livre':s.players[s.owner].t===seat?'Apoie o ataque':'Recupere a bola');
  }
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
      if(frame?.touch)get('small').textContent='Ataque · chute　 Interagir · passe　 Pular · trocar';
    },
    connection(text){if(!ready&&!/jogador/.test(text))notice=text},
    sync(data){
      if(!send)return;
      if(!data){ready=false;clear();return}
      if(!ready||seat!==data.seat)initial=true;
      ready=data.ready;seat=data.seat;state=data.state;
      if(!ready){notice='Aguardando o segundo jogador';held.clear()}
    },
    update(dt,camera){
      avatar.visible=false;
      if(send){timer+=dt;if(timer>.16)transmit()}
      else{
        carry+=dt;
        while(carry>=1/120){game.step(1/120);carry-=1/120}
        state=game.s;
      }
      const s=state,dir=seat?-1:1,blend=initial||!send?1:1-Math.exp(-26*dt);
      initial=false;
      if(serial!==s.serial){serial=s.serial;tone(205,.13)}
      if(phase!==s.phase){phase=s.phase;if(phase==='goal'||phase==='end')tone(1340,.65)}
      confetti.visible=s.phase==='goal'||s.phase==='end';
      if(confetti.visible){
        const t=performance.now()/1000;
        for(let i=0;i<confetti.count;i++){
          flake.position.set(18*Math.sin(i*5.2)+Math.sin(t+i),(10+i*2.38-t*(3+i%4))%10+10,9*Math.cos(i*.73));
          flake.position.y%=10;
          flake.rotation.set(t+i,t*2-i,t*4+i);flake.updateMatrix();
          confetti.setMatrixAt(i,flake.matrix);
        }
        confetti.instanceMatrix.needsUpdate=true;
      }
      athletes.forEach((a,i)=>{
        const {group,model,badge,ring,shadow}=a,p=s.players[i];
        const distance=Math.hypot(p.x-group.position.x,p.z-group.position.z);
        const celebrate=confetti.visible&&p.t===(s.phase==='goal'?s.scorer:Number(s.scores[1]>s.scores[0]));
        group.position.lerp(new T.Vector3(p.x,.845+(celebrate ? .48*Math.abs(Math.sin(performance.now()*.008+i)):0),p.z),blend);
        group.rotation.y=Math.atan2(p.dx,p.dz);
        const {x,z}=group.position;
        ring.position.set(x,.067,z);shadow.position.set(x,.056,z);
        ring.visible=s.active[p.t]===i;
        badge.visible=s.active[seat]===i;badge.position.set(x,2.13,z);
        a.stride+=Math.min(.45,distance*blend);
        poseAvatar(model,{...(distance>.005?locomotionPose(a.stride,true):{}),...(p.kick>0?actionPose('kick',.76-p.kick):{})});
      });
      ball.rotation.x+=(s.ball.z-ball.position.z)*blend*3;
      ball.rotation.z-=(s.ball.x-ball.position.x)*blend*3;
      ball.position.lerp(new T.Vector3(s.ball.x,s.ball.y+.05,s.ball.z),blend);
      ballShadow.position.set(ball.position.x,.069,ball.position.z);
      const extra=Math.max(0,1.5/camera.aspect-1);
      const center=ball.position.x*.45;
      camera.position.set(center,21+extra*16,dir*(19+extra*15));
      camera.lookAt(center,0,dir*1.7+ball.position.z*.22);
      paint(s);
    },
    dispose(){
      ctrl.abort();hud.remove();ctx?.close();root.removeFromParent();avatar.visible=true;
      for(const {model} of athletes)disposeAvatar(model);
      root.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});
    }
  };
}
