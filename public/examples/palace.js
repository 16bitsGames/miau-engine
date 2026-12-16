import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function palace(makeId,id,arrival,timeId,spring){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=asset==='empty'?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const objectives=['Use E em dois pedestais que somem quatro cristais.',
    'Cruze o tabuleiro e derrote as duas peças reais.',
    'Complete a série da parede com E. Leia da esquerda para a direita.',
    'Vença Celeste na sala do trono.',
    'Use E no trono para receber a bênção das nuvens.','Use E no portal à direita do trono.'].map(title=>({id:makeId(),title}));
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:1,spread:1.5,rate:9,lifetime:2.5,speed:.8,size:.09,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:27,range:6},particles:dust(color)});
  const terrain={color:'#a5dbee',heights:Array.from({length:terrainGrid**2},(_,i)=>Math.abs(i%terrainGrid-16)>4?-6:0),
    materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
      const x=i%terrainPaintGrid-32,z=Math.floor(i/terrainPaintGrid)-32;
      if(Math.abs(x+.5)>8)return '#a5dbee';
      if(Math.abs(z)<11)return (Math.floor(x/2)+Math.floor(z/2))%2?'#425682':'#f5e2c5';
      if(Math.abs(x+.5)<2)return '#b03b64';
      if(Math.abs(x+.5)<3||Math.abs(x+.5)>7)return '#e9ab49';
      return '#fff1cc';
    })};
  add('empty',0,25,{id:arrival,behavior:'spawn',name:'Jardim da corte'});
  for(const s of [-1,1]){
    add('empty',s*8,0,{behavior:'solid',y:-4,scale:3,scaleY:40,scaleZ:140});
    add('empty',0,s*28,{behavior:'solid',y:-4,scale:70,scaleY:40,scaleZ:3});
    for(let i=-4;i<=4;i++){
      add('column',s*7.5,i*6,{scale:1.12});
      add(i%2?'bloom':'bush',s*7.18,i*6+1.56,{scale:.91});
      add('cloud',s*10,i*6,{y:-2,scale:2,rotation:i*30});
      if(i%2)add('dome',s*14,i*6,{y:-3,scale:1.65});
    }
    for(const z of [25,4,-9,-18])add('bloomheart',s*5,z,{name:'Rosa real',components:{healOnTouch:{amount:50,consume:true},particles:dust('#7affba')}});
    for(const z of [13,-12]){
      add('palace-wall',4.8*s,z,{behavior:'solid'});
      add('lamp',s*2.65,z+1,{components:glow('#ffbb48')});
    }
    add('dome',s*4.7,-26,{scale:1.3});
    add('bed',s*5,22);
  }
  for(const [channel,z] of [['jardim',13],['corte',-12]]){
    add('astral-arch',0,z);
    add('radiance',0,z,{behavior:'solid',activation:{channel,startsDisabled:false}});
  }
  // Each first choice leaves only the other two pedestals available.
  const values=[2,3,1];
  for(const first of [0,...values]){
    values.forEach((n,i)=>{
      if(first===n)return;
      const actions=[toggle('soma'+first,false)];
      if(!first)actions.push(toggle('soma'+n),chime,say('Você tem '+n+'. Escolha o segundo pedestal.'));
      else if(first+n===4)actions.push(toggle('jardim',false),chime,done(0),say('Quatro cristais! A corte espera no tabuleiro.'));
      else actions.push(toggle('soma0'),{action:'damagePlayer',amount:5},say('A soma deu '+(first+n)+'. Escolha novamente dois pedestais.'));
      add('glyph'+n,(i-1)*5,19,{activation:{channel:'soma'+first,startsDisabled:first!==0},eventRules:[rule('interact',...actions)]});
    });
  }
  for(const [z,x,speed] of [[10,-5,3.5],[7,5,4.2],[-15,-5,4.6]]){
    add(z===7?'grate':'ray',x,z,{components:{damageOnTouch:{amount:10,interval:1.25},particles:dust('#ff784f'),
      path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.4}]}}});
  }
  ['moon','star','sun','moon','star'].forEach((key,i)=>add('sigil-'+key,(i-2)*2.1,-11.5,{name:'Friso real',y:3.65,scale:.87}));
  ['sun','moon','star'].forEach((key,i)=>{
    const actions=key==='sun'?[toggle('friso',false),toggle('corte',false),toggle('rainha'),chime,done(2),say('A última peça entrou em jogo!')]:
      [{action:'damagePlayer',amount:5},say('Procure o grupo de três símbolos que se repete sobre a porta.')];
    add('sigil-'+key,(i-1)*5,-6,{activation:{channel:'friso'},eventRules:[rule('interact',...actions)]});
  });
  for(const [asset,x,z,hp,speed] of [['rook',-4,1,88,2.8],['bishop',4,-1,110,3.1],['regent',0,-23,308,3.25]]){
    const boss=asset==='regent';
    const enemy=add(asset,x,z,{...(boss?{scale:1.44,activation:{channel:'rainha'}}:{}),components:{
      pursue:{speed,stopDistance:boss?1:.7,vision:{range:boss?7:5,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount:boss?13:9,interval:boss?2:1.5},
      ...glow(asset==='bishop'?'#3399ff':'#ff8e44')
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',done(3),toggle('bencao'),chime,{action:'addScore',amount:4500},say('Xeque-mate! Use E no trono ao norte.')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'pecasReais',value:1},{action:'addScore',amount:500},chime),
      {...rule('destroyed',done(1),toggle('friso'),say('Qual símbolo vem depois dos cinco sobre a porta?')),variableCondition:{name:'pecasReais',comparison:'eq',value:2}});
  }
  add('throne',0,-26);
  add('polaris',0,-26,{name:'Bênção das nuvens',y:1.8,scale:.68,activation:{channel:'bencao'},components:glow('#ffe478'),
    eventRules:[rule('interact',chime,toggle('bencao',false),toggle('jardimTempo'),say('A Bênção das Nuvens abriu o Jardim do Tempo à direita do trono.'),done(4))]});
  add('portal',4,-23,{name:'Jardim do Tempo',activation:{channel:'jardimTempo'},components:glow('#78ffa5'),
    eventRules:[rule('interact',{action:'changeScene',scene:timeId,arrival:spring,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Palácio Celestial',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:19,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:1.72,sun:2.28,sunColor:'#fff1cc',sky:'#9edfff',fog:true,visibility:48},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('As rosas recuperam vida. Observe os cristais sobre cada pedestal.'))]};
}
