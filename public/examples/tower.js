import {guardian} from './dawn-kit.js';

export function tower(makeId,id,arrival,sanctuaryId,stars){
  const objects=[];
  const objectives=['E nos selos: primeiro a luz do dia, depois quem a encobre.',
    'Use E no arco norte para subir ao relógio.',
    'Desvie dos raios e derrote os dois guardiões.',
    'Quantas chamas flutuam atrás dos selos? Use E no número certo.',
    'Use E no arco para subir ao topo.',
    'Derrote Umbra, Senhora do Eclipse.',
    'Use E no astrolábio ao norte.','Use E no portal à direita do astrolábio.'].map(title=>({id:makeId(),title}));
  function add(asset,x,z,y,options={}){
    const assetId=['lava','empty'].includes(asset)?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:.9,spread:1,rate:10,lifetime:2,speed:.7,size:.1,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:24,range:6},particles:dust(color)});
  const wrong=[{action:'damagePlayer',amount:5},say('O relógio recuou. Tente de novo.')];
  add('empty',0,28,5,{id:arrival,behavior:'spawn',name:'Pátio do crepúsculo'});
  add('lava',0,0,0,{behavior:'hazard',name:'Abismo da noite',scale:22,scaleY:1,scaleZ:38,color:'#271936'});
  for(const [floor,z,y] of [[0,22,5],[1,0,11],[2,-22,17]]){
    add('eclipse-floor',0,z,y-4.46,{scale:2,behavior:'solid'});
    add('orrery',0,z-7.5,y+4.35,{scale:1.15});
    for(const s of [-1,1]){
      for(const k of [-6,-2,2,6]){
        add('obelisk',s*7.35,z+k,y,{scale:k<0?1.15:.7});
        add('cloud',s*11,z+k*1.4,y-4,{scale:2,rotation:k*25,color:'#996ebc'});
      }
      add('shards',s*6,z-6,y,{scale:1.25,components:glow(s===1?'#f94f92':'#72cfff')});
      add('bloomheart',s*5,z+6,y,{name:'Rosa da lua',components:{healOnTouch:{amount:50,consume:true},particles:dust('#9affbc')}});
      add('column',s*2.45,z-7,y,{scale:1.18});
    }
    if(floor<2)add('portal',0,z-6.5,y,{name:'Ascensor celeste',activation:{channel:'subir'+floor},components:glow('#ffe683'),
      eventRules:[rule('interact',chime,done(floor?4:1),{action:'teleportPlayer',x:0,y:y+6,z:z-16})]});
  }
  for(const [phase,answer] of ['sun','moon'].entries()){
    ['moon','star','sun'].forEach((key,i)=>{
      const success=phase?[toggle('sombra',false),toggle('subir0'),done(0),chime,say('Eclipse completo. Suba pelo arco dourado.')]:
        [toggle('dia',false),toggle('sombra'),chime,say('O Sol está aceso. Quem passa diante dele no eclipse?')];
      const miss=phase?[toggle('sombra',false),toggle('dia'),...wrong]:wrong;
      add('sigil-'+key,(i-1)*5,22,5,{activation:{channel:phase?'sombra':'dia',startsDisabled:phase===1},
        eventRules:[rule('interact',...(key===answer?success:miss))]});
    });
  }
  for(const [x,z,y,speed] of [[-4,25,5,2.9],[4,3.5,11,3.6],[-4,-17.8,17,4.1]]){
    add(y===11?'grate':'ray',x,z,y,{components:{damageOnTouch:{amount:10,interval:1.3},
      path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.25}]}}});
  }
  for(const s of [-1,1])add('spark',s*3,-5.7,12.8,{name:'Chama do relógio',activation:{channel:'horas'},components:{particles:dust('#ffcd50')}});
  [3,1,2].forEach((n,i)=>add('glyph'+n,(i-1)*5,-3,11,{activation:{channel:'horas'},
    eventRules:[rule('interact',...(n===2?[toggle('horas',false),toggle('subir1'),chime,done(3),say('O último arco se abriu!')]:wrong))]}));
  for(const [asset,x,z,y,hp,speed] of [['wisp',-4,0,11,88,3],['beetle',4,-1,11,110,2.6],['umbra',0,-24,17,286,3.15]]){
    const boss=asset==='umbra';
    const enemy=add(asset,x,z,y,{scale:boss?1.48:1,components:{
      pursue:{speed,stopDistance:boss?1:.72,vision:{range:boss?6:5,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount:boss?14:9,interval:boss?2:1.5},
      particles:dust(boss?'#ff63be':'#fff3bb')
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',done(5),toggle('astros'),chime,{action:'addScore',amount:3500},say('Umbra caiu! Alinhe os astros ao norte.')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'relogio',value:1},{action:'addScore',amount:400},chime),
      {...rule('destroyed',done(2),toggle('horas'),say('Conte as chamas douradas atrás dos pedestais.')),variableCondition:{name:'relogio',comparison:'eq',value:2}});
  }
  add('altar',0,-28,17);
  add('spark',0,-28,18.6,{name:'Astrolábio',activation:{channel:'astros'},components:glow('#ffdb88'),
    eventRules:[rule('interact',chime,toggle('astros',false),toggle('santuario'),say('O astrolábio abriu o Santuário das Estrelas à direita!'),done(6))]});
  add('portal',4,-26,17,{name:'Santuário das Estrelas',activation:{channel:'santuario'},components:glow('#86ddff'),
    eventRules:[rule('interact',{action:'changeScene',scene:sanctuaryId,arrival:stars,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Torre do Eclipse',category:'exploracao',objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:18,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:2.13,sun:2.39,sunColor:'#ffdcc1',sky:'#513369',fog:true,visibility:40},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('Use E nos selos. As rosas nas laterais recuperam vida.'))]};
}
