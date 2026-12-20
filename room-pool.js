import {rack,free,strike,step,outcome} from './public/pool-physics.js';

export function isPool(world){
  const channels=new Set(world.objects.filter(o=>o.assetId==='primitive-sphere').map(o=>o.activation?.channel));
  return world.objects.some(o=>o.assetId==='primitive-cube'&&o.activation?.channel==='pool-eight') &&
    rack().every(b=>channels.has('pool-ball-'+b.n));
}

export class PoolRoom {
  revision=0;
  constructor(world){
    this.layout=rack();
    for(const b of this.layout){
      const o=world.objects.find(o=>o.assetId==='primitive-sphere'&&o.activation?.channel==='pool-ball-'+b.n);
      if(Math.abs(o.x)<=10.5&&Math.abs(o.z)<=21.5){b.x=o.x;b.z=o.z}
    }
    this.restart(0);
  }
  restart(turn){
    this.state={balls:structuredClone(this.layout),turn,groups:[0,0],phase:'ready',hand:false,opening:true,restricted:true,choices:[],message:'Nova saída',angle:0};
  }
  snapshot(seat,ready){
    return {...this.state,seat,ready,revision:this.revision};
  }
  action(peer,data,now){
    const s=this.state,{turn,phase,balls,hand,opening}=s;
    const {operation,revision,x,z,angle,power,target,hole,safe}=data;
    if(revision!==this.revision||phase==='rolling')return false;
    if(phase==='end'){
      if(operation!=='again')return false;
      this.restart(1-turn);
    }else if(turn!==peer.poolSeat)return false;
    else if(phase==='choice'){
      if(!s.choices.some(([id])=>id===operation))return false;
      if(operation==='rack'||operation==='repeat')this.restart(operation==='rack'?turn:1-turn);
      else{
        if(operation==='accept')s.hand=s.restricted=false;
        s.phase='ready';s.choices=[];s.message=s.hand?'Bola na mão':'Mesa aceita';
      }
    }else{
      if(operation!=='strike'||![x,z,angle,power].every(Number.isFinite)||power<1||power>100||
         !Number.isInteger(hole)||hole<0||hole>5||typeof safe!=='boolean'||
         !Number.isInteger(target)||target<0||target>15||balls[target].out||(!target&&!safe&&!opening))return false;
      const pos=peer.state?.position;
      if(!pos||Math.hypot(pos[0]-x,pos[2]-z)>3.5)return false;
      if(x!==balls[0].x||z!==balls[0].z){
        if(!(hand||opening)||!free(balls,x,z,s.restricted))return false;
        Object.assign(balls[0],{x,z});
      }
      this.shot=strike(balls,angle,1+power*.48,target,hole,opening);
      this.shot.safe=safe;
      s.angle=angle;s.phase='rolling';s.message='Tacada';
      this.start=now+.16;this.steps=0;
    }
    this.revision++;
    return true;
  }
  tick(now){
    const s=this.state;
    if(s.phase!=='rolling')return false;
    const until=Math.floor((now-this.start)*240);
    while(this.steps<until){
      this.steps++;
      if(!step(s.balls,this.shot,1/240)){
        Object.assign(s,outcome(s.balls,this.shot,s.groups,s.turn,s.restricted));
        this.revision++;
        break;
      }
    }
    return true;
  }
}
