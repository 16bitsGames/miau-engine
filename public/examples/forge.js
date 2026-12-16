import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function forge(makeId,id,arrival,fortressId,courtGate){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=['empty','lava'].includes(asset)?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const objectives=['Use E nas válvulas. Libere o vapor antes de abrir a água.',
    'Atravesse na plataforma e derrote os dois guardas.',
    'Há dois cristais na fornalha. Use E no pedestal que completa cinco.',
    'Embarque à direita e vença Vulcar.',
    'Use E na bigorna ao norte.','Use E no portal à direita da bigorna.'].map(title=>({id:makeId(),title}));
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:.6,spread:1.6,rate:11,lifetime:1.9,speed:1.3,size:.1,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:35,range:7},particles:dust(color)});
  const terrain={color:'#412c36',heights:Array.from({length:terrainGrid**2},(_,i)=>{
    const x=Math.abs(i%terrainGrid*2-32),z=Math.abs(Math.floor(i/terrainGrid)*2-32);
    if(x>8||z>26)return Math.min(10,Math.max(x-8,z-26)*(1+.25*Math.sin(i)));
    return z>6&&z<16?-4:0;
  }),materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
    const x=i%terrainPaintGrid-32,z=Math.floor(i/terrainPaintGrid)-32;
    if(Math.abs(x)>8)return '#39232e';
    if(Math.abs(Math.hypot(x,z+22)-4)<.5||Math.abs(x-(z<0?3:0))===2&&Math.abs(z)>4&&Math.abs(z)<19)return '#d48943';
    return (Math.floor(x/2)+Math.floor(z/2))%2?'#56404b':'#453547';
  })};
  add('empty',0,24,{id:arrival,behavior:'spawn',name:'Pátio das caldeiras'});
  for(const s of [-1,1]){
    add('empty',8*s,0,{behavior:'solid',y:-5,scale:3,scaleY:40,scaleZ:150});
    add('empty',0,27*s,{behavior:'solid',y:-5,scale:70,scaleY:40,scaleZ:3});
    for(let i=0;i<13;i++){
      const z=i*4-24;
      add('bank',s*8,z,{rotation:90,scale:1.3,color:'#76505b'});
      add('shards',s*9,z,{rotation:i*24,scale:1.6,color:'#ff6e24'});
    }
    for(const z of [20,1,-22]){
      add('kiln',s*7.4,z,{rotation:-s*76,components:{particles:{...dust('#ff9a32'),offset:5}}});
      add('empty',s*5.9,z,{name:'Calor da fornalha',components:glow('#ff5d16')});
      add('cog',s*6.1,z+1.6,{y:2.9,scale:.82});
    }
    for(const z of [24,4,-17.6])add('bloomheart',s*4.6,z,{name:'Flor de cinzas',components:{healOnTouch:{amount:50,consume:true},particles:dust('#8affbc')}});
    for(const [x,z] of [[0,16],[0,6],[3,-6],[3,-16]])add('lamp',x+s*2.47,z,{scale:.81});
  }
  for(const [x,z] of [[0,11],[3,-11]]){
    add('lava',0,z,{name:'Rio de magma',behavior:'hazard',color:'#ff470e',y:-1.6,scale:6,scaleY:1,scaleZ:4.75});
    add('lift',x,z+3.2,{behavior:'solid',y:-.48,activation:{channel:x?'carga':'pressao'},
      components:{path:{speed:2.8,repeat:'pingpong',startPause:3.5,points:[{x:0,y:0,z:-6.4,pause:3.5}]}}});
    add('empty',x,z,{name:'Reflexo do magma',components:glow('#ff5815')});
    for(let i=-3;i<=3;i++)add('empty',i*2,z+2*Math.sin(i),{y:-1,name:'Fagulhas',components:{particles:dust('#ffcb47')}});
  }
  add('hot',3.6,20,{activation:{channel:'vapor',startsDisabled:false},components:glow('#ff591c'),
    eventRules:[rule('interact',toggle('vapor',false),toggle('bloqueada',false),toggle('agua'),chime,say('Pressão liberada. Abra a água na válvula azul.'))]});
  add('cold',-3.6,20,{activation:{channel:'bloqueada',startsDisabled:false},
    eventRules:[rule('interact',say('A pressão está alta! Abra primeiro a válvula vermelha.'))]});
  add('cold',-3.6,20,{activation:{channel:'agua'},components:glow('#36dfff'),
    eventRules:[rule('interact',toggle('agua',false),toggle('pressao'),done(0),chime,say('Espere a plataforma encostar entre as lanternas. Suba e solte as teclas.'))]});
  for(const [z,x,speed] of [[2,-4,3.4],[-19,5,4.3]]){
    add('cog',x,z,{y:.83,components:{damageOnTouch:{amount:9,interval:1.2},
      path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.35}]}}});
  }
  add('kiln',-2.3,-5.6,{scale:.62});
  for(const x of [-2.8,-1.8])add('echo',x,-4.7,{scale:.56,color:'#ffc455'});
  [2,1,3].forEach((n,i)=>add('glyph'+n,(i-1)*4,-3,{activation:{channel:'mineral'},
    eventRules:[rule('interact',...(n===3?[toggle('mineral',false),toggle('carga'),done(2),chime,say('Carga completa. A segunda plataforma fica à direita.')]:
      [{action:'damagePlayer',amount:5},say('Só há '+(n+2)+' cristais. Faltam '+(3-n)+' para chegar a cinco.')]))]}));
  for(const [asset,x,z,hp,speed] of [['cinder',-4,0,88,3],['ironclad',4,0,132,2.6],['titan',0,-23,330,3.1]]){
    const boss=asset==='titan';
    const enemy=add(asset,x,z,{...(boss?{scale:1.48,activation:{channel:'carga'}}:{}),components:{
      pursue:{speed,stopDistance:boss?1:.68,vision:{range:boss?6:4.6,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount:boss?13:9,interval:boss?2:1.5},
      particles:dust('#ffa038')
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',done(3),toggle('nucleoTita'),chime,{action:'addScore',amount:6000},say('Vulcar caiu! Recolha o Núcleo da Forja na bigorna.')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'fundidores',value:1},{action:'addScore',amount:650},chime),
      {...rule('destroyed',done(1),toggle('mineral'),say('Escolha uma única carga para completar cinco cristais.')),variableCondition:{name:'fundidores',comparison:'eq',value:2}});
  }
  add('anvil',0,-25);
  add('spark',0,-25,{y:2.36,name:'Núcleo da Forja',activation:{channel:'nucleoTita'},components:glow('#ffba38'),
    eventRules:[rule('interact',chime,toggle('nucleoTita',false),toggle('fortaleza'),say('O Núcleo da Forja abriu a Fortaleza do Vazio à direita da bigorna.'),done(4))]});
  add('portal',4,-23,{name:'Fortaleza do Vazio',activation:{channel:'fortaleza'},components:glow('#c85eff'),
    eventRules:[rule('interact',{action:'changeScene',scene:fortressId,arrival:courtGate,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Forja dos Titãs',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:18,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:1.98,sun:2.32,sunColor:'#ffceac',sky:'#682e36',fog:true,visibility:41},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('Use E nas válvulas. As flores com cruz recuperam vida.'))]};
}
