import {countAction} from './achievements.js';
import * as T from 'three';
import {Islands,names,colors,decode,key,trace,noise,inside} from './amber.js';

export function startAmber(scene,avatar,canvas,send,editor=false){
  let world=new Islands();
  const root=new T.Group(),p=avatar?.position;
  scene.add(root);
  const pixels=new Uint8Array(16*16*4);
  for(let i=0;i<256;i++){
    const v=Math.round((i%16===0||i<16?200:222)+noise(i%16,i>>4)*32);
    pixels.set([v,v,v,255],4*i);
  }
  const map=new T.DataTexture(pixels,16,16);
  map.needsUpdate=true;
  const cube=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:1,map});
  const matrix=new T.Matrix4(),shade=new T.Color();
  let blocks;
  const lamps=Array.from({length:3},()=>{
    const lamp=new T.PointLight(0xffcc69,0,6);
    root.add(lamp);return lamp;
  });
  const sources=[];
  function lightNearby(){
    const dist=source=>source.point.distanceToSquared(p);
    sources.sort((a,b)=>dist(a)-dist(b));
    lamps.forEach((light,i)=>{
      const source=sources[i];
      if(source)light.position.copy(source.point);
      light.intensity=source?(source.n===9?24:10):0;
    });
  }
  const trim=new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:0xfffcd9}));
  const ghost=new T.Mesh(cube,new T.MeshBasicMaterial({transparent:true,opacity:.31,depthWrite:false}));
  ghost.scale.setScalar(.975);ghost.visible=false;root.add(ghost);
  trim.scale.setScalar(1.012);root.add(trim);
  function rebuild(){
    const instances=[];sources.length=0;
    const add=(x,y,z,w,h,d,color,brightness=1)=>instances.push([x,y,z,w,h,d,color,brightness]);
    for(const [k,n] of world.cells){
      const [x,y,z]=decode(k);
      if([1,-1,64,-64,4096,-4096].every(offset=>world.cells.has(k+offset)))continue;
      const r=noise(x+31*y,z);
      const shadeAbove=[1,2,3,4,5].some(h=>world.cells.has(k+h*4096));
      const light=(.78+r*.29)*(shadeAbove ? .72:1);
      if(n===1){
        add(x,y+.39,z,1,.78,1,'#986047',light);
        add(x,y+.89,z,1,.22,1,colors[n],light);
        if(!world.cells.has(k+4096)&&r>.76){
          add(x,y+1.13,z,.045,.26,.045,'#45834a');
          add(x,y+1.28,z,.21,.14,.21,r>.92?'#ff6878':r>.84?'#ffce48':'#fffbdf');
        }
      }else{
        add(x,y+.5,z,1,1,1,n===4?(noise(Math.floor(x/4),Math.floor(z/4))>.74?'#ef7756':r>.5?'#219673':'#398954'):colors[n],n>=8?2:light);
        if(n===6){
          for(const [a,b] of [[-.21,.21],[.17,-.17],[.21,.2]])
            add(x+a,y+1.01,z+b,.19,.04,.19,'#ffeb73',1.7);
        }
        if(n>=8)sources.push({point:new T.Vector3(x,y+1.3,z),n});
        if(n===9){
          add(x,y+14,z,.15,26,.15,'#ffec7b',3);
          for(let i=0;i<3;i++)add(x,y+1.4+i*.36,z,1.25-i*.23,.16,1.25-i*.23,'#fff37c',2);
        }
      }
    }
    if(blocks){root.remove(blocks);blocks.dispose()}
    blocks=new T.InstancedMesh(cube,mat,instances.length);
    instances.forEach(([x,y,z,w,h,d,color,f],i)=>{
      blocks.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
      blocks.setColorAt(i,shade.set(color).multiplyScalar(f));
    });
    root.add(blocks);
  }
  rebuild();
  const water=new T.Mesh(cube,new T.MeshStandardMaterial({color:'#1ebcc9',transparent:true,opacity:.72}));
  water.scale.set(150,.2,150);water.position.y=2.28;root.add(water);
  const clouds=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:'#fff8e6'}),72);
  for(let i=0;i<72;i++){
    const a=Math.floor(i/3)*2.4;
    clouds.setMatrixAt(i,matrix.makeScale(5+i%3,1+i%2,3).setPosition(34*Math.cos(a)+i%3*3,14+noise(i-i%3,6)*9+i%3*.4,34*Math.sin(a)));
  }
  root.add(clouds);
  function release(){
    root.removeFromParent();cube.dispose();map.dispose();mat.dispose();blocks.dispose();clouds.dispose();
    ghost.material.dispose();trim.geometry.dispose();trim.material.dispose();clouds.material.dispose();water.material.dispose();
  }
  trim.visible=false;
  if(editor)return {dispose:release};
  const ui=document.createElement('div');ui.id='amber';ui.translate=false;
  ui.innerHTML=`<style>
  body:has(#amber) :is(#hint,#mode,#score,#health,#interaction,#flashlight-hud,#open-inventory,#event-diagnostics){display:none!important}
  #amber{position:absolute;inset:0;pointer-events:none;color:white;font:600 clamp(11px,1vw,15px) system-ui;z-index:8}
  #amber :is(section,.amber-bar,.amber-tip){position:absolute;background:#092732ed;box-shadow:0 3px 12px #1234;border:1px solid #96e7dc55;padding:10px 14px;border-radius:12px}
  body:has(#amber.aerial) #crosshair,#amber.aerial .amber-bar{display:none!important}
  #amber.aerial .amber-tip{bottom:22px}
  #amber section{top:14px;left:14px;max-width:75%}#amber strong{color:#ffdb88;letter-spacing:.11em}
  #amber small{display:block;color:#a8ede0;margin-top:4px;font-size:.89em}
  #amber .amber-bar,#amber .amber-tip{bottom:14px;left:50%;transform:translateX(-50%);text-align:center;width:max-content;max-width:98%}
  #amber .amber-bar{display:block;height:auto;right:auto;line-height:1.2}
  #amber .amber-tip{bottom:139px;padding:4px 12px}
  #amber nav{display:flex;justify-content:center;gap:4px;margin:5px 0}
  #amber button{pointer-events:auto;border:2px solid transparent;background:#235065;padding:3px;width:clamp(30px,5vw,58px);font:inherit;color:white;border-radius:7px}
  #amber button.active{border-color:#ffd575;background:#765435}
  #amber i{display:block;height:19px;margin:1px 4px;border-radius:3px;box-shadow:inset 0 -5px #0003,inset 0 3px #fff4}
  </style><section><strong>ILHAS DE ÂMBAR</strong><div></div><small></small></section><div class="amber-tip"></div><div class="amber-bar"><span></span><nav></nav><small>Esquerdo · remover　 Direito · construir　 1–9 · escolher　 F · voo　 V · vista aérea</small></div>`;
  canvas.parentElement.append(ui);
  const get=q=>ui.querySelector(q),ctrl=new AbortController();
  const pendingBlocks=new Set();
  let aerial=false,flying=false,eyeHalf=.615,selected=7,ready=!send,notice='',until=0,aim,dir,held,last=0;
  const focus=new T.Vector3();
  let zoom=1;
  function notify(text){notice=text;until=performance.now()+1500}
  const buttons=names.slice(1).map((name,i)=>{
    const b=document.createElement('button');b.type='button';b.title=name;
    b.innerHTML='<i style="background:'+colors[i+1]+'"></i><b></b>';
    b.onclick=()=>{selected=i+1;b.blur();paint()};get('nav').append(b);return b;
  });
  function paint(){
    get('section div').textContent='Construção livre • '+(send?'Equipe':'Solo');
    get('section small').textContent=flying?'Voo ativo • Espaço sobe · C desce · F desliga':'F • Ativar voo para construir no alto';
    buttons.forEach((b,i)=>{b.classList.toggle('active',selected===i+1);b.lastChild.textContent=(i+1)+' · ∞'});
    get('.amber-bar span').textContent=names[selected];
  }
  paint();
  let audio;
  function chime(freq){
    if(!audio||audio.state!=='running')return;
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
    osc.type='triangle';osc.frequency.setValueAtTime(freq,t);
    osc.frequency.exponentialRampToValueAtTime(freq*.53,t+.11);
    gain.gain.setValueAtTime(.13,t);gain.gain.exponentialRampToValueAtTime(.001,t+.16);
    osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+.17);
  }
  function act(operation){
    if(aerial||!ready)return;
    if(!aim){notify('Mire em uma superfície mais próxima');return}
    if(operation==='place'){
      const reason=world.placementError(aim.prev,[p.toArray()]);
      if(reason){notify(reason);held=null;return}
    }
    until=0;
    const action={operation,item:selected,target:aim?.hit,dir};
    if(window.AudioContext){audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}
    if(send){if(operation==='place')pendingBlocks.add(aim.prev);send(action)}
    else if(world.apply(action,p.toArray(),[p.toArray()],eyeHalf)){if(operation==='place')countAction('ambar',20);rebuild();chime(operation==='mine'?180:380)}
    else notify(operation==='mine'?'A base da ilha não pode ser removida':'Mire novamente na superfície')
  }
  const opts={signal:ctrl.signal,capture:true};
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),opts);
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||![0,2].includes(e.button)||document.querySelector('dialog[open]'))return;
    if(document.pointerLockElement!==canvas){canvas.requestPointerLock()?.catch(()=>{});return}
    held=e.button?'place':'mine';last=performance.now();act(held);
  },opts);
  window.addEventListener('pointerup',()=>held=null,opts);
  document.addEventListener('pointerlockchange',()=>held=null,opts);
  canvas.addEventListener('wheel',e=>{e.preventDefault();
    if(aerial){zoom=T.MathUtils.clamp(zoom+Math.sign(e.deltaY)*.1,.55,1.55);return}
    selected=(selected+8+Math.sign(e.deltaY))%9+1;paint()},{...opts,passive:false});
  return {
    get flying(){return flying},
    get aerial(){return aerial},
    disconnect(){ready=false;held=null},
    connection(text){if(!ready)get('.amber-tip').textContent=text},
    sync(data,error){
      if(error){pendingBlocks.clear();notify(error)}
      if(data?.full)pendingBlocks.clear();
      else if(data)for(const [k,n] of data.changes)if(n&&pendingBlocks.delete(k))countAction('ambar',20);
      if(!data)return;
      if(data.full)world=new Islands();
      else if(data.changes.length)chime(data.changes[0][1]?380:180);
      ready=true;
      for(const [k,n] of data.changes)n?world.cells.set(k,n):world.cells.delete(k);
      if(data.full||data.changes.length)rebuild();
    },
    key(e){
      const k=e.key.toLowerCase();
      if(k==='v'){
        if(!e.repeat){
          aerial=!aerial;held=null;until=0;
          ui.classList.toggle('aerial',aerial);
          if(aerial){focus.set(p.x,5,p.z);zoom=1}
        }
        return true;
      }
      if(/^[1-9]$/.test(k)){selected=+k;paint();return true}
      if(k==='f'){
        if(!e.repeat&&!aerial){flying=!flying;paint()}
        return true;
      }
      return k==='r'||k==='i';
    },
    solids(boxes){
      const x=Math.round(p.x),z=Math.round(p.z),y=Math.floor(p.y);
      for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++)for(let h=y-3;h<=y+2;h++){
        if(inside(i,h,j)&&world.cells.has(key(i,h,j)))
          boxes.push(new T.Box3(new T.Vector3(i-.5,h,j-.5),new T.Vector3(i+.5,h+1,j+.5)));
      }
    },
    update(camera,half,keys,dt){
      eyeHalf=half;lightNearby();
      p.x=T.MathUtils.clamp(p.x,-24.1,24.1);p.z=T.MathUtils.clamp(p.z,-24.1,24.1);
      clouds.rotation.y=performance.now()*.000009;
      if(aerial){
        const down=(a,b)=>Number(keys.has(a)||keys.has(b));
        const dx=down('d','arrowright')-down('a','arrowleft');
        const dz=down('s','arrowdown')-down('w','arrowup');
        const step=dt*(keys.has('shift')?26:14)*zoom/(Math.hypot(8,20)*Math.max(1,Math.hypot(dx,dz)));
        focus.x=T.MathUtils.clamp(focus.x+(20*dx+8*dz)*step,-24,24);
        focus.z=T.MathUtils.clamp(focus.z+(20*dz-8*dx)*step,-24,24);
        camera.position.set(8,17,20).multiplyScalar(zoom).add(focus);
        camera.lookAt(focus);
        ghost.visible=trim.visible=false;
        get('.amber-tip').textContent='X '+Math.round(focus.x)+' · Z '+Math.round(focus.z)+'　 WASD • Mover câmera　 Rodinha • Zoom '+Math.round(100/zoom)+'%　 V • Voltar ao personagem';
        return;
      }
      dir=camera.getWorldDirection(new T.Vector3()).toArray();
      aim=trace(world.cells,camera.position.toArray(),dir);
      const reason=aim?world.placementError(aim.prev,[p.toArray()]):'';
      ghost.visible=aim?.prev!==undefined;
      if(ghost.visible){
        const [x,y,z]=decode(aim.prev);
        ghost.position.set(x,y+.5,z);
        ghost.material.color.set(reason?'#ff4646':'#52ffb2');
      }
      trim.visible=!!aim;
      if(aim){const [x,y,z]=decode(aim.hit);trim.position.set(x,y+.5,z)}
      const now=performance.now();
      if(held&&now-last>320){act(held);last=now}
      if(ready)get('.amber-tip').textContent=document.pointerLockElement!==canvas?'Clique para explorar • Esc libera o mouse':now<until?notice:aim?names[world.cells.get(aim.hit)]+' • '+(reason||'Botão direito para colocar '+names[selected]):'Aproxime-se de um bloco';
    },
    dispose(){
      ctrl.abort();audio?.close();ui.remove();release();
    }
  };
}
