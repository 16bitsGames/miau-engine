import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function sanctuary(makeId,id,arrival,palaceId,gardenGate){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=asset==='empty'?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const objectives=['Use E nas três estrelas, da menor para a maior.',
    'Passe pelos cometas e derrote os dois vigias.',
    'Use E no único símbolo que não tem par.',
    'Vença Astra no círculo das estrelas.',
    'Use E na Estrela Polar ao norte.','Use E no portal à direita do altar.'].map(title=>({id:makeId(),title}));
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:1,spread:1.5,rate:9,lifetime:2.5,speed:.8,size:.09,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:27,range:6},particles:dust(color)});
  const terrain={color:'#141539',heights:Array.from({length:terrainGrid**2},(_,i)=>Math.abs(i%terrainGrid-16)>4?-6:0),
    materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
      const x=Math.abs(i%terrainPaintGrid-32+.5),z=Math.floor(i/terrainPaintGrid)-32+.5;
      const r=Math.min(Math.hypot(x,z+21),Math.hypot(x,z-19),Math.hypot(x,z+5));
      if(x>8)return '#141539';
      if(x>7||Math.abs(r-5)<.47)return '#d79856';
      if(r<2||Math.abs(x-2.5)<.3)return '#38579e';
      return (Math.floor(x/2)+Math.floor(z/2))%2?'#393363':'#302958';
    })};
  add('empty',0,25,{id:arrival,behavior:'spawn',name:'Caminho das constelações'});
  for(const s of [-1,1]){
    add('empty',s*8,0,{behavior:'solid',y:-4,scale:3,scaleY:40,scaleZ:140});
    add('empty',0,s*28,{behavior:'solid',y:-4,scale:70,scaleY:40,scaleZ:3});
    for(let i=-4;i<=4;i++){
      add('column',s*7.55,i*6,{scale:i%2?.85:1.12,color:'#6c79bb'});
      add('shards',s*7,i*6+2,{scale:.83,rotation:i*37,components:{particles:dust('#95dfff')}});
      add('cloud',s*(11+i%3),i*6,{y:-4,scale:2,color:'#7661b5'});
      for(let j=0;j<3;j++)add('polaris',s*(10+j*2),i*6+j*1.5,{y:Math.sin(i*23+j)*3,scale:.12+.08*j});
    }
    for(const z of [25,4,-9,-18])add('bloomheart',s*5,z,{name:'Orquídea lunar',components:{healOnTouch:{amount:50,consume:true},particles:dust('#7affba')}});
    for(const z of [13,-12]){
      add('rampart',4.8*s,z,{behavior:'solid',color:'#525888'});
      add('lamp',s*2.7,z+1,{components:glow(s===1?'#ec54df':'#4bdcff')});
    }
  }
  for(const [channel,z] of [['via',13],['orbita',-12]]){
    add('astral-arch',0,z);
    add('radiance',0,z,{behavior:'solid',activation:{channel,startsDisabled:false}});
  }
  const sizes=[.33,.69,1.09],positions=[5,-5,0];
  for(let step=0;step<3;step++){
    for(let n=step;n<3;n++){
      const correct=[toggle('serie'+step,false),chime];
      if(step===2)correct.push(toggle('via',false),done(0),say('A constelação se completou. Cuidado com os cometas!'));
      else correct.push(toggle('serie'+(step+1)),say('Agora procure a menor estrela restante.'));
      const miss=[{action:'damagePlayer',amount:5},say('Sequência reiniciada. Compare o tamanho das estrelas.')];
      if(step)miss.push(toggle('serie'+step,false),toggle('serie0'));
      add('polaris',positions[n],19,{y:1.4,scale:sizes[n],name:'Estrela da constelação',
        activation:{channel:'serie'+step,startsDisabled:step!==0},eventRules:[rule('interact',...(step===n?correct:miss))]});
    }
  }
  for(const x of positions)add('glyph1',x,19,{scale:.55});
  for(const [z,x,speed] of [[10,-5,3.6],[7,5,4.3],[-15,-5,4.8],[-22,5,2.7]]){
    add('comet',x,z,{components:{damageOnTouch:{amount:9,interval:1.25},particles:dust('#ff8751'),
      path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.35}]}}});
  }
  ['star','sun','star','moon','sun'].forEach((key,i)=>{
    const actions=key==='moon'?[toggle('pares',false),toggle('orbita',false),toggle('astra'),chime,done(2),say('A lua solitária abriu o observatório!')]:
      [{action:'damagePlayer',amount:5},say('Este símbolo se repete. Observe os cinco pedestais.')];
    add('sigil-'+key,(i-2)*3,-6,{activation:{channel:'pares'},eventRules:[rule('interact',...actions)]});
  });
  for(const [asset,x,z,hp,speed] of [['nebula',-4,1,88,3],['satellite',4,-1,110,2.5],['astra',0,-23,286,3.15]]){
    const boss=asset==='astra';
    const enemy=add(asset,x,z,{...(boss?{scale:1.46,activation:{channel:'astra'}}:{}),components:{
      pursue:{speed,stopDistance:boss?1:.7,vision:{range:boss?7:5,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount:boss?14:9,interval:boss?2:1.5},
      ...glow(asset==='satellite'?'#42ffe4':'#ff55bf')
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',done(3),toggle('polar'),chime,{action:'addScore',amount:4000},say('A Estrela Polar voltou a brilhar. Use E no altar!')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'estelares',value:1},{action:'addScore',amount:450},chime),
      {...rule('destroyed',done(1),toggle('pares'),say('Encontre o símbolo solitário entre os cinco pedestais.')),variableCondition:{name:'estelares',comparison:'eq',value:2}});
  }
  add('altar',0,-26);
  add('astral-arch',0,-27);
  add('polaris',0,-26,{y:1.9,scale:1.18,activation:{channel:'polar'},components:glow('#ffe478'),
    eventRules:[rule('interact',chime,toggle('polar',false),toggle('palacio'),say('A Estrela Polar abriu o Palácio Celestial à direita do altar!'),done(4))]});
  add('portal',4,-24,{name:'Palácio Celestial',activation:{channel:'palacio'},components:glow('#ffce65'),
    eventRules:[rule('interact',{action:'changeScene',scene:palaceId,arrival:gardenGate,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Santuário das Estrelas',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:18,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:2.17,sun:2.39,sunColor:'#c2bbff',sky:'#211948',fog:true,visibility:42},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('As orquídeas nas laterais recuperam vida. Cada erro nos enigmas custa 5 pontos.'))]};
}
