import * as T from 'three';

// Render a second view of the live world, without a second game loop or WebGL context.
export function setupSceneDebug({viewport,scene,renderer,resize,release,avatar,fist}){
  const toggle=document.getElementById('debug-scene');
  const panel=document.createElement('section');
  panel.id='debug-view';panel.hidden=true;
  panel.innerHTML=`<canvas tabindex="0" aria-label="Câmera livre"></canvas>
    <svg hidden aria-hidden="true"><g><use href="#debug-world"/><use href="#debug-avatar"/></g></svg>
    <div><b>Câmera livre</b><button type="button" data-reset>Recentrar</button><button type="button" data-close aria-label="Fechar">×</button></div>
    <small></small>`;
  viewport.after(panel);
  const surface=panel.querySelector('canvas');
  let ctx;
  const svg=panel.querySelector('svg'),group=svg.firstElementChild;
  const vector=document.getElementById('vector-game-stage');
  const [world,actor]=vector.children;
  world.firstElementChild.id='debug-world';actor.id='debug-avatar';
  const cam=new T.PerspectiveCamera(55,1,.05,1000);
  cam.rotation.order='YXZ';
  const held=new Set(),motion=new T.Vector3();
  let drag,flat,reset=true,zoom=1,x=0,y=0,last=-Infinity;
  const layout=viewport.parentElement;
  function set(active){
    if(active===!panel.hidden)return;
    held.clear();drag=null;reset=true;
    panel.hidden=!active;
    layout.classList.toggle('debug-split',active);
    toggle.setAttribute('aria-pressed',String(active));
    if(active)surface.focus({preventScroll:true});
    else {surface.width=surface.height=1;toggle.blur()}
    resize();
  }
  toggle.onclick=()=>set(panel.hidden);
  window.addEventListener('keydown',e=>{
    if(toggle.hidden||e.key!=='F8'||e.repeat||document.querySelector('dialog[open]'))return;
    e.preventDefault();e.stopImmediatePropagation();set(panel.hidden);
  },true);
  panel.querySelector('[data-close]').onclick=()=>set(false);
  panel.querySelector('[data-reset]').onclick=()=>{reset=true;surface.focus()};
  window.addEventListener('pointerdown',e=>{if(document.activeElement===surface&&!panel.contains(e.target))surface.blur()},true);
  surface.onfocus=()=>{release();panel.classList.add('focused')};
  surface.onblur=()=>{held.clear();drag=null;panel.classList.remove('focused')};
  window.addEventListener('blur',()=>held.clear());
  window.addEventListener('keydown',e=>{
    if(panel.hidden||document.activeElement!==surface||e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return;
    e.stopImmediatePropagation();e.preventDefault();
    const k=e.key.toLowerCase();
    if(k==='escape')surface.blur();
    else if(k==='r')reset=true;
    else held.add(k);
  },true);
  window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()),true);
  surface.oncontextmenu=e=>e.preventDefault();
  surface.onpointerdown=e=>{
    if(!e.isPrimary)return;
    e.preventDefault();surface.focus({preventScroll:true});surface.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  surface.onlostpointercapture=()=>{drag=null};
  surface.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;
    if(flat){x-=dx/zoom;y-=dy/zoom}
    else{
      cam.rotation.y-=dx*.005;
      cam.rotation.x=T.MathUtils.clamp(cam.rotation.x-dy*.005,-1.56,1.56);
    }
  };
  surface.addEventListener('wheel',e=>{
    e.preventDefault();
    const delta=Math.sign(e.deltaY);
    if(flat)zoom=T.MathUtils.clamp(zoom*Math.exp(-delta*.16),.025,20);
    else cam.translateZ(delta*(e.shiftKey?4:1));
  },{passive:false});
  function frame(view,dt,now,is2d,showAvatar,focus){
    if(panel.hidden)return;
    const w=panel.clientWidth,h=panel.clientHeight;
    if(!w||!h)return;
    if(flat!==is2d){
      flat=is2d;reset=true;
      svg.toggleAttribute('hidden',!flat);
      panel.classList.toggle('flat',flat);
      panel.querySelector('small').textContent=flat?'Arraste para mover · Rodinha para zoom':'Arraste para olhar · WASD · Q / E · Shift';
    }
    const axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
    const speed=dt*(held.has('shift')?23:7);
    const right=axis('d','a'),forward=axis('w','s'),up=axis('e','q');
    if(flat){
      if(!world||vector.hasAttribute('hidden'))return;
      const matrix=world.transform.baseVal.numberOfItems?world.transform.baseVal.getItem(0).matrix:null;
      if(!matrix||!matrix.a||!matrix.d)return;

      if(reset){
        x=(w/2-matrix.e)/matrix.a;y=(h/2-matrix.f)/matrix.d;
        zoom=Math.abs(matrix.a)*.75;reset=false;
      }
      x+=right*speed*50/zoom;y-=forward*speed*50/zoom;
      zoom=T.MathUtils.clamp(zoom*Math.exp(up*dt*2),.025,20);
      // Cancel the play camera's projection for both live SVG layers.
      const inverse=matrix.inverse();

      group.lastElementChild.setAttribute('transform','matrix('+[inverse.a,inverse.b,inverse.c,inverse.d,inverse.e,inverse.f].join(' ')+')');
      group.setAttribute('transform','translate('+w/2+' '+h/2+') scale('+zoom+') translate('+(-x)+' '+(-y)+')');
      return;
    }
    if(reset){
      if(focus){
        cam.position.copy(focus);
        cam.position.y+=10;
        cam.position.z+=5;
        cam.lookAt(focus);
      }else{
        view.getWorldPosition(cam.position);view.getWorldQuaternion(cam.quaternion);
      }
      reset=false;
    }
    const sin=Math.sin(cam.rotation.y),cos=Math.cos(cam.rotation.y);
    motion.set(right*cos-forward*sin,up,-right*sin-forward*cos);
    cam.position.addScaledVector(motion,speed/Math.max(1,motion.length()));
    if(now-last<1000/30)return;
    last=now;
    cam.aspect=w/h;cam.updateProjectionMatrix();
    const source=renderer.domElement;
    if(surface.width!==source.width||surface.height!==source.height){
      surface.width=source.width;surface.height=source.height;
    }
    const visible=avatar.visible,hand=fist.visible;
    try{
      if(showAvatar)avatar.visible=true;
      fist.visible=false;
      renderer.render(scene,cam);
      ctx??=surface.getContext('2d',{alpha:false});
      ctx.drawImage(source,0,0);
    }finally{
      avatar.visible=visible;fist.visible=hand;
    }
  }
  return {frame,reset:()=>{reset=true},close:()=>set(false)};
}
