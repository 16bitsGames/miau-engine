export const isBasketball=objects=>objects.some(o=>o.assetId==='primitive-cube'&&o.activation?.channel==='roof-three');
export const hoop={x:0,y:3.05,z:-3.9};
export const arc=6.75;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function shotWindow(s,p){
  const d=distance(p,hoop);
  const gap=Math.min(...s.players.filter(q=>q.t!==p.t).map(q=>distance(q,p)));
  return (d<2 ? .47:d<arc ? .27:.18)-Math.max(0,1.7-gap)*.057;
}
const limit=(x,max)=>Math.max(-max,Math.min(max,x));
export function basketballExample(id){
  const objects=[];
  function box(name,x,y,z,w,h,d,color,channel){
    objects.push({id:id(),assetId:'primitive-cube',behavior:'decor',name,x,y,z,scale:w,scaleY:h,scaleZ:d,rotation:0,color,
      ...(channel?{activation:{channel,startsDisabled:false}}:{})});
  }
  const white='#fff5d7';
  box('Terraço 21 • Basquete 3x3',0,-.2,0,23,.21,17,'#242440','roof-three');
  box('Meia quadra',0,.01,0,15,.025,11,'#4851a5');
  box('Garrafão',0,.036,-2.6,4.9,.012,5.8,'#ed6144');
  for(const sign of [-1,1]){
    box('Linha lateral',7.5*sign,.05,0,.065,.01,11,white);
    box('Linha de fundo',0,.05,5.5*sign,15,.01,.065,white);
    box('Área restrita',2.45*sign,.05,-2.6,.065,.01,5.8,white);
    for(let i=0;i<4;i++)box('Marca lateral',2.57*sign,.05,-4.35+i*.97,.23,.01,.055,white);
    box('Banco',sign*9.2,.06,0,.72,.43,5,'#f47953');
    box('Guarda-corpo',sign*10.8,0,0,.13,1.1,16,'#1a2149');
    box('Luz lateral',sign*10.8,1.1,0,.15,.08,16,'#5efaea');
  }
  box('Lance livre',0,.05,.3,4.9,.01,.06,white);
  box('Suporte',0,0,-6.1,.35,3.9,.35,'#21213e');
  box('Proteção',0,0,-6.1,.56,2,.56,'#fb6342');
  box('Braço da tabela',0,3.36,-5.4,.21,.2,1.48,'#171a35');
  box('Tabela',0,2.87,-4.68,2.35,1.42,.09,'#203452');
  for(const w of [2.23,.86]){
    const bottom=w>1?2.93:3.06,top=w>1?4.18:3.69;
    for(const s of [-1,1]){
      box('Moldura',s*w/2,bottom,-4.62,.047,top-bottom,.03,white);
      box('Moldura',0,s>0?top:bottom,-4.62,w,.048,.03,white);
    }
  }
  objects.push({id:id(),assetId:'spawn',behavior:'spawn',x:0,y:.06,z:4,scale:.05,rotation:0});
  return {title:'Terraço 21 · Basquete 3x3',category:'simulacao',objects,playerSettings:{camera:'third',weapon:null,health:100},
    hud:{health:false,inventory:false,points:false,collectibles:false},
    lighting:{sky:'#fc918a',sunColor:'#ffd5ad',sun:1.8,ambient:2.25,shadows:true,fog:true,visibility:62}};
}
const idle=()=>({x:0,z:0,hit:false,pass:false,swap:false,run:false});
export class Basketball {
  constructor(cpu=false){this.cpu=cpu;this.reset()}
  reset(){
    this.inputs=[idle(),idle()];
    this.s={scores:[0,0],left:180,extra:false,serial:0,ball:{},players:[]};
    this.check(0);
  }
  check(team){
    const s=this.s;
    s.active=[0,3];s.clock=12;s.phase='check';s.timer=1.6;s.clear=false;s.charge=0;
    s.players=Array.from({length:6},(_,id)=>{
      const t=Math.floor(id/3),role=id%3,attack=t===team;
      return {id,t,role,x:[0,-1,1][role]*(attack?5.65:4.2),z:role?(attack ? .9:-.52):(attack?4.25:1.45),
        yaw:attack?Math.PI:0,jump:0,cool:0};
    });
    this.give(team*3,false);
    s.ball={x:.42,z:4.2,y:.8};s.notice='';
    for(const a of this.inputs)a.action=null;
  }
  give(id,clear){
    const s=this.s,p=s.players[id];
    s.owner=id;s.team=p.t;s.active[p.t]=id;s.clear=clear&&distance(p,hoop)<arc;
    s.charge=0;this.age=0;this.flight=null;
    this.botTime=1.55+(s.serial%4)*.32;
  }
  input(team,data){
    if((team!==0&&team!==1)||!data)return;
    if(data.again===true&&this.s.phase==='end'){this.reset();return}
    if(![data.x,data.z].every(n=>[-1,0,1].includes(n)))return;
    const a=this.inputs[team];
    a.x=data.x;a.z=data.z;a.run=data.run===true;
    for(const k of ['hit','pass','swap']){
      const pressed=data[k]===true;
      if(pressed&&!a[k]&&this.s.phase==='play')a.action=k;
      a[k]=pressed;
    }
  }
  nearest(team,point,skip=-1){
    return this.s.players.filter(p=>p.t===team&&p.id!==skip).sort((a,b)=>distance(a,point)-distance(b,point))[0];
  }
  launch(kind,target,duration,height,details={}){
    const s=this.s;
    this.flight={kind,from:{...s.ball},target,duration,height,time:0,...details};
    s.owner=-1;s.charge=0;s.serial++;
  }
  pass(p,a){
    const choices=this.s.players.filter(q=>p.t===q.t&&q!==p);
    const score=q=>((q.x-p.x)*a.x+(q.z-p.z)*a.z)/(distance(q,p)||1)-distance(q,p)*.01;
    const q=choices.sort((l,r)=>score(r)-score(l))[0];
    this.s.ball={x:p.x,y:1.14,z:p.z};
    this.launch('pass',{x:q.x,z:q.z,y:1.14},distance(q,p)/16+.12,.3,{receiver:q.id});
  }
  shoot(p,quality){
    const s=this.s,d=distance(p,hoop);
    const defender=this.nearest(1-p.t,p),gap=distance(defender,p);
    const blocked=defender.jump>.12&&gap<1.55;
    const tolerance=shotWindow(s,p);
    const good=!blocked&&Math.abs(quality-.65)<=tolerance;
    p.jump=.55;
    s.ball={x:p.x,y:2.05,z:p.z};
    s.notice=blocked?'Toco!':good?'':quality<.65?'Soltou cedo':'Soltou tarde';
    this.launch('shot',good?hoop:{...hoop,x:p.x>0 ? .39:-.39},.55+d*.066,1.08+d*.1,{good,points:d>=arc?2:1});
  }
  score(points){
    const s=this.s;
    s.scores[s.team]+=points;s.notice='Cesta! +'+points;s.timer=1.35;
    s.phase=s.scores[s.team]>=21||s.extra||(!s.left&&s.scores[0]!==s.scores[1])?'end':'point';
    s.ball={...hoop,y:2.75};this.flight=null;
  }
  advanceBall(dt){
    const f=this.flight,s=this.s;
    f.time+=dt;
    const u=Math.min(1,f.time/f.duration);
    for(const k of ['x','y','z'])s.ball[k]=f.from[k]+(f.target[k]-f.from[k])*u;
    s.ball.y+=4*f.height*u*(1-u);
    if(f.kind==='pass'&&u>.15){
      const rival=this.nearest(1-s.team,s.ball);
      if(distance(rival,s.ball)<.55){
        s.notice='Interceptação';s.clock=12;this.give(rival.id,true);return;
      }
    }
    if(u<1)return;
    if(f.kind==='pass')this.give(f.receiver,s.clear);
    else if(f.kind==='shot'){
      if(f.good)this.score(f.points);
      else this.launch('rebound',{x:f.target.x*5,y:.65,z:-1.4},.78,.45);
    }else{
      const q=s.players.slice().sort((a,b)=>distance(a,s.ball)-distance(b,s.ball))[0];
      s.clock=12;s.notice='Rebote';this.give(q.id,q.t!==s.team);
    }
  }
  step(dt){
    const s=this.s;
    if(s.phase==='end')return;
    if(s.phase!=='play'){
      if(s.phase==='point')s.ball.y=Math.max(.26,s.ball.y-dt*4);
      s.timer-=dt;
      if(s.timer<=0){
        if(s.phase==='check')s.phase='play';
        else this.check(1-s.team);
      }
      return;
    }
    const released=['shot','rebound'].includes(this.flight?.kind);
    if(!s.extra){
      s.left=Math.max(0,s.left-dt);
      if(!s.left&&!released){
        if(s.scores[0]!==s.scores[1]){s.phase='end';return}
        s.extra=true;
      }
    }
    if(!released&&(s.clock=Math.max(0,s.clock-dt))===0){
      this.check(1-s.team);s.notice='Tempo de posse esgotado';return;
    }
    this.age+=dt;
    if(this.age>1&&!this.flight)s.notice='';
    const owner=s.players[s.owner];
    for(const [t,a] of this.inputs.entries()){
      if(a.action==='swap'&&t!==s.team)s.active[t]=this.nearest(t,s.ball,s.active[t]).id;
    }
    for(const p of s.players){
      const a=this.inputs[p.t],control=s.active[p.t]===p.id&&!(this.cpu&&p.t===1);
      p.jump=Math.max(0,p.jump-dt);p.cool=Math.max(0,p.cool-dt);
      let dx=0,dz=0,speed=3.4;
      if(control){
        dx=a.x;dz=a.z;speed=a.run?6.1:4.6;
        if(a.action==='hit'&&p.t!==s.team&&p.cool<=0){
          p.jump=.53;p.cool=1.1;
          if(owner&&distance(p,owner)<1.29&&this.age>.44&&s.charge<.32){
            s.clock=12;s.notice='Roubo de bola';this.give(p.id,true);
          }
        }
      }else if(p===owner){
        dx=-p.x*.38;dz=s.clear?1:-.9;
        if(!s.clear&&(distance(p,hoop)<2.35||this.age>this.botTime-.7))dx=dz=0;
      }else if(p.t===s.team){
        const wing=p.role===1?-1:p.role===2?1:(s.ball.x>0?-1:1);
        dx=wing*5.5-p.x;dz=(p.role?Math.sin(s.left*.85+p.id)*1.8:3.8)-p.z;
      }else{
        const mark=s.players[s.team*3+p.role];
        const pressure=mark===owner&&this.age>1.15;
        dx=mark.x*(pressure ? .93:.76)-p.x;
        dz=mark.z-(pressure ? .92:1.63)-p.z;
        if(pressure&&p.cool<=0&&distance(p,mark)<1.35&&s.charge>.42&&s.serial%3===2){p.jump=.5;p.cool=1.2}
      }
      if(!control&&p.t!==s.team&&owner&&owner.id===s.owner&&this.age>2.5&&p.cool<=0&&
         distance(p,owner)<1.12&&s.charge===0&&s.serial%2===0){
        p.cool=1.2;this.give(p.id,true);s.notice='Roubo de bola';s.clock=12;
      }
      if(this.flight?.receiver===p.id)dx=dz=0;
      if(this.flight?.kind==='rebound'&&!control){dx=this.flight.target.x-p.x;dz=this.flight.target.z-p.z}
      const len=Math.hypot(dx,dz)||1;
      const step=Math.min(len,dt*speed*(p===owner&&s.charge ? .24:1));
      p.x=limit(p.x+dx*step/len,7.15);p.z=limit(p.z+dz*step/len,5.22);
      const face=p===owner?hoop:s.ball;
      p.yaw=Math.atan2(face.x-p.x,face.z-p.z);
    }
    for(const p of s.players)for(const q of s.players){
      if(q.id<=p.id)continue;
      const d=distance(p,q);
      if(d>=.72)continue;
      const f=(.72-d)*.5,x=d?(p.x-q.x)/d:1,z=d?(p.z-q.z)/d:0;
      p.x=limit(p.x+x*f,7.15);p.z=limit(p.z+z*f,5.22);
      q.x=limit(q.x-x*f,7.15);q.z=limit(q.z-z*f,5.22);
    }
    if(this.flight)this.advanceBall(dt);
    else{
      const p=s.players[s.owner],a=this.inputs[p.t],bot=this.cpu&&p.t===1;
      if(distance(p,hoop)>=arc)s.clear=false;
      if(s.clear)s.charge=0;
      s.ball={x:p.x+.38*Math.cos(p.yaw),z:p.z-.38*Math.sin(p.yaw),y:s.charge?1.68:.28+.78*Math.abs(Math.sin(this.age*8))};
      if(bot){
        if(!s.clear&&this.age>1&&s.serial%4===1&&p.role===0)this.pass(p,{x:1,z:0});
        else if(!s.clear&&this.age>=this.botTime)this.shoot(p,s.serial%3===0 ? .32:.65);
        else if(!s.clear)s.charge=Math.max(0,this.age-this.botTime+.65);
      }else if(a.action==='pass')this.pass(p,a);
      else if(!s.clear){
        if(a.hit||a.action==='hit')s.charge+=dt;
        if((!a.hit&&s.charge>0)||s.charge>=1.15)this.shoot(p,s.charge);
      }
    }
    for(const a of this.inputs)a.action=null;
  }
}
