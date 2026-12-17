// Closed Catmull-Rom spline. Both the road builder and the race simulation use these samples.
export function circuit(points){
  if(points.length<4)return null;
  const line=[];
  let length=0;
  const n=points.length, at=i=>points[(i+n)%n];
  for(let i=0;i<n;i++){
    for(let j=0;j<12;j++){
      const t=j/12;
      function axis(key){
        const a=at(i-1)[key],b=at(i)[key],c=at(i+1)[key],d=at(i+2)[key];
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)));
      }
      const x=axis('x'),z=axis('z'),last=line.at(-1);
      if(last)length+=Math.hypot(x-last.x,z-last.z);
      line.push({x,z,s:length});
    }
  }
  const last=line.at(-1);
  length+=Math.hypot(last.x-line[0].x,last.z-line[0].z);
  if(length<1)return null;
  line.push({...line[0],s:length});
  for(let i=0;i<line.length;i++){
    const a=line[(i+line.length-2)%(line.length-1)],b=line[(i+1)%(line.length-1)];
    line[i].yaw=Math.atan2(b.x-a.x,b.z-a.z);
  }
  function sample(distance,lane=0){
    const s=((distance%length)+length)%length;
    let lo=0,hi=line.length-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(line[mid].s<=s)lo=mid;else hi=mid;}
    const a=line[lo],b=line[hi],t=(s-a.s)/(b.s-a.s),yaw=a.yaw+t*angle(b.yaw-a.yaw);
    return {x:a.x+(b.x-a.x)*t+lane*Math.cos(yaw),z:a.z+(b.z-a.z)*t-lane*Math.sin(yaw),yaw};
  }
  function nearest(x,z){
    const p=line.reduce((best,v)=>(v.x-x)**2+(v.z-z)**2<(best.x-x)**2+(best.z-z)**2?v:best);
    return {s:p.s,lane:(x-p.x)*Math.cos(p.yaw)-(z-p.z)*Math.sin(p.yaw)};
  }
  // Use the same polyline as the visible curbs, on both sides of the track.
  const walls=new Map();
  function barriers(width){
    if(!walls.has(width)){
      const segments=[];
      for(const side of [-1,1]){
        let a=sample(0,side*width/2);
        for(let i=1;i<line.length;i++){
          const b=sample(line[i].s,side*width/2);
          const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
          if(len>1e-6)segments.push({x:a.x,z:a.z,dx:dx/len,dz:dz/len,len});
          a=b;
        }
      }
      walls.set(width,segments);
    }
    return walls.get(width);
  }
  return {sample,nearest,length,line,barriers};
}
const angle=v=>Math.atan2(Math.sin(v),Math.cos(v));
export function circuitStep(track,state,config,speed,steer,dt,bot=false){
  const yaw=track.sample(state.s).yaw;
  const turn=angle(track.sample(state.s+6).yaw-yaw)/6;
  const limit=(config.trackWidth>2?config.trackWidth:11)/2-1.15;
  const old=state.lane;
  const shift=bot ? (state.line-old)*dt*2 : (steer*config.steering*.21-turn*speed*.27)*speed*dt;
  state.lane=Math.max(-limit,Math.min(limit,old+shift));
  if(Math.abs(state.lane)>=limit-.01)speed*=Math.exp(-dt*1.2);
  state.s+=speed*dt/Math.max(.65,1-turn*state.lane);
  const p=track.sample(state.s,state.lane);
  return {...p,yaw:p.yaw+Math.atan2(state.lane-old,Math.max(.01,Math.abs(speed*dt)))*.45,speed};
}

// Projects saved before the mode selector inferred the pilot from these two fields.
export function driveMode(config){
  return config?.driveMode ?? (config?.trackWidth>2 ? (config.botSpeed?'cpu':'assisted') : 'manual');
}

// Manual driving never takes a heading from the racing line. Only contact with
// a wall pushes the body out of penetration and dissipates speed.
export function manualStep(track,position,yaw,config,speed,steer,dt){
  let {x,z}=position;
  const walls=track && config.trackWidth>2 ? track.barriers(config.trackWidth) : null;
  const steps=walls?Math.max(1,Math.ceil(Math.abs(speed)*dt/.5)):1;
  const step=dt/steps;
  for(let i=0;i<steps;i++){
    yaw+=steer*config.steering*step*Math.max(-1,Math.min(1,speed/3));
    const sx=Math.sin(yaw),sz=Math.cos(yaw);
    x+=sx*speed*step;
    z+=sz*speed*step;
    if(!walls)continue;
    let impact=0;
    for(const wall of walls){
      if(Math.abs(x-wall.x)>wall.len+3 || Math.abs(z-wall.z)>wall.len+3)continue;
      for(const offset of [-1,0,1]){
        const u=x+sx*offset-wall.x,v=z+sz*offset-wall.z;
        const t=Math.max(0,Math.min(wall.len,u*wall.dx+v*wall.dz));
        const nx=u-t*wall.dx,nz=v-t*wall.dz;
        const distance=Math.hypot(nx,nz);
        if(distance>=1.2 || distance<1e-8)continue;
        x+=nx*(1.2/distance-1);
        z+=nz*(1.2/distance-1);
        impact=Math.max(impact,-Math.sign(speed)*(nx*sx+nz*sz)/distance);
      }
    }
    if(impact>0)speed*=Math.max(0,1-impact*impact)*Math.exp(-step*2);
  }
  return {x,z,yaw,speed};
}
