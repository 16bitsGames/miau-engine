// Court coordinates in metres. Player 0 faces -Z, player 1 faces +Z.
export const side=i=>i===0?1:-1;
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
export const isTennis=objects=>objects.some(o=>o.assetId==='primitive-cube'&&o.activation?.channel==='coral-tennis');
export function tennisExample(id){
  const objects=[];
  function block(name,x,y,z,w,h,d,color,channel){
    objects.push({id:id(),assetId:'primitive-cube',behavior:'decor',name,x,y,z,scale:w,scaleY:h,scaleZ:d,rotation:0,color,
      ...(channel?{activation:{channel,startsDisabled:false}}:{})});
  }
  block('Copa Coral • quadra',0,-.09,0,22,.1,35,'#108d88','coral-tennis');
  block('Piso azul',0,-.005,0,11,.025,23.78,'#1964a3');
  const white='#fffceb';
  for(const sign of [-1,1]){
    for(const x of [4.115,5.485])block('Lateral',x*sign,.02,0,.077,.012,23.78,white);
    block('Linha de fundo',0,.02,sign*11.89,11,.012,.1,white);
    block('Linha de saque',0,.02,sign*6.4,8.23,.012,.075,white);
    block('Marca central',0,.02,sign*11.74,.08,.012,.27,white);
    block('Poste',sign*5.9,0,0,.15,1.1,.15,'#082d44');
    block('Muro de fundo',0,-.1,sign*17.55,23,1.42,.35,'#12445b');
    block('Friso coral',0,1.32,sign*17.55,23,.14,.38,'#ff7653');
    block('Painel lateral',sign*11,-.1,0,.3,1.55,35,'#0a4355');
    for(let i=0;i<4;i++){
      block('Arquibancada',sign*(12+i),-.1,0,1.1,1.7+i*.64,32,i%2?'#ff805e':'#ffbc74');
      for(const end of [-1,1])block('Bancada',0,-.1,end*(18.5+i),22,1.5+i*.64,1.1,i%2?'#ef6955':'#ffc582');
    }
  }
  block('Linha central',0,.02,0,.07,.012,12.8,white);
  block('Faixa da rede',0,.94,0,11.8,.066,.06,white);
  objects.push({id:id(),assetId:'spawn',behavior:'spawn',x:0,y:0,z:12,scale:.05,rotation:0});
  return {title:'Copa Coral · Tênis',category:'simulacao',objects,playerSettings:{camera:'third',weapon:null,health:100},
    hud:{health:false,points:false,collectibles:false,inventory:false},
    lighting:{sky:'#8cdafa',sunColor:'#fff1ca',ambient:1.95,sun:2.1,shadows:true,fog:true,visibility:86}};
}
export function tennisScore(s,i){
  if(s.tie)return String(s.points[i]);
  if(s.points.every(n=>n>=3))return s.points[i]>s.points[1-i]?'AD':'40';
  return ['0','15','30','40'][s.points[i]];
}
const idle=()=>({x:0,z:0,hit:false,lob:false});
export class Tennis {
  constructor(cpu=false){
    this.cpu=cpu;
    this.reset(0);
  }
  reset(server){
    this.s={games:[0,0],points:[0,0],server,tie:false,players:[{},{}],ball:{},rally:0,serial:0};
    this.inputs=[idle(),idle()];
    this.prepare();
  }
  prepare(){
    const s=this.s;
    s.phase='serve';s.time=0;s.rally=0;s.bounces=0;s.turn=s.server;
    s.box=(s.points[0]+s.points[1])%2?-1:1;
    s.players.forEach((p,i)=>Object.assign(p,{x:side(i)*s.box*(i===s.server?1.5:2.15),z:side(i)*(i===s.server?12.3:10.9),swing:0}));
    s.ball={x:s.players[s.server].x,y:1.25,z:side(s.server)*11.9};
    s.landing=null;
    this.cpuTarget=null;
  }
  point(i,why){
    const s=this.s,j=1-i;
    s.winner=i;s.reason=why;s.phase='point';s.time=0;s.landing=null;
    s.points[i]++;
    if(s.points[i]>=(s.tie?7:4)&&s.points[i]-s.points[j]>=2){
      s.games[i]++;
      if(s.games[i]===3){s.phase='end';return}
      s.points=[0,0];s.server=1-s.server;s.tie=s.games.every(n=>n===2);
      s.reason='Game';
    }else if(s.tie&&(s.points[0]+s.points[1])%2)s.server=1-s.server;
  }
  input(i,data){
    if(![0,1].includes(i)||!data)return;
    if(data.again&&this.s.phase==='end'){this.reset(1-this.s.server);return}
    if(![data.x,data.z].every(n=>[-1,0,1].includes(n)))return;
    const prev=this.inputs[i];
    this.inputs[i]={x:data.x,z:data.z,hit:data.hit===true,lob:data.lob===true,
      buffer:(data.hit===true||data.lob===true) ? .23:prev.buffer||0};
  }
  shoot(i,serve,input){
    const s=this.s,b=s.ball,p=s.players[i],sign=side(i);
    const bot=this.cpu&&i===1,lob=!serve&&input.lob;
    const aim=bot?(Math.random()*2-1)*3.9:input.x*3.7;
    const x=serve?-s.box*sign*clamp(2.25-input.x*s.box*1.3,.55,3.95):aim*sign;
    const z=-sign*(serve?5.65:lob?11.25:input.z<0?7.3:10);
    if(serve)Object.assign(b,{x:p.x,y:2.35,z:sign*11.85});
    const t=serve?1.02:lob?1.88:clamp(Math.abs(z-b.z)/16,.94,1.52);
    b.vx=(x-b.x)/t;b.vz=(z-b.z)/t;b.vy=(.1-b.y)/t+5*t;
    s.phase='rally';s.turn=1-i;s.time=0;s.bounces=0;s.rally++;s.serial++;
    s.landing={x,z};p.swing=.38;input.buffer=0;
    if(this.cpu&&i===0)this.cpuTarget={x:x+Math.random()*.7-.35,z:z-1.4};
  }
  bot(){
    const s=this.s,p=s.players[1],target=s.turn===1&&s.time>.19?this.cpuTarget:null;
    const axis=d=>Math.abs(d)<.14?0:Math.sign(d);
    return {x:axis(p.x-(target?.x??0)),z:axis(p.z-(target?.z??-10.4)),hit:!!target,lob:false};
  }
  step(dt){
    const s=this.s,b=s.ball;
    s.time+=dt;
    for(const p of s.players)p.swing=Math.max(0,p.swing-dt);
    if(s.phase==='end')return;
    if(s.phase==='point'){if(s.time>1.65)this.prepare();return}
    for(const [i,p] of s.players.entries()){
      const bot=this.cpu&&i===1,inp=bot?this.bot():this.inputs[i],sign=side(i);
      if(s.phase==='serve'&&s.server===i){
        if(bot?s.time>1.35:s.time>.16&&(inp.hit||inp.lob||inp.buffer>0))this.shoot(i,true,inp);
        continue;
      }
      const speed=(bot?4.15:6.8)*dt/Math.max(1,Math.hypot(inp.x,inp.z));
      p.x=clamp(p.x+sign*speed*inp.x,-7.8,7.8);
      p.z=sign*clamp(sign*p.z+speed*inp.z,.85,15.8);
      if(inp.buffer>0)inp.buffer-=dt;
    }
    if(s.phase!=='rally')return;
    const oldZ=b.z;
    b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt-5*dt*dt;b.vy-=10*dt;
    if(oldZ*b.z<=0&&b.y<1.04)return this.point(s.turn,'Rede');
    if(b.y<=.1&&b.vy<0){
      if(s.bounces)return this.point(1-s.turn,'Segundo quique');
      const serve=s.rally===1;
      if(b.z*side(s.turn)<0||Math.abs(b.x)>4.115||Math.abs(b.z)>(serve?6.4:11.89)||
        (serve&&b.x*s.box*side(s.turn)<0))return this.point(s.turn,'Fora');
      b.y=.1;b.vy*=-.78;b.vz*=.71;b.vx*=.71;s.bounces++;s.landing=null;
    }
    const i=s.turn,p=s.players[i],inp=this.cpu&&i===1?this.bot():this.inputs[i];
    if((s.rally>1||s.bounces)&&b.z*side(i)>.35&&b.y>=.15&&b.y<=2.24&&
      Math.abs(b.x-p.x)<1.65&&Math.abs(b.z-p.z)<1.35&&(inp.hit||inp.lob||inp.buffer>0)){
      this.shoot(i,false,inp);
    }
  }
}
