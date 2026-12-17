// Editable timeline clips. The contact attack lands at 40% of the clip.
function attackClip(item,style){
  const heavy=style==='smash',flight=style==='dive',bounce=style==='bounce';
  const duration=heavy?1000:flight?800:700;
  const key=(at,pose={})=>({time:Math.round(at*duration),x:0,y:0,z:0,rx:0,ry:0,rz:0,w:1,h:1,d:1,...pose});
  const windup=flight?{y:.52,z:-.28,rx:-19,rz:12}
    :bounce?{w:1.24,d:1.17,h:.61,z:-.14}
    :{rx:-11,ry:heavy?-25:-14,z:-.12,h:.94};
  const strike=flight?{rx:26,z:.53,y:-.32}
    :bounce?{z:.46,y:.18,rx:21,h:1.15,w:.88}
    :{rx:heavy?18:22,ry:heavy?16:8,h:.88,z:.28};
  const tracks=[{part:-1,keys:[key(0),key(.24,windup),key(.4,strike),
    key(.49,{...strike,h:heavy ? .78 : .9}),key(.78,{rx:-4,y:.04}),key(1)]}];
  for(const [part,p] of item.parts.entries()){
    const arm=item.id==='dawn-warden'&&Math.abs(p.x)>1.3&&p.y===1;
    const wing=flight&&item.animations[0]?.tracks.some(t=>t.part===part);
    if(!arm&&!wing)continue;
    const {shape,color,...pose}=p;
    const side=Math.sign(p.x);
    tracks.push({part,keys:[key(0,pose),
      key(.24,{...pose,y:p.y+(arm?1.34:.42),rz:p.rz+side*(arm?-32:32)}),
      key(.4,{...pose,z:p.z+(arm ? .85 : .18),y:p.y-(arm ? .14 : .45),rx:arm?-58:p.rx,rz:p.rz-side*22}),
      key(.87,pose)]});
  }
  return {name:'Ataque',contactAttack:true,duration,loop:false,autoplay:false,tracks};
}
const styles=new Map();
for(const [style,ids] of Object.entries({
  bounce:'ooze spore crawler beetle bud',
  dive:'bat swift kite phoenix mote wisp nebula satellite rift',
  lunge:'shade knight oracle rook bishop thorn hush mask cinder ironclad watcher',
  smash:'warden eclipse hydra noctis helios umbra astra regent horus lethe titan nullking umbriel1 umbriel2 umbriel3'
})){
  for(const id of ids.split(' '))styles.set('dawn-'+id,style);
}

export function addAttackClip(item){
  const style=styles.get(item.id);
  if(style && !item.animations?.some(a=>a.name==='Ataque')){
    item.animations=[...(item.animations??[]),attackClip(item,style)];
  }
}
