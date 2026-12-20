export const isFootball=objects=>objects.some(o=>o.assetId==='primitive-cube'&&o.activation?.channel==='horizon-five');
export function footballExample(id){
  const objects=[];
  function box(name,x,y,z,w,h,d,color,channel){
    objects.push({id:id(),assetId:'primitive-cube',behavior:'decor',name,x,y,z,scale:w,scaleY:h,scaleZ:d,rotation:0,color,
      ...(channel?{activation:{channel,startsDisabled:false}}:{})});
  }
  const white='#faffdd';
  box('Arena Horizonte • Futebol 5',0,-.2,0,46,.21,29,'#137260','horizon-five');
  for(let i=0;i<12;i++)box('Gramado '+(i+1),-16.5+i*3,0,0,3,.025,20,i%2?'#48b962':'#37ab5c');
  box('Meio-campo',0,.026,0,.09,.01,20,white);
  for(const side of [1,-1]){
    const x=18*side;
    box('Linha de fundo',x,.026,0,.1,.01,20,white);
    box('Linha lateral',0,.026,side*10,36,.01,.11,white);
    box('Grande área',x-side*5,.026,0,.1,.01,11,white);
    box('Penalidade',x-side*4,.026,0,.2,.01,.2,white);
    box('Travessão',x,2.36,0,.15,.15,6.2,white);
    for(const d of [-1,1]){
      box('Área',x-2.5*side,.026,d*5.5,5,.01,.1,white);
      box('Trave',x,0,3*d,.15,2.4,.15,white);
      box('Proteção',x+.22*side,0,6.6*d,.25,.8,7.1,'#153753');
    }
    box('Mureta',0,0,10.27*side,37,.88,.3,'#173453');
    for(let j=0;j<5;j++){
      const col=j%2?'#234261':'#315477';
      box('Arquibancada',0,-.1,side*(12+j),42,1.3+.68*j,1.04,col);
      box('Arquibancada',side*(21+j),-.1,0,1.04,1.3+.68*j,23,col);
    }
  }
  objects.push({id:id(),assetId:'spawn',behavior:'spawn',x:0,y:.03,z:0,scale:.05,rotation:0});
  return {title:'Arena Horizonte · Futebol 5',category:'simulacao',objects,playerSettings:{camera:'third',weapon:null,health:100},
    hud:{health:false,points:false,collectibles:false,inventory:false},
    lighting:{sky:'#ffc497',sunColor:'#fff3dc',ambient:2.15,sun:1.95,shadows:true,fog:true,visibility:85}};
}
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const sign=t=>t===0?1:-1;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const formation=[[-16.6,0],[-9,0],[-5,-6],[-5,6],[-2,0]];
const idle=()=>({x:0,z:0,pass:false,hit:false,swap:false,run:false});
export class Football {
  constructor(cpu=false){
    this.cpu=cpu;
    this.reset();
  }
  reset(){
    this.inputs=[idle(),idle()];
    this.s={scores:[0,0],left:150,serial:0,extra:false,players:[]};
    this.kickoff(0);
  }
  kickoff(team){
    const s=this.s;
    s.phase='kickoff';s.timer=2;s.active=[4,9];s.ball={x:0,z:0,vx:0,vz:0,y:.24};
    s.players=Array.from({length:10},(_,id)=>{
      const role=id%5,t=Math.floor(id/5),[x,z]=formation[role];
      return {id,role,t,x:(role===4?(t===team?-.58:-3.7):x)*sign(t),z,dx:sign(t),dz:0,kick:0,stun:0};
    });
    this.give(s.players[team*5+4]);
    for(const input of this.inputs)input.action=null;
  }
  input(t,d){
    if((t!==0&&t!==1)||!d)return;
    if(d.again===true&&this.s.phase==='end'){this.reset();return}
    if(![d.x,d.z].every(n=>n===-1||n===0||n===1))return;
    const prev=this.inputs[t],next={x:d.x,z:d.z,run:d.run===true,action:prev.action};
    for(const k of ['hit','pass','swap']){
      next[k]=d[k]===true;
      if(next[k]&&!prev[k]&&this.s.phase==='play')next.action=k;
    }
    this.inputs[t]=next;
  }
  give(p){
    const s=this.s;
    s.owner=p.id;s.ball.vx=s.ball.vz=0;s.ball.y=.24;
    if(p.role)s.active[p.t]=p.id;
    this.possession=0;this.lock=.36;this.receiver=null;
  }
  closest(team,except){
    const s=this.s;
    return s.players.filter(p=>p.t===team&&p.role&&p.id!==except)
      .sort((a,b)=>dist(a,s.ball)-dist(b,s.ball))[0];
  }
  kick(p,pass,input){
    const s=this.s,b=s.ball,dir=sign(p.t);
    let x=18.35*dir,z=input.z*2.64;
    if(pass){
      const options=s.players.filter(q=>q.t===p.t&&q.role&&q!==p);
      const value=q=>{
        const d=dist(q,p)||1;
        return ((q.x-p.x)*(input.x||(!input.z?dir:0))+(q.z-p.z)*input.z)/d-d*.018;
      };
      const q=options.sort((a,b)=>value(b)-value(a))[0];
      x=q.x;z=q.z;this.receiver=q.id;s.active[p.t]=q.id;
    }
    const d=Math.hypot(x-b.x,z-b.z)||1,speed=pass?15:24;
    b.vx=(x-b.x)*speed/d;b.vz=(z-b.z)*speed/d;
    this.flight=0;this.shot=!pass;this.longShot=Math.abs(x-b.x)>14;
    p.dx=b.vx/speed;p.dz=b.vz/speed;p.kick=.42;
    s.owner=-1;this.last=p.id;this.lock=.24;s.serial++;
  }
  goal(team){
    const s=this.s;
    s.scores[team]++;s.scorer=team;s.phase=s.extra?'end':'goal';s.timer=2.2;
  }
  step(dt){
    const s=this.s,b=s.ball,ps=s.players;
    if(s.phase==='end')return;
    if(s.phase!=='play'){
      s.timer-=dt;
      if(s.timer<=0){
        if(s.phase==='goal')this.kickoff(1-s.scorer);
        else s.phase='play';
      }
      return;
    }
    if(!s.extra){
      s.left=Math.max(0,s.left-dt);
      if(!s.left){
        if(s.scores[0]!==s.scores[1]){s.phase='end';return}
        s.extra=true;
      }
    }
    this.lock-=dt;this.possession+=dt;
    const owner=ps[s.owner];
    for(let t=0;t<2;t++){
      const input=this.inputs[t];
      if(input.action==='swap'&&owner?.t!==t)s.active[t]=this.closest(t,s.active[t]).id;
    }
    const nearest=[this.closest(0),this.closest(1)];
    for(const p of ps){
      const {t,role,id}=p,dir=sign(t),control=s.active[t]===id&&!(this.cpu&&t===1);
      const input=this.inputs[t];
      p.stun=Math.max(0,p.stun-dt);p.kick=Math.max(0,p.kick-dt);
      if(p.stun>0)continue;
      let dx=0,dz=0,speed=4.6;
      if(control){
        dx=input.x*dir;dz=input.z*dir;speed=input.run?7.9:5.8;
        if(owner===p&&(input.action==='pass'||input.action==='hit'))this.kick(p,input.action==='pass',{x:dx,z:dz});
        else if(input.action==='hit'&&owner&&owner.t!==t&&owner.role&&dist(p,owner)<1.8&&this.lock<=0){
          owner.stun=.42;p.kick=.3;this.give(p);
        }
      }else if(!role){
        // Track the ball, then commit to a save once the shot is close.
        const incoming=this.shot&&!owner&&b.vx*dir<0&&Math.abs(b.x-p.x)<2.6;
        dx=-16.65*dir-p.x;
        dz=clamp(incoming?b.z+b.vz*.05:b.z*(this.shot&&!owner&&this.longShot ? .59:.44),-2.45,2.45)-p.z;
        speed=incoming?2.85:4.3;
        if(owner===p&&this.possession>.62)this.kick(p,true,{x:dir,z:0});
      }else if(p===owner){
        const gap=18-p.x*dir,pressure=dist(nearest[1-t],p);
        dx=dir;dz=-p.z*.13+.48*Math.sin(s.left*2);
        if(gap<7.5&&this.possession>.55){
          const aim=ps[(1-t)*5].z>=0?-1:1;
          this.kick(p,false,{z:aim*(s.serial%3===0 ? .94:.65)});
        }
        else if(pressure<2.4&&this.possession>.65)this.kick(p,true,{x:dir,z:0});
      }else if(id===this.receiver&&!owner){
        dx=0;dz=0;
      }else if(nearest[t]===p&&owner?.t!==t){
        dx=b.x-p.x;dz=b.z-p.z;speed=5.15;
      }else{
        const advance=owner?.t===t;
        const anchor=role===1?-10:role===4?5:0;
        dx=clamp(b.x*.58+dir*(anchor+(advance?4:-3)),-15,15)-p.x;
        dz=clamp(formation[role][1]+b.z*.29,-8.6,8.6)-p.z;
      }
      const len=Math.hypot(dx,dz);
      if(len>.035){
        const step=Math.min(speed*dt,len);
        p.x=clamp(p.x+dx*step/len,-17.6,17.6);p.z=clamp(p.z+dz*step/len,-9.6,9.6);
        if(!p.kick){p.dx=dx/len;p.dz=dz/len}
      }
    }
    for(const a of this.inputs)a.action=null;
    for(const p of ps)for(const q of ps){
      if(p.id>=q.id)continue;
      const d=dist(p,q);
      if(d>=.76)continue;
      const f=(.76-d)*.5,dx=d?(p.x-q.x)/d:1,dz=d?(p.z-q.z)/d:0;
      p.x+=dx*f;p.z+=dz*f;q.x-=dx*f;q.z-=dz*f;
    }
    for(const p of ps){p.x=clamp(p.x,-17.6,17.6);p.z=clamp(p.z,-9.6,9.6)}
    const holder=ps[s.owner];
    if(holder){
      b.x=clamp(holder.x+.61*holder.dx,-17.92,17.92);
      b.z=clamp(holder.z+.61*holder.dz,-9.91,9.91);
      if(this.lock<=0&&holder.role){
        const rival=ps.find(q=>q.t!==holder.t&&q.stun<=0&&dist(q,b)<(q.role ? .69:1.15));
        if(rival){holder.stun=.33;this.give(rival)}
      }
      return;
    }
    this.flight+=dt;
    b.x+=b.vx*dt;b.z+=b.vz*dt;
    b.y=.24+(this.shot ? .63:.17)*Math.max(0,Math.sin(Math.min(Math.PI,this.flight*4)));
    const drag=Math.exp(-.57*dt);
    b.vx*=drag;b.vz*=drag;
    if(Math.abs(b.x)>18){
      if(Math.abs(b.z)<2.85){this.goal(b.x>0?0:1);return}
      b.vx*=-.72;b.x=Math.sign(b.x)*17.97;
    }
    if(Math.abs(b.z)>10){b.vz*=-.72;b.z=Math.sign(b.z)*9.98}
    for(const p of ps){
      if(p.stun>0||(p.id===this.last&&this.lock>0))continue;
      if(dist(p,b)<(!p.role ? .92:this.shot ? .51:.86)){
        if(this.shot&&ps[this.last].t===p.t&&Math.hypot(b.vx,b.vz)>8)continue;
        this.give(p);break;
      }
    }
    if(this.flight>1.65)this.receiver=null;
  }
}
