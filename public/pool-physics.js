// Coordinates are in table space. All balls have unit diameter and equal mass.
export const pockets=[[-11,22],[-11,0],[-11,-22],[11,-22],[11,0],[11,22]];
export const group=n=>n===8||!n?0:n<8?1:2;
export const nearHole=(x,z)=>pockets.findIndex(([a,b])=>Math.hypot(a-x,b-z)<1.03);
export function rack(){
  const balls=[];
  const set=(n,x,z)=>balls[n]={n,x,z,u:0,v:0,out:false};
  set(0,0,11.2);
  const order=[1,12,5,10,8,3,6,14,2,11,9,7,13,15,4];
  for(let i=0;i<5;i++)for(let j=0;j<=i;j++)set(order.shift(),(j-i/2)*1.0001,-11-i*.86612);
  return balls;
}
export function free(balls,x,z,behind=false){
  return Math.abs(x)<=10.5 && Math.abs(z)<=21.5 && (!behind||z>11) && nearHole(x,z)<0 &&
    !balls.some(b=>b.n&&!b.out&&Math.hypot(b.x-x,b.z-z)<1);
}
export function strike(balls,angle,speed,call,hole,opening){
  const cue=balls[0];
  cue.u=Math.sin(angle)*speed;cue.v=-Math.cos(angle)*speed;
  return {call,hole,opening,behind:cue.z>11,crossed:false,first:null,rails:new Set(),rail:false,pots:[],
    remaining:balls.filter(b=>!b.out).map(b=>b.n)};
}
export function step(balls,s,dt,sound){
  let moving=false;
  for(const b of balls){
    if(b.out)continue;
    b.x+=b.u*dt;b.z+=b.v*dt;
    if(!b.n&&b.z<=11)s.crossed=true;
    const hole=nearHole(b.x,b.z);
    if(hole>=0){
      b.out=true;b.u=b.v=0;s.pots.push({n:b.n,hole});sound?.('pot',10);continue;
    }
    for(const [p,v,limit] of axes){
      if(Math.abs(b[p])<=limit)continue;
      b[p]=Math.sign(b[p])*limit;
      if(b[p]*b[v]<=0)continue;
      sound?.('rail',Math.abs(b[v]));b[v]*=-.82;
      if(s.first!==null){s.rail=true;if(b.n)s.rails.add(b.n)}
    }
    const speed=Math.hypot(b.u,b.v);
    if(speed){
      const k=Math.max(0,1-dt*(.14+2.6/speed));
      b.u*=k;b.v*=k;moving=true;
    }
  }
  for(const a of balls)if(!a.out)for(let i=a.n+1;i<balls.length;i++){
    const b=balls[i];if(b.out)continue;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d>=1||!d)continue;
    const x=dx/d,z=dz/d,shift=(1-d)/2;
    a.x-=x*shift;a.z-=z*shift;b.x+=x*shift;b.z+=z*shift;
    const impulse=((a.u-b.u)*x+(a.v-b.v)*z)*.98;
    if(impulse<=0)continue;
    if(!a.n&&s.first===null){s.first=b.n;s.firstBehind=b.z>11&&!s.crossed}
    sound?.('ball',impulse);
    a.u-=x*impulse;a.v-=z*impulse;b.u+=x*impulse;b.v+=z*impulse;
    moving=true;
  }
  return moving;
}
const axes=[['x','u',10.5],['z','v',21.5]];
export function adjudicate(s,own,restricted=false){
  const active=s.remaining.some(n=>group(n)===own&&n);
  const legal=n=>own?(active?group(n)===own:n===8):n!==8;
  const black=s.pots.find(p=>p.n===8),scratch=s.pots.some(p=>!p.n);
  const made=s.pots.some(p=>p.n===s.call&&p.hole===s.hole);
  const foul=scratch?'Branca encaçapada':s.first===null?'Sem contato':
    restricted&&s.firstBehind?'Contato atrás da linha de saída':
    !s.opening&&!legal(s.first)?'Primeira bola incorreta':
    !s.rail&&!s.pots.length?'Nenhuma tabela após o contato':'';
  if(s.opening){
    if(black)return {choice:'black',foul,pass:!!foul};
    if(!s.pots.some(p=>p.n)&&s.rails.size<4)return {choice:'illegal',pass:true,foul:foul||'Saída inválida'};
    return {pass:!!foul||!s.pots.length,foul};
  }
  if(black)return {win:!!(own&&!active&&!foul&&s.call===8&&made),foul};
  const keep=!foul&&made&&legal(s.call)&&!s.safe;
  return {pass:!keep,foul,assign:keep&&!own?group(s.call):0};
}

export function spot(balls,b,x,z){
  b.out=true;
  for(let i=0;i<500;i++){
    const dz=(i%2?1:-1)*Math.ceil(i/2)*.1;
    if(free(balls,x,z+dz)){Object.assign(b,{x,z:z+dz,out:false,u:0,v:0});return}
  }
}
export function outcome(balls,shot,groups,turn,restricted){
  const result=adjudicate(shot,groups[turn],restricted);
  if(result.win!==undefined){
    if(!result.win)turn=1-turn;
    return {turn,phase:'end',message:'Jogador '+(turn+1)+' venceu! '+(result.win?'Bola 8 na caçapa declarada.':result.foul||'Bola 8 irregular.')};
  }
  if(result.assign){groups[turn]=result.assign;groups[1-turn]=3-result.assign}
  if(result.pass)turn=1-turn;
  const hand=!!result.foul,choices=[];
  let message=hand?result.foul+' • Bola na mão':result.pass?'Troca de jogador':'Continue jogando';
  if(result.choice||hand&&shot.opening&&!balls[0].out){
    if(result.choice==='black'){
      spot(balls,balls[8],0,-11);
      message='Bola 8 na saída • Escolha como continuar';
      choices.push(['spot','Repor a 8']);
    }else{
      if(result.choice)message='Saída irregular • Escolha como continuar';
      if(!balls[0].out)choices.push(['accept','Aceitar mesa']);
      if(shot.pots.some(a=>!a.n)||shot.first===null||shot.firstBehind||shot.rails.size>=4)
        choices.push(['place','Branca atrás da linha']);
    }
    if(result.choice==='black'||(!shot.pots.some(a=>a.n)&&shot.rails.size<4)){
      choices.push(['rack','Nova saída · J'+(turn+1)]);
      if(result.choice!=='black')choices.push(['repeat','Repetir saída · J'+(2-turn)]);
    }
  }
  if(balls[0].out)spot(balls,balls[0],0,12);
  return {turn,hand,restricted:shot.opening&&hand,opening:false,message,choices,phase:choices.length?'choice':'ready'};
}
