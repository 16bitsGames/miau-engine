import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function timeGarden(makeId,id,arrival,abyssId,shore){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=asset==='empty'?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:1,spread:1.5,rate:9,lifetime:2.5,speed:.8,size:.09,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:27,range:6},particles:dust(color)});
  const objectives=['São seis horas. Use E no relógio que marca três horas depois.',
    'Desvie das engrenagens e vença os dois guardiões.',
    'Use E na alavanca quando a estrela parar sobre o prisma verde.',
    'Derrote Aion no jardim das estações.',
    'Use E na ampulheta ao norte.','Use E no portal à direita da ampulheta.'].map(title=>({id:makeId(),title}));
  const terrain={color:'#398474',heights:Array.from({length:terrainGrid**2},(_,i)=>Math.max(0,Math.abs(i%terrainGrid-16)-4)*.55),
    materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
      const x=i%terrainPaintGrid-31.5,z=Math.floor(i/terrainPaintGrid)-31.5;
      const r=Math.min(Math.hypot(x,z-19),Math.hypot(x,z+21));
      if(Math.abs(r-5)<.48||Math.abs(x)<1.6)return '#ebbd76';
      if(r<5)return Math.floor((Math.atan2(z>0?z-19:z+21,x)+Math.PI)*6/Math.PI)%2?'#78b568':'#60a576';
      return Math.sin(x+z*.7)>.2?'#398474':'#4e966c';
    })};
  add('empty',0,25,{id:arrival,behavior:'spawn',name:'Entrada da primavera'});
  for(const s of [-1,1]){
    add('empty',s*8,0,{behavior:'solid',y:-4,scale:3,scaleY:40,scaleZ:140});
    add('empty',0,s*28,{behavior:'solid',y:-4,scale:70,scaleY:40,scaleZ:3});
    for(let i=-5;i<=5;i++){
      const z=i*5;
      add(z>12?'bloom':z>0?'oak':z>-12?'amber':'pine',s*(8.9+.46*Math.sin(i)),z,{scale:1.16,rotation:i*32});
      add('bed',s*6.9,z,{scale:.72,rotation:90});
      add('bush',s*7.1,z+1.8,{scale:.76});
      if(i%2===0)add('empty',s*6,z,{name:'Pólen',components:{particles:dust('#ffff95')}});
    }
    for(const z of [25,4,-10,-18])add('bloomheart',s*5,z,{name:'Rosa do tempo',components:{healOnTouch:{amount:50,consume:true},particles:dust('#7affba')}});
    for(const z of [13,-12]){
      add('empty',s*4.9,z,{behavior:'solid',y:-2,scale:12,scaleY:20,scaleZ:2,name:'Limite da sebe'});
      for(let i=0;i<3;i++)add('bush',s*(3+i*1.65),z,{scale:1.4});
      add('cog',s*2.25,z+.5,{y:3.3,scale:.74});
      add('lamp',s*3,z+1.3,{components:glow('#ffc75c')});
    }
    add('clock6',s*3,-26,{scale:1.4});
  }
  for(const [channel,z] of [['primavera',13],['inverno',-12]]){
    add('gate',0,z);
    add('seal',0,z,{behavior:'solid',activation:{channel,startsDisabled:false}});
  }
  for(const [i,hour] of [6,9,3].entries()){
    add('clock'+hour,(i-1)*5,19,{activation:{channel:'horas',startsDisabled:false},
      eventRules:[rule('interact',...(hour===9?[toggle('horas',false),toggle('primavera',false),chime,done(0),say('O verão chegou! Observe o ritmo das engrenagens.')]:
        [{action:'damagePlayer',amount:5},say('Observe o ponteiro curto e avance três horas a partir das seis.')]))]});
  }
  for(const [z,x,speed] of [[10,-5,3.2],[7,5,4.3],[-15,-5,4.9]]){
    add('cog',x,z,{y:.81,components:{damageOnTouch:{amount:10,interval:1.25},particles:dust('#ffb144'),
      path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.45}]}}});
  }
  add('lens-scarlet',-4,-9);
  add('lens-jade',4,-9);
  // The third waypoint closes the timing window just as the star leaves the green prism.
  const windowRule=(pathPoint,value)=>({...rule('pathArrival',{action:'setVariable',name:'instante',value}),pathPoint});
  add('polaris',-4,-9,{name:'Estrela do tempo',y:3.15,scale:.64,
    components:{path:{speed:3,repeat:'loop',startPause:1,points:[{x:8,y:0,z:0,pause:3},{x:7.94,y:0,z:0,pause:0}]}},
    eventRules:[windowRule(2,1),windowRule(3,0)]});
  add('lever',0,-5,{name:'Alavanca do tempo',activation:{channel:'relogioVerde'},eventRules:[
    {...rule('interact',toggle('relogioVerde',false),toggle('inverno',false),toggle('aion'),chime,done(2),say('O inverno chegou. Aion despertou!')),variableCondition:{name:'instante',comparison:'eq',value:1}},
    {...rule('interact',say('Espere a estrela parar à direita. Ela fica lá por três segundos.')),variableCondition:{name:'instante',comparison:'eq',value:0}}
  ]});
  for(const [asset,x,z,hp,speed] of [['bud',-4,1,88,3],['thorn',4,-1,110,2.6],['horus',0,-23,308,3.25]]){
    const boss=asset==='horus';
    const enemy=add(asset,x,z,{...(boss?{scale:1.44,activation:{channel:'aion'}}:{}),components:{
      pursue:{speed,stopDistance:boss?1:.7,vision:{range:boss?7:5,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount:boss?13:9,interval:boss?2:1.5},
      ...glow(asset==='thorn'?'#3399ff':'#ff8e44')
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',done(3),toggle('areia'),chime,{action:'addScore',amount:5000},say('O tempo voltou a correr! Use E na ampulheta.')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'ciclos',value:1},{action:'addScore',amount:550},chime),
      {...rule('destroyed',done(1),toggle('relogioVerde'),say('O outono abriu a alavanca. Aguarde a estrela sobre o verde.')),variableCondition:{name:'ciclos',comparison:'eq',value:2}});
  }
  add('altar',0,-26);
  add('sandglass',0,-26,{y:.47,activation:{channel:'areia'},components:glow('#ffe478'),
    eventRules:[rule('interact',chime,toggle('areia',false),toggle('abismo'),say('A Ampulheta das Estações abriu o Abismo das Memórias à direita do altar.'),done(4))]});
  add('portal',4,-23,{name:'Abismo das Memórias',activation:{channel:'abismo'},components:glow('#ac62ff'),
    eventRules:[rule('interact',{action:'changeScene',scene:abyssId,arrival:shore,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Jardim do Tempo',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:19,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:1.81,sun:2.32,sunColor:'#ffe5c1',sky:'#ffdba2',fog:true,visibility:44},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('As rosas recuperam vida. Use o ponteiro curto para ler as horas.'))]};
}
