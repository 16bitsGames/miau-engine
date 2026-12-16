import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid,terrainHeight} from '../terrain.js';
import {vectorElement} from '../vector-graphics.js';

function forestTerrain(){
  const heights=Array.from({length:terrainGrid**2},(_,i)=>{
    const x=i%terrainGrid*2-32,z=Math.floor(i/terrainGrid)*2-32;
    return Math.min(8,Math.max(0,Math.abs(x)-12,Math.abs(z)-18)*(.49+.16*Math.sin(x+z*.6)));
  });
  const materials=Array.from({length:terrainPaintGrid**2},(_,i)=>{
    const x=i%terrainPaintGrid-32,z=Math.floor(i/terrainPaintGrid)-32;
    const wave=Math.sin(x*1.35+z*.47)+Math.cos(z*1.21-.31*x);
    const path=Math.min(Math.abs(x-.84*Math.sin(z*.63))-1.77, Math.hypot(x,z+10)-5.19,
      Math.abs(Math.hypot(x,z-2)-6.4)-1.65);
    return path+wave*.3<0&&Math.abs(z)<18 ? (wave>0?'#826687':'#715e83')
      : wave>.65?'#328273':wave<-.7?'#144858':'#216566';
  });
  return {color:'#237062',heights,materials};
}

export function whispers(makeId,id,arrival,ruinsId,steps){
  const terrain=forestTerrain(),objects=[];
  const add=(asset,x,z,extra={})=>{
    const obj={id:makeId(),assetId:asset==='empty'?'empty':'dawn-'+asset,x,z,y:terrainHeight(terrain,x,z),rotation:0,scale:1,behavior:'decor',...extra};
    objects.push(obj);
    return obj;
  };
  const light=(color,height=1,intensity=21,range=6)=>({color,height,intensity,range});
  const motes=(color,offset=0,spread=1.45)=>({color,offset,spread,rate:8,lifetime:2.6,speed:.69,size:.093,gravity:0});
  const rule=(event,actions,extra={})=>({event,chance:100,interval:1,actions,...extra});
  const sound=sound=>({action:'playSound',sound}),say=text=>({action:'showMessage',text});
  const enable=channel=>({action:'enable',execution:'all',channel});
  const objectives=['Derrote as quatro sombras na trilha e nos dois desvios.','Vença a Sentinela na clareira ao norte.','Use E no cristal verde da clareira.','E no arco dourado à direita do cristal.'].map(title=>({id:makeId(),title}));
  const complete=i=>({action:'completeObjective',target:objectives[i].id});
  add('empty',0,14,{id:arrival,behavior:'spawn',name:'Trilha da aurora'});
  for(const s of [-1,1]){
    add('empty',12*s,0,{behavior:'solid',y:-4,scale:3,scaleY:40,scaleZ:110,name:'Limite do bosque'});
    add('empty',0,17*s,{behavior:'solid',y:-4,scale:74,scaleY:40,scaleZ:3,name:'Limite da mata'});
    for(let n=0;n<10;n++){
      const z=n*4-18,x=s*(13.2+Math.sin(n*9));
      add('elder',x,z,{rotation:n*32,scale:1.06+(n%3)*.17});
      add('pine',x*1.32,z+1.5,{scale:1.8});
      add('fern',s*(9.63+Math.cos(n*3)),z+1,{scale:1.43});
    }
    for(const [x,z,k] of [[5.62,13.25,.75],[7.9,12,1.1],[9.6,6,1.05],[3.28,2,.58],[10,-3,.84],[5,-5,.79],[8,-12,1],[4,-17,1.32],[1,-20,1.17]]){
      add('elder',s*x,z,{rotation:s*x*14,scale:k});
      add('fern',s*(x-.71),z+.58,{scale:1.37});
    }
    for(const [x,z,k] of [[3.86,11,1.12],[7.8,8,1.15],[2.6,3.4,.74],[8.74,1,1.03],[4.21,-3,.84],[8,-9,1.1],[5,-14,.96]]){
      add('cap',x*s,z+(s>0 ? .56:0),{rotation:12*s,scale:k*(s>0 ? .88:1),components:{particles:motes('#ffb4fb',.68),...([11,1,-9].includes(z)?{light:light('#ff4aae',1.88,26)}:{})}});
    }
    for(const [x,z] of [[5.9,13],[4.51,7],[9,-2],[5.3,-7],[4,-12.4]]){
      add('shards',s*x,z,{scale:.72,rotation:s*31,components:z===7||z===-7 && s===1?{light:light('#48ffe9',1.36,22),particles:motes('#87ffe3')}:{}});
    }
    for(const [x,z] of [[4.6,16],[2.56,10],[5.56,6],[8.23,3],[7.18,-3.1],[4.65,-8],[5.8,-12]]){
      add('bank',x*s,z,{scale:.78,rotation:s*49});
    }
    add('cap',s*4.24,s<0?16.72:16.05,{scale:s<0?1.25:1.04,rotation:s*33,components:{particles:motes('#ffaafa',.69)}});
    add('cap',s*2.1,15.4,{scale:.54,rotation:s*65});
    add('fern',s*3,16.85,{scale:1.62});
    add('fern',s*2.85,12.3);
    add('fern',s*2.45,-3.62);
    add('shards',s*6,16,{scale:.96});
    add('bloomheart',s*6,5,{name:'Flor de cura',components:{healOnTouch:{amount:35,consume:true},particles:motes('#a8ff84',.8,.38)}});
  }
  add('bloomheart',3.48,-5.67,{name:'Flor de cura',components:{healOnTouch:{amount:35,consume:true},particles:motes('#a8ff84',.8,.38)}});
  add('empty',0,10,{name:'Vagalumes da trilha',components:{particles:motes('#faff91',.24,3),light:light('#ffbb62',3.7,29,7)}});
  for(const z of [13,8,-4])add('walk',.36,z,{scale:.65,color:'#9eb0c9'});
  add('altar',0,-13.5,{components:{particles:motes('#61eaca',.86,2)}});
  add('portal',0,-13.39,{name:'Cristal da floresta',activation:{channel:'cristal'},components:{
    particles:motes('#91ff7e',1),light:light('#46ffb5',2,49,8)},eventRules:[
    rule('interact',[sound('chime'),enable('ruinas'),{action:'disable',channel:'cristal',execution:'all'},say('O cristal abriu as Ruínas Antigas. Use E no arco à direita.'),complete(2)])
  ]});
  add('gate',4.7,-13.4,{name:'Passagem das Ruínas',activation:{channel:'ruinas'},components:{particles:motes('#ffde70',1)},
    eventRules:[rule('interact',[{action:'changeScene',scene:ruinsId,arrival:steps,keepHealth:true,keepInventory:true,keepScore:true}])]});
  const enemies=[
    ['ooze',0,8,2,4.9,44,8],
    ['spore',-6,2,2.45,4.5,66,11],
    ['spore',6,2,2.45,4.5,66,11],
    ['ooze',0,-3.3,2.8,4.9,44,8],
    ['warden',0,-10,2.14,10,132,13]
  ];
  for(const [asset,x,z,speed,range,hp,amount] of enemies){
    const boss=asset==='warden';
    const enemy=add(asset,x,z,{
      ...(boss?{activation:{channel:'sentinela'}}:{}),
      components:{pursue:{speed,stopDistance:boss?1.46:.86,vision:{range,angle:360}},damageOnTouch:{amount,interval:boss?1.55:1.28},
        health:{health:hp,hide:true,showBar:true,damage:{}},
        ...(x?{path:{speed:.81,repeat:'pingpong',startPause:.5,points:[{x:0,y:0,z:-1.7,pause:.6}]}}:{}),
        ...(boss?{particles:motes('#ff765e',1.7),light:light('#ff3f79',2.5,19)}:{})}
    });
    enemy.eventRules=[rule('receiveHit',[{action:'alertPursuer',target:enemy.id}])];
    if(boss)enemy.eventRules.push(rule('destroyed',[{action:'addScore',amount:500},sound('chime'),complete(1),enable('cristal'),say('O selo se desfez! Use E no cristal ao norte.')]));
    else enemy.eventRules.push(rule('destroyed',[{action:'addVariable',name:'sombras',value:1},{action:'addScore',amount:100},sound('pickup')]),
      rule('destroyed',[complete(0),enable('sentinela'),sound('alert'),say('A Sentinela despertou na clareira ao norte!')],{variableCondition:{name:'sombras',comparison:'eq',value:4}}));
  }
  const draw=(type,name,x,y,w,h,fill,extra={})=>vectorElement(makeId(),type,{name,x,y,w,h,fill,...extra});
  return {id,name:'Floresta dos Sussurros',category:'exploracao',objects,terrain,objectives,
    playerSettings:{health:100,weapon:null,speed:5,camera:'elevated',cameraDistance:16,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:2.35,sun:2.19,sunColor:'#aaa6fe',sky:'#34305c',fog:true,visibility:39},
    hud:{inventory:false,health:false,points:false,collectibles:false,objectives:false,objectivesAtStart:true},
    vector:{mode:'hud',elements:[
      draw('rect','Painel do bosque',14,54,313,71,'#15162f',{alpha:.94,stroke:'#74e9d9',strokeWidth:1}),
      draw('text','Região',24,60,285,19,'#91ffdf',{fontSize:13,text:'FLORESTA DOS SUSSURROS   ·   {{var:sombras}} / 4'}),
      draw('bar','Vitalidade',24,81,212,9,'#fb6587',{stroke:'#47284b'}),
      draw('text','Vida',248,75,68,18,'#fff0ed',{fontSize:12,text:'{{vida}} / 100'}),
      draw('text','Objetivo',24,99,290,18,'#f9e8c2',{fontSize:11,text:'{{objetivo}}'})
    ]},
    sceneRules:[rule('start',[say('Clique ou use F para golpear de perto. As flores com uma cruz recuperam vida.')])]
  };
}
