import * as T from 'three';
import {defaults,makeAvatar,poseAvatar,locomotionPose,disposeAvatar} from './avatar.js';
import {Basketball,hoop,arc,distance,shotWindow} from './basketball.js';
import {teamSport} from './team-sport.js';

const teams=['Maré','Sol'],kits=['#00dace','#ffb708'];
function rooftop(root){
  const cube=new T.BoxGeometry(),head=new T.IcosahedronGeometry(.5,1),matrix=new T.Matrix4(),parts=new Map();
  function add(x,y,z,w,h,d,color,geo=cube){
    if(!parts.has(geo))parts.set(geo,[]);
    parts.get(geo).push([matrix.makeScale(w,h,d).setPosition(x,y,z).clone(),new T.Color(color)]);
  }
  const pink='#ff6192',teal='#59fff1',navy='#171932',white='#fff6da';
  for(let i=-12;i<=12;i++){
    const h=12+Math.abs((i*23+17)%10);
    const z=-15-Math.abs(i*11%7);
    add(i*2.55,h/2-7,z,2.45,h,4,i%2?'#474375':'#554480');
    add(i*2.55,h-7,z,2.52,.16,4.1,navy);
    for(let j=-4;j<h-8;j++)for(const dx of [-.75,0,.75]){
      if((i+j+dx*4)%3)add(i*2.55+dx,j,z+2.02,.48,.4,.04,(i*j)%2?'#ffcb76':'#ae97ed');
    }
    if(i%3===0)add(i*2.55,h-6,z,.08,2,.08,navy);
  }
  for(const side of [-1,1]){
    if(side===1)for(let i=-8;i<=8;i++){
      add(i*1.28,1,-8,.075,2,.08,navy);
      if(i%2===0&&i!==0){
        add(i*1.28,2.24,-8,.09,4.48,.09,navy);
        add(i*1.28,4.12,-8,1.45,.68,.17,navy);
        for(let j=-1;j<=1;j++)add(i*1.28+j*.43,4.13,-7.9,.35,.46,.1,white);
      }
    }
    if(side===1)for(let i=0;i<4;i++)add(0,.36+i*.5,-8,21,.048,.05,i===3?pink:navy);
    for(let i=-7;i<=7;i++){
      const col=[pink,'#f6b94b',teal,white,'#aa72fe'][Math.abs(i)%5];
      const x=side*(9+Math.sin(i*8)*.31),z=i*.85,y=Math.abs(i)<=2?.55:.09;
      add(x,y+.42,z,.46,.78,.43,col);
      add(x,y+1.04,z,.48,.48,.48,i%2?'#ce7f55':'#ffbb78',head);
      add(x,y+1.19,z,.48,.18,.47,i%3?navy:col);
      for(const d of [-1,1])add(x,y+.6,z+d*.28,.18,.57,.14,col);
    }
    for(const j of [-1,1]){
      const x=side*8,z=j*6.25;
      add(x,.24,z,1.04,.46,1.04,navy);
      for(let i=0;i<6;i++){
        const a=i*2.4;
        add(x+.39*Math.cos(a),.77+i*.085,z+.31*Math.sin(a),.6,1.22,.62,i%2?'#258979':'#58c881',head);
      }
    }
    for(let j=0;j<6;j++){
      add(side*(13+j*1.8),1,-9+j*2.5,3,10+j,4,'#65558d');
      add(side*7.93,.04,-4.95+j*1.97,.14,.03,1.65,j%2?teal:pink);
    }
  }
  for(const [geometry,list] of parts){
    const group=new T.InstancedMesh(geometry,new T.MeshStandardMaterial(),list.length);
    list.forEach(([m,c],i)=>{group.setMatrixAt(i,m);group.setColorAt(i,c)});
    root.add(group);
  }
}
function disc(root,x,y,z,r,inner,color,alpha=1,start=0,length=Math.PI*2){
  const m=new T.Mesh(new T.RingGeometry(inner,r,96,1,start,length),
    new T.MeshBasicMaterial({color,opacity:alpha,transparent:alpha<1,depthWrite:alpha===1}));
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);root.add(m);return m;
}
function buildCourt(root){
  const white='#fff6d9';
  disc(root,0,.039,hoop.z,arc,0,'#555bc1',1,Math.PI,Math.PI);
  disc(root,0,.064,hoop.z,arc,arc-.078,white,1,Math.PI,Math.PI);
  disc(root,0,.064,.3,1.8,1.74,white);
  disc(root,0,.064,hoop.z,1.3,1.24,white,1,Math.PI,Math.PI);
  const rim=new T.Mesh(new T.TorusGeometry(.4,.049,10,48),new T.MeshBasicMaterial({color:'#ff4a16'}));
  rim.rotation.x=Math.PI/2;rim.position.copy(hoop);root.add(rim);
  const net=new T.Mesh(new T.CylinderGeometry(.4,.23,.54,12,3,true),new T.MeshBasicMaterial({color:white,wireframe:true}));
  net.position.set(0,2.77,hoop.z);root.add(net);
  const brace=new T.Mesh(new T.BoxGeometry(.18,.08,.38),rim.material);
  brace.position.set(0,3.05,-4.45);root.add(brace);
  const strip=new T.Mesh(new T.BoxGeometry(2.36,.064,.15),new T.MeshBasicMaterial({color:'#ffb832'}));
  strip.position.set(0,4.29,-4.66);root.add(strip);
  for(const x of [-arc,arc]){
    const line=new T.Mesh(new T.BoxGeometry(.078,.012,1.6),new T.MeshBasicMaterial({color:white}));
    line.position.set(x,.06,-4.7);root.add(line);
  }
}
export function startBasketball(scene,avatar,canvas,send){
  const game=new Basketball(!send),root=new T.Group();
  scene.add(root);rooftop(root);buildCourt(root);
  const ball=new T.Mesh(new T.SphereGeometry(.215,22,14),new T.MeshStandardMaterial({color:'#ff7916',emissive:'#662009'}));
  root.add(ball);
  const seam=new T.TorusGeometry(.215,.011,6,26),black=new T.MeshBasicMaterial({color:'#41203c'});
  for(let i=0;i<3;i++){
    const line=new T.Mesh(seam,black);line.rotation.set(i===1?Math.PI/2:0,i===2?Math.PI/2:0,0);ball.add(line);
  }
  const shadow=disc(root,0,.079,0,.22,0,'#161239',.62);
  const athletes=game.s.players.map(({id,t,role})=>{
    const group=new T.Group();
    const model=makeAvatar({...defaults,shirt:kits[t],pants:t?'#762252':'#103765',shoes:'#fffcf4',
      hair:role===1?'curly':'short',hairColor:id%3?'#281937':'#65342b',skin:['#edaa71','#975132','#cb744a'][id%3]});
    group.scale.setScalar(1.29);group.add(model);root.add(group);
    const pointer=new T.Mesh(new T.ConeGeometry(.17,.3,5),new T.MeshBasicMaterial({color:'#fffbd4'}));
    pointer.rotation.x=Math.PI;root.add(pointer);
    return {model,group,pointer,ring:disc(root,0,.078,0,.59,.51,kits[t]),shade:disc(root,0,.071,0,.42,0,'#17133a',.43),stride:0};
  });
  const hud=document.createElement('div');hud.id='roof21';hud.translate=false;
  hud.innerHTML=`<style>
  body:has(#roof21) :is(#hint,#mode,#score,#health,#interaction,#flashlight-hud,#open-inventory,#event-diagnostics){display:none!important}
  #roof21{position:absolute;inset:0;pointer-events:none;z-index:8;color:white;font:700 clamp(11px,1.12vw,17px) system-ui}
  #roof21 .board,#roof21 .guide,#roof21 .banner{position:absolute;left:50%;transform:translateX(-50%);text-align:center;box-shadow:0 4px 18px #12133255;background:#12132ff5;border-radius:10px;width:max-content;max-width:96%}
  #roof21 .board{top:12px;left:12px;transform:none;display:flex;align-items:center;overflow:hidden;font-variant-numeric:tabular-nums}
  #roof21 b{padding:10px 16px;color:#13142c}
  #roof21 strong{padding:0 14px;font-size:1.4em}
  #roof21 .clock{display:grid;font-size:.92em;min-width:56px}
  #roof21 .clock em{font-style:normal;font-size:.84em;color:#ff9781}
  #roof21 .guide{bottom:12px;padding:8px 14px}
  #roof21 small{display:block;color:#e0daf5;margin-top:4px}
  #roof21 .banner{top:29%;padding:9px 18px;font-size:1.24em}
  #roof21 button{pointer-events:auto;background:#ffd943;color:#151735;margin-left:10px}
  #roof21 .meter{position:relative;background:#7d557c;width:200px;max-width:100%;height:10px;margin:6px auto 2px;border-radius:7px}
  #roof21 .meter i{position:absolute;background:#56ebae;height:100%;left:41%;width:31%}
  #roof21 .meter u{position:absolute;background:white;top:-3px;left:0;width:4px;height:16px;border-radius:2px;box-shadow:0 0 4px black}
  #roof21 [hidden]{display:none!important}
  @media(max-width:700px){#roof21 .board{top:4px}#roof21 b{padding:6px}#roof21 strong{padding:0 7px}#roof21 .guide{max-width:52%;bottom:4px}}
  </style><div class="board"><b></b><strong></strong><div class="clock"><time></time><em></em></div><strong></strong><b></b></div>
  <div class="banner"><span></span><button hidden></button></div>
  <div class="guide"><span></span><div class="meter"><i></i><u></u></div><small>WASD · mover　 Shift · correr　 Espaço · arremessar / defender　 E · passe　 Q · trocar</small></div>`;
  canvas.parentElement.append(hud);
  const get=q=>hud.querySelector(q),labels=hud.querySelectorAll('b'),scores=hud.querySelectorAll('strong');
  const session=teamSport(game,avatar,canvas,send,hud,'Ataque · arremessar ou defender　 Interagir · passe　 Pular · trocar');
  let phase='',serial=0;
  function paint(s,seat,ready,notice){
    const secs=Math.ceil(s.left),done=s.phase==='end',own=s.team===seat;
    get('time').textContent=s.extra?'PRORR.':Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
    get('em').textContent='Posse '+Math.ceil(s.clock);
    for(let i=0;i<2;i++){
      const t=i?1-seat:seat;
      labels[i].textContent=teams[t].toUpperCase();labels[i].style.background=kits[t];scores[i].textContent=s.scores[t];
    }
    const info=!ready?notice:done?(s.scores[seat]>s.scores[1-seat]?'Vitória!':'Derrota'):
      s.phase==='check'?(s.notice||'Bola com '+teams[s.team])+' · '+Math.ceil(s.timer):s.phase==='point'?teams[s.team]+' • '+s.notice:'';
    get('.banner').hidden=!info;get('.banner span').textContent=info;
    get('button').hidden=ready&&!done;get('button').textContent=ready?'Revanche':'Abrir convite';
    const shooting=own&&s.phase==='play'&&s.owner>=0&&!s.clear;
    get('.meter').hidden=!shooting;
    if(shooting){
      const tolerance=shotWindow(s,s.players[s.owner]);
      get('.meter i').style.left=(.65-tolerance)/1.15*100+'%';
      get('.meter i').style.width=2*tolerance/1.15*100+'%';
    }
    get('.meter u').style.left=Math.min(100,s.charge/1.15*100)+'%';
    get('.guide span').textContent='Você • '+teams[seat]+'　'+(!ready||s.phase!=='play'?'Primeiro a 21 pontos':
      s.owner<0?s.notice||'Bola em jogo':!own?'Defenda • Espaço para roubar ou dar um toco':
      s.clear?'Leve a bola para fora do arco':(distance(s.players[s.owner],hoop)>=arc?'2 pontos':'1 ponto')+' • Segure e solte no verde');
  }
  return {
    ...session,
    update(dt,camera){
      const {s,seat,ready,notice,blend}=session.frame(dt);
      if(s.serial!==serial){serial=s.serial;session.tone(250,.13)}
      if(s.phase!==phase){
        phase=s.phase;
        if(phase==='point'||phase==='end')session.tone(1030,.49);
      }
      athletes.forEach((a,i)=>{
        const p=s.players[i],{group,model,pointer,ring,shade}=a;
        const d=distance(p,group.position),jump=.53*Math.sin(Math.PI*p.jump/.55);
        group.position.lerp(new T.Vector3(p.x,.85+jump,p.z),blend);
        group.rotation.y=p.yaw;
        const {x,z}=group.position;
        pointer.position.set(x,2.08+jump,z);pointer.visible=s.active[seat]===i;
        ring.position.set(x,.078,z);ring.visible=s.active[p.t]===i;
        shade.position.set(x,.071,z);
        a.stride+=Math.min(.4,d*blend);
        poseAvatar(model,d>.005?locomotionPose(a.stride,true):{});
        if(p.jump>0||(s.owner===i&&s.charge)){
          for(const {arm} of model.userData.limbs)arm.rotation.x=-2.54;
        }else if(s.owner===i)model.userData.limbs[1].arm.rotation.x=-.45-s.ball.y*.48;
      });
      ball.rotation.x+=dt*6;
      ball.position.lerp(new T.Vector3(s.ball.x,s.ball.y,s.ball.z),blend);
      shadow.position.set(ball.position.x,.078,ball.position.z);
      const extra=Math.max(0,1.58/camera.aspect-1),x=ball.position.x*.17;
      camera.position.set(x,8.8+extra*8,13.45+extra*10);
      camera.lookAt(x,.84,.82);
      paint(s,seat,ready,notice);
    },
    dispose(){
      session.dispose();root.removeFromParent();
      for(const {model} of athletes)disposeAvatar(model);
      root.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});
    }
  };
}
