import {milestone} from './achievements.js';
import * as T from 'three';
import {defaults,makeAvatar,poseAvatar,locomotionPose,disposeAvatar} from './avatar.js';
import {Tennis,side,tennisScore} from './tennis.js';

function stadium(root){
  const batches=new Map(),box=new T.BoxGeometry(),round=new T.IcosahedronGeometry(.5,0),leaf=new T.OctahedronGeometry(.5),cone=new T.ConeGeometry(.5,1,8);
  const temp=new T.Object3D();
  function add(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    if(!batches.has(geo))batches.set(geo,[]);
    temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz);temp.updateMatrix();
    batches.get(geo).push([new T.Color(color),temp.matrix.clone()]);
  }
  const blue='#073354',white='#fff6d9',pink='#ff573d';
  for(let i=-39;i<=39;i++)add(box,blue,i*.15,.48,0,.016,.93,.016);
  for(let i=0;i<7;i++)add(box,blue,0,.06+i*.14,0,11.8,.019,.016);
  add(box,'#4cd3db',0,-.85,0,140,.3,140);
  add(box,'#ffe4a8',0,-.49,0,43,.67,52);
  for(let i=0;i<24;i++){
    const a=i*2.4;
    add(round,i%2?'#46a794':'#60c1a7',42*Math.cos(a),-1,42*Math.sin(a),12+i%5,6+i%8,13);
    add(box,'#fffefa',38*Math.cos(a),11+i%8,38*Math.sin(a),4+i%8,1,3);
    add(box,'#fffefa',38*Math.cos(a)+1,12+i%8,38*Math.sin(a),3,1.4,2);
  }
  const shirts=[white,pink,'#1da2bb','#692451','#ffaf26','#ffe585','#378acc'];
  for(const s of [1,-1]){
    for(let i=-5;i<=5;i++){
      const x=i*3.7,z=s*(28+Math.abs(i)%2),h=7+(i+5)%4;
      if(i%2===0){
        add(box,white,x,4.3,z,.09,8.6,.09);
        add(box,i%4?pink:'#ffb523',x+.92,8,z,1.8,1,.09,0,.12,.1);
      }else{
        add(box,'#a66039',x,h/2,z,.39,h,.39,0,0,.08);
        for(let j=0;j<9;j++){
          const a=j*2.4;
          add(leaf,j%2?'#097762':'#60ba56',x-h*.04+1.42*Math.cos(a),h+.25,z+1.42*Math.sin(a),4.5,.59,1.51,0,-a,(j%3-1)*.32);
        }
      }
    }
    for(let i=-3;i<=3;i++){
      add(box,white,16*s,3,i*5,.12,6,.12);
      add(cone,i%2?pink:'#fff4cc',16*s,6,i*5,5,1.65,5);
      add(box,i%2?pink:'#ffc331',10.82*s,1,i*5,.09,.6,3.9);
    }
    for(let r=0;r<4;r++)for(let j=-16;j<=16;j++){
      if(!j||(j*j+17*r+j*7)%11===0)continue;
      const y=1.85+r*.64,col=shirts[Math.abs(13*j+3*r)%7];
      for(const [x,z] of [[s*(12+r),j*.94],[j*.64,s*(18.5+r)]]){
        add(box,col,x,y,z,.44,.53,.43);
        add(round,j%3?'#da8d66':'#874536',x,y+.41,z,.41,.46,.42);
        add(box,j%2?white:blue,x,y+.59,z,.37,.12,.4);
      }
    }
  }
  for(const [geo,items] of batches){
    const batch=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),items.length);
    items.forEach(([color,m],i)=>{batch.setColorAt(i,color);batch.setMatrixAt(i,m)});
    root.add(batch);
  }
}

