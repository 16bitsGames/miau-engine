import * as T from 'three';
import {pockets} from './pool-physics.js';
import {tint} from './sinuca.js';

function painted(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}
function ballSkin(n){
  return painted(512,256,c=>{
    c.fillStyle=n>8?'#fff5dc':tint(n);c.fillRect(0,0,512,256);
    c.fillStyle=tint(n);c.fillRect(0,81,512,94);
    for(const x of [128,384]){
      c.beginPath();c.arc(x,128,n?34:5,0,Math.PI*2);c.fillStyle=n?'#fff9ea':'#e04635';c.fill();
      if(n){c.fillStyle='#100f23';c.font='bold 48px Arial';c.textAlign='center';c.fillText(n,x,145)}
    }
  });
}
export function poolView(scene){
  const root=new T.Group();scene.add(root);
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,48,32);
  const bright=color=>new T.MeshBasicMaterial({color});
  function mesh(g,m,x,y,z,parent=root){
    const a=new T.Mesh(g,m);a.position.set(x,y,z);parent.add(a);return a;
  }
  function box(x,y,z,w,h,d,color){
    const a=mesh(cube,bright(color),x,y,z);a.scale.set(w,h,d);return a;
  }
  const gold='#ffd491',cyan='#66ffea',ink='#15152b';
  // A midnight billiards hall with illuminated art deco wall panels.
  for(const s of [-1,1]){
    for(let i=-6;i<=6;i++){
      const z=i*6;
      box(s*27,5,z,1,22,5.94,i%2?'#241a38':'#211831');
      box(s*26.46,5,z-2.8,.1,19,.06,'#b37a58');
      for(const y of [1,11])box(s*26.4,y,z,.1,.05,6,gold);
      for(const k of [-1,1])box(s*26.3,6,z+k, .1,6,.08,i%2?cyan:'#ff8270').rotation.x=k*.26;
    }
    box(0,6,s*36,54,26,.6,ink);
    for(const y of [1,1.3,10,10.3])box(0,y,s*35.5,54,.07,.1,gold);
    for(let i=-4;i<=4;i++)if(Math.abs(i)>1)for(let j=-2;j<=2;j++)
      box(i*5+j*.68,5.6,s*35,.12,7-1.5*Math.abs(j),.1,j?gold:cyan);
    const sign=painted(1024,384,c=>{
      c.textAlign='center';c.shadowBlur=22;c.shadowColor='#04ffe0';c.fillStyle='#81ffeb';
      c.font='900 154px Georgia';c.fillText('AURORA',512,206);
      c.fillStyle=gold;c.font='bold 44px Arial';c.fillText('✦    B I L L I A R D S    •    0 8    ✦',512,290);
    });
    mesh(new T.PlaneGeometry(18,6.75),new T.MeshBasicMaterial({map:sign,transparent:true}),0,5.9,s*35).rotation.y=s>0?Math.PI:0;
    for(const z of [-19,-7,7,19]){
      const x=s*17;
      box(x,14,z,.08,10,.08,gold);
      mesh(new T.CylinderGeometry(.55,2,1.7,24),bright('#09635b'),x,8.5,z);
      mesh(new T.CylinderGeometry(2,2,.18,32),bright(gold),x,7.6,z);
      mesh(sphere,bright('#fff7d9'),x,7.6,z).scale.set(2.2,1,2.2);
    }
    box(s*12.4,-1,0,.08,.1,44,cyan);
  }
  box(0,-5,0,54,.2,74,'#110e22');
  const cloth=painted(768,1536,c=>{
    const grad=c.createRadialGradient(384,768,28,384,768,920);
    grad.addColorStop(0,'#108e77');grad.addColorStop(1,'#00473f');c.fillStyle=grad;c.fillRect(0,0,768,1536);
    let seed=84;
    for(let i=0;i<130000;i++){
      seed=(1664525*seed+1013904223)>>>0;c.fillStyle=seed%2?'#ffffff10':'#00000014';
      c.fillRect((seed>>>12)%768,(seed>>>1)%1536,1,1);
    }
    c.strokeStyle='#bfffe352';c.lineWidth=2;c.strokeRect(10,10,748,1516);
    c.fillStyle='#bfffe352';c.fillRect(0,1152,768,2);
    c.textAlign='center';c.fillStyle='#c7ffe526';c.font='bold 46px Georgia';c.fillText('A U R O R A',384,778);
    for(const r of [162,168]){c.beginPath();c.arc(384,768,r,0,2*Math.PI);c.stroke()}
  });
  mesh(new T.PlaneGeometry(22,44),new T.MeshBasicMaterial({map:cloth}),0,.009,0).rotation.x=-Math.PI/2;
  const shade=painted(128,128,c=>{
    const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'#000000cc');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const models=Array.from({length:16},(_,n)=>{
    const ball=mesh(sphere,new T.MeshStandardMaterial({map:ballSkin(n),roughness:.2,emissive:'#161616',emissiveMap:null}),0,.51,0);
    ball.material.emissiveMap=ball.material.map;
    const shadow=mesh(new T.PlaneGeometry(1.62,1.62),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.022,0);
    shadow.rotation.x=-Math.PI/2;
    return {ball,shadow};
  });
  const labels=pockets.map(([x,z],i)=>{
    const map=painted(128,128,c=>{
      c.fillStyle='white';c.beginPath();c.arc(64,64,52,0,7);c.fill();
      c.fillStyle='#151127';c.font='bold 82px Arial';c.textAlign='center';c.fillText(i+1,64,93);
    });
    const l=new T.Sprite(new T.SpriteMaterial({map,depthTest:false}));l.position.set(x,1.65,z);root.add(l);return l;
  });
  const cue=new T.Group();root.add(cue);
  for(const [z,l,color,r] of [[2,3.9,gold,.056],[4.7,1.5,ink,.09],[5.5,.1,cyan,.1],[.03,.06,'#1188aa',.06]]){
    const a=mesh(new T.CylinderGeometry(r,r*.82,l),bright(color),0,0,z,cue);a.rotation.x=Math.PI/2;
  }
  const line=box(0,0,0,.035,.025,1,cyan),result=box(0,0,0,.038,.03,1,gold);
  const ghost=mesh(new T.TorusGeometry(.5,.025,8,48),bright(cyan),0,.05,0);ghost.rotation.x=Math.PI/2;
  function ray(a,x,z,u,v,d){
    a.position.set(x+u*d/2,.51,z+v*d/2);a.scale.z=d;a.rotation.y=Math.atan2(u,v);
  }
  const axis=new T.Vector3();
  return {
    update(balls,aim,angle,hit,hole,power,dt,placing,swing){
      for(const b of balls){
        const {ball,shadow}=models[b.n];
        ball.visible=shadow.visible=!b.out;
        ball.position.set(b.x,.51,b.z);shadow.position.set(b.x,.022,b.z);
        if(!swing&&(b.u||b.v))ball.rotateOnWorldAxis(axis.set(b.v,0,-b.u).normalize(),Math.hypot(b.u,b.v)*dt*2);
      }
      const {x,z}=balls[0],u=Math.sin(angle),v=-Math.cos(angle);
      labels.forEach((a,i)=>{a.visible=aim&&hole>=0;a.material.color.set(i===hole?gold:'#92c9cb');a.scale.setScalar(i===hole?2.1:1.15)});
      cue.visible=aim||swing>0;line.visible=aim;ghost.visible=aim||placing;result.visible=aim&&!!hit.ball;
      ghost.position.set(x,.06,z);
      if(!cue.visible)return;
      if(swing)power*=swing;
      cue.position.set(x-u*(.56+power*.009),.51,z-v*(.56+power*.009));cue.rotation.set(-.08,-angle,0,'YXZ');
      ray(line,x,z,u,v,hit.d);ghost.position.set(x+u*hit.d,.053,z+v*hit.d);
      if(hit.ball)ray(result,hit.ball.x,hit.ball.z,hit.ball.x-ghost.position.x,hit.ball.z-ghost.position.z,3);
    },
    dispose(){
      root.removeFromParent();const resources=new Set();
      root.traverse(a=>{if(a.isMesh)resources.add(a.geometry);if(a.material){resources.add(a.material);if(a.material.map)resources.add(a.material.map)}});
      resources.forEach(r=>r.dispose());
    }
  };
}
