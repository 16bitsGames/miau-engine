import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function abyss(makeId,id,arrival,forgeId,boilers){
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
  const objectives=['Memorize o símbolo central. Atravesse o espelho com cristais azuis.',
    'Desvie dos olhos e derrote os dois espectros.',
    'Encontre o segundo espelho falso. Use E na lembrança mais antiga.',
    'Vença Lete entre seus reflexos.',
    'Use E no Fragmento da Memória ao norte.','Use E no portal à direita do altar.'].map(title=>({id:makeId(),title}));
  const terrain={color:'#15142c',heights:Array.from({length:terrainGrid**2},(_,i)=>Math.abs(i%terrainGrid-16)>4?-7:0),
    materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
      const x=i%terrainPaintGrid-31.5,z=Math.floor(i/terrainPaintGrid)-31.5;
      const r=Math.hypot(x,z+21);
      if(Math.abs(x)>8)return '#14152c';
      if(Math.abs(r-5)<.45||Math.abs(x)>7)return '#8295d6';
      if(r<5)return '#53356d';
      return Math.sin(z*.7+x*.35)+Math.cos(x*1.9)>.25?'#393760':'#30284d';
    })};
  add('empty',0,26,{id:arrival,behavior:'spawn',name:'Margem do esquecimento'});
  for(const s of [-1,1]){
    add('empty',s*8,0,{behavior:'solid',y:-4,scale:3,scaleY:40,scaleZ:140});
    add('empty',0,s*28,{behavior:'solid',y:-4,scale:70,scaleY:40,scaleZ:3});
    for(let i=-5;i<=5;i++){
      const z=i*5;
      add('shards',s*7.55,z,{scale:1.15,rotation:32*i});
      add('cloud',s*10,z,{y:-3.8,color:'#725197',scale:2.2});
      add('elder',s*(11.2+Math.sin(i)),z,{y:-3,scale:1.02,color:'#8769b9'});
      if(i%2)add('empty',s*6.6,z,{name:'Ecos',components:{particles:dust('#d993ff')}});
    }
    for(const z of [26,4,-10,-18])add('bloomheart',s*5,z,{name:'Rosa da memória',components:{healOnTouch:{amount:50,consume:true},particles:dust('#7affba')}});
    for(const z of [12,-12]){
      add('rampart',4.8*s,z,{behavior:'solid',color:'#44396c'});
      add('lamp',s*2.5,z+1,{components:glow(s>0?'#d555ff':'#44ffff')});
    }
  }
  for(const [channel,z] of [['recordar',12],['passado',-12]]){
    add('astral-arch',0,z);
    add('radiance',0,z,{behavior:'solid',activation:{channel,startsDisabled:false}});
  }
  for(const [z,side] of [[20,-1],[-4,1]]){
    for(const i of [-1,0,1]){
      const x=i*5.4;
      if(i!==side)add('veil',x,z,{behavior:'solid'});
      else{
        const channel=z>0?'lembranca':'nevoa';
        add('veil',x,z,{name:'Passagem ilusória',activation:{channel,startsDisabled:false},
          eventRules:[rule('enter',toggle(channel,false),chime,say(z>0?'O reflexo sumiu. Use E no símbolo que estava no centro.':'Qual destas lembranças veio primeiro na viagem de Sol?'))]});
        for(const dz of [1.2,2.1,3])add('echo',x+.35*Math.sin(dz*3),z+dz,{scale:.36,components:dz===1.2?glow('#33ecff'):{}});
      }
    }
  }
  ['star','moon','sun'].forEach((key,i)=>add('sigil-'+key,(i-1)*5.4,20.8,
    {y:1.1,scale:.88,activation:{channel:'lembranca',startsDisabled:false},name:'Reflexo inicial'}));
  const wrong=[{action:'damagePlayer',amount:5},say('Uma memória falsa! Tente outro pedestal.')];
  ['sun','star','moon'].forEach((key,i)=>{
    add('sigil-'+key,(i-1)*5,15,{activation:{channel:'resposta',startsDisabled:false},
      eventRules:[rule('interact',...(key==='moon'?[toggle('resposta',false),toggle('recordar',false),done(0),chime,say('A Lua! O primeiro selo caiu.')]:wrong))]});
  });
  for(const [z,x,speed] of [[9,-5,3.6],[6,5,4.4],[-15,-5,4.9]]){
    add('eye',x,z,{components:{damageOnTouch:{amount:10,interval:1.25},particles:dust('#ff4769'),
      path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.4}]}}});
  }
  const relics=[['sandglass','Ampulheta das Estações'],['clock6','Relógio do Jardim'],['polaris','Estrela Polar']];
  relics.forEach(([asset,name],i)=>add(asset,(i-1)*5,-8,{name,y:i===2?1.35:0,activation:{channel:'reliquias'},
    eventRules:[rule('interact',...(i===2?[toggle('reliquias',false),toggle('passado',false),toggle('lete'),chime,done(2),
      say('A estrela veio antes do jardim. Siga a luz azul para achar a verdadeira Lete.')]:
      [{action:'damagePlayer',amount:5},say('O jardim veio depois do santuário. Qual objeto pertencia ao santuário?')]))]}));
  for(const x of [-4,4])add('lethe',x,-23,{name:'Reflexo de Lete',scale:1.4,activation:{channel:'lete'},
    eventRules:[rule('enter',say('É só um reflexo! Siga as partículas azuis.'))]});
  for(const [asset,x,z,hp,speed] of [['hush',-4,1,88,3],['mask',4,0,110,2.8],['lethe',0,-23,330,3.3]]){
    const boss=asset==='lethe';
    const enemy=add(asset,x,z,{...(boss?{scale:1.4,activation:{channel:'lete'}}:{}),components:{
      pursue:{speed,stopDistance:boss?1:.7,vision:{range:boss?7:5,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount:boss?13:9,interval:boss?2:1.5},
      ...glow(asset==='mask'?'#fa55bf':'#47eaff')
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',toggle('lete',false),done(3),toggle('fragmento'),chime,{action:'addScore',amount:5500},say('Os reflexos se desfizeram. Use E no fragmento!')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'ecos',value:1},{action:'addScore',amount:600},chime),
      {...rule('destroyed',done(1),toggle('reliquias'),say('Procure outro rastro de cristais azuis.')),variableCondition:{name:'ecos',comparison:'eq',value:2}});
  }
  add('altar',0,-26);
  add('echo',0,-26,{y:.48,scale:1.46,name:'Fragmento da Memória',activation:{channel:'fragmento'},components:glow('#81ffef'),
    eventRules:[rule('interact',chime,toggle('fragmento',false),toggle('forja'),say('O Fragmento da Memória abriu a Forja dos Titãs à direita do altar.'),done(4))]});
  add('portal',4,-23,{name:'Forja dos Titãs',activation:{channel:'forja'},components:glow('#ff6e23'),
    eventRules:[rule('interact',{action:'changeScene',scene:forgeId,arrival:boilers,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Abismo das Memórias',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:19,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:2.08,sun:2.3,sunColor:'#c1bcff',sky:'#241a45',fog:true,visibility:39},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('Guarde o símbolo do meio. Caminhe por dentro do espelho marcado pelos cristais azuis.'))]};
}