export function startTennis(scene,avatar,canvas,send){
  const root=new T.Group(),game=new Tennis(!send);
  scene.add(root);stadium(root);
  const ball=new T.Mesh(new T.SphereGeometry(.156,16,12),new T.MeshBasicMaterial({color:'#eeff31'}));
  root.add(ball);
  const disc=(r,color,opacity,inner=0)=>{
    const mesh=new T.Mesh(new T.RingGeometry(inner,r,36),new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false}));
    root.add(mesh);mesh.rotation.x=-Math.PI/2;return mesh;
  };
  const shadow=disc(.2,'#001527',.6),bounce=disc(.58,'#ffff77',.9,.5);
  const athletes=[0,1].map(i=>{
    const group=new T.Group(),color=i?'#ff573d':'#28efce';
    const model=makeAvatar({...defaults,shirt:color,pants:i?'#fffdfa':'#102855',hair:i?'curly':'short',skin:i?'#90482f':'#f4b680'});
    group.rotation.y=i?0:Math.PI;group.scale.setScalar(1.39);
    root.add(group);group.add(model);
    const arm=model.userData.limbs[0].arm;
    const racket=new T.Group();
    racket.position.y=-.24;arm.add(racket);
    const handle=new T.Mesh(new T.BoxGeometry(.052,.39,.052),new T.MeshStandardMaterial({color:'#162339'}));
    handle.position.y=-.19;racket.add(handle);
    const frame=new T.Mesh(new T.TorusGeometry(.21,.025,6,22),new T.MeshBasicMaterial({color}));
    frame.position.y=-.59;frame.scale.y=1.22;racket.add(frame);
    const strings=new T.Mesh(new T.CircleGeometry(.21,18),new T.MeshBasicMaterial({color:'#fafcff',transparent:true,opacity:.55,side:T.DoubleSide}));
    frame.add(strings);
    return {group,model,arm,racket,ring:disc(.76,color,.96,.69),stride:0,shadow:disc(.5,'#052644',.45)};
  });
  const hud=document.createElement('div');hud.id='coral';hud.translate=false;
  hud.innerHTML=`<style>
  body:has(#coral) :is(#hint,#mode,#score,#health,#interaction,#flashlight-hud,#open-inventory,#event-diagnostics){display:none!important}
  #coral{position:absolute;inset:0;pointer-events:none;z-index:8;font:600 clamp(12px,1.12vw,17px) system-ui;color:white}
  #coral .board,#coral .guide{position:absolute;border-radius:12px;background:#08233bf2;box-shadow:0 5px 16px #09233f40;overflow:hidden}
  #coral .board{left:14px;top:14px;min-width:195px}
  #coral strong{display:block;background:#ff734f;color:#151e33;padding:6px 12px;font-weight:900;letter-spacing:.09em;font-size:.83em}
  #coral .row{display:grid;grid-template-columns:1fr 32px 41px;padding:5px 12px;gap:6px;border-top:1px solid #ffffff25}
  #coral .row b{text-align:center;background:#174159;border-radius:4px}
  #coral .row b:last-child{color:#ecff77}
  #coral .guide{bottom:14px;left:50%;transform:translateX(-50%);text-align:center;width:max-content;max-width:96%;padding:8px 16px}
  #coral small{display:block;color:#b0ede6;font-size:.82em;margin-top:3px}
  #coral button{pointer-events:auto;background:#ff7654;color:#121e39;margin:4px 6px;padding:6px 14px}
  @media(max-width:700px){#coral .board{min-width:140px;top:4px;left:4px}#coral .row{padding:2px 5px;grid-template-columns:1fr 20px 22px}#coral .guide{max-width:50%;bottom:6px;padding:4px}}
  </style><div class="board"><strong>COPA CORAL</strong><div class="row"></div><div class="row"></div></div>
  <div class="guide"><div class="info"></div><small>WASD · mover e mirar　 Espaço · sacar / rebater　 E · lob</small><button hidden></button></div>`;
  canvas.parentElement.append(hud);
  const rows=hud.querySelectorAll('.row'),info=hud.querySelector('.info'),button=hud.querySelector('button');
  const ctrl=new AbortController(),opts={signal:ctrl.signal,capture:true},held=new Set();
  let state=game.s,seat=0,ready=!send,notice='Conectando…',timer=0,last='',carry=0,serial=0,ctx,initial=true;
  function tone(hz){
    if(!ctx)return;
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
    osc.type='triangle';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*.4,t+.09);
    gain.gain.setValueAtTime(.22,t);gain.gain.exponentialRampToValueAtTime(.001,t+.12);
    osc.connect(gain).connect(ctx.destination);osc.start();osc.stop(t+.13);
  }
  let padKeys='';
  function transmit(again=false){
    const has=(...codes)=>Number(codes.some(k=>held.has(k)||(k.length===1&&padKeys.includes(k))));
    const data={x:has('d','arrowright')-has('a','arrowleft'),z:has('s','arrowdown')-has('w','arrowup'),
      hit:!!has(' ','mouse'),lob:!!has('e'),again};
    if(!ready)return;
    if(send)send(data);else game.input(0,data);
    timer=0;
  }
  function press(k){
    if(window.AudioContext){ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume()}
    held.add(k);transmit();
  }
  function clear(){held.clear();padKeys='';transmit()}
  window.addEventListener('keyup',e=>{if(held.delete(e.key.toLowerCase()))transmit()},opts);
  window.addEventListener('blur',clear,opts);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button===0){e.stopImmediatePropagation();press('mouse')}
  },opts);
  window.addEventListener('pointerup',()=>{if(held.delete('mouse'))transmit()},opts);
  button.onclick=()=>{button.blur();if(!ready)document.getElementById('open-game-exit').click();else transmit(true)};
  function paint(s){
    const names=send?['Jogador 1','Jogador 2']:['Você','CPU'];
    const label=i=>i===seat?'Você':names[i];
    const done=s.phase==='end';
    const text=!ready?notice:done?(s.winner===seat?'Você venceu!':names[s.winner]+' venceu!'):
      s.phase==='point'?s.reason+' · '+label(s.winner):
      s.phase==='serve'?(s.server===seat?'Seu saque • Pressione Espaço':names[s.server]+' vai sacar'):
      s.turn===seat?'Aproxime-se da bola e segure Espaço':'Troca de bolas · '+s.rally;
    const id=[text,...s.games,...s.points,s.server,seat,s.tie,ready].join('|');
    if(id===last)return;
    last=id;info.textContent=text;
    hud.querySelector('strong').textContent='COPA CORAL  /  '+(s.tie?'TIE-BREAK':'3 GAMES');
    rows.forEach((row,index)=>{
      const i=index?1-seat:seat;
      row.innerHTML='<span style="color:'+(i?'#ff987b':'#67ffde')+'">'+(i===s.server?'● ':'')+label(i)+'</span><b>'+s.games[i]+'</b><b>'+(done?'–':tennisScore(s,i))+'</b>';
    });
    button.hidden=ready&&!done;button.textContent=ready?'Revanche':'Abrir convite';
  }
  return {
    pad(frame){
      const keys=frame?(frame.x<-.25?'a':frame.x>.25?'d':'')+(frame.y<-.25?'w':frame.y>.25?'s':'')+
        (frame.held.attack||frame.held.jump?' ':'')+(frame.held.interact?'e':''):'';
      if(keys!==padKeys){padKeys=keys;transmit()}
      if(frame?.touch)hud.querySelector('small').textContent='Analógico · mover　 Ataque · rebater　 Interagir · lob';
    },
    key(e){
      const k=e.key.toLowerCase();
      if(!['w','a','s','d','arrowup','arrowdown','arrowright','arrowleft',' ','e','r','f','i'].includes(k))return false;
      if(!e.repeat)press(k);return true;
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
      if(ready)milestone('tenis',state.points[seat]>0||state.games[seat]>0,state.phase==='end'&&state.winner===seat);
      const s=state,sign=side(seat),blend=initial||!send?1:1-Math.exp(-24*dt);
      initial=false;
      if(serial!==s.serial){serial=s.serial;tone(s.rally===1?470:350)}
      athletes.forEach(({group,model,arm,ring,shadow},i)=>{
        const p=s.players[i],d=Math.hypot(p.x-group.position.x,p.z-group.position.z);
        group.position.lerp(new T.Vector3(p.x,.86,p.z),blend);
        const {x,z}=group.position;
        ring.position.set(x,.035,z);shadow.position.set(x,.026,z);
        athletes[i].stride+=Math.min(.5,d*blend);
        const swing=Math.sin(Math.PI*p.swing/.38);
        poseAvatar(model,{...(d>.01?locomotionPose(athletes[i].stride,true):{}),lean:.09,action:{turn:.52*swing}});
        arm.rotation.set(-.74-1.7*swing,.25,.92-.43*swing);
      });
      const b=s.ball;
      ball.position.lerp(new T.Vector3(b.x+(s.phase==='serve'?side(s.server)*.65:0),b.y,b.z),blend);
      shadow.position.set(ball.position.x,.045,ball.position.z);
      bounce.visible=!!s.landing;
      if(s.landing)bounce.position.set(s.landing.x,.033,s.landing.z);
      const offset=athletes[seat].group.position.x*.36;
      const extra=Math.max(0,1.4/camera.aspect-1);
      const retreat=Math.max(0,sign*athletes[seat].group.position.z-13)*.84;
      camera.position.set(offset,12+extra*8,sign*(25+retreat+extra*6));
      camera.lookAt(offset*.65,1,sign*(5.4+retreat*.7));
      paint(s);
    },
    dispose(){
      ctrl.abort();hud.remove();ctx?.close();root.removeFromParent();avatar.visible=true;
      for(const {model,racket} of athletes){root.add(racket);disposeAvatar(model)}
      root.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});
    }
  };
}
