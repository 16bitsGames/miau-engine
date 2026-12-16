import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function temple(makeId,id,arrival,towerId,patio){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=asset==='empty'?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const objectives=['E no altar sem chama entre as três colunas de luz.',
    'Evite os raios e derrote os dois vigias.',
    'Misture duas tintas para obter verde. Use E nos prismas.',
    'Derrote Hélion no santuário.',
    'Use E no Sol do Meio-Dia.','Use E no portal à direita do altar.'].map(title=>({id:makeId(),title}));
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:1,spread:.8,rate:12,lifetime:2,speed:1,size:.1,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:35,range:6},particles:dust(color)});
  const terrain={color:'#61cbca',heights:Array(terrainGrid**2).fill(0),
    materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
      const x=Math.abs(i%terrainPaintGrid-32+.5),z=Math.floor(i/terrainPaintGrid)-32+.5;
      const r=Math.hypot(x,z+21);
      if(x>8||Math.abs(z)>28)return '#42acb2';
      if(x>7||x<1||Math.abs(r-4)<.54)return '#229c9c';
      if(x<2||Math.abs(r-5)<.55)return '#efa945';
      return (Math.floor(x/2)+Math.floor(z/2))%2?'#f8dcad':'#efd29e';
    })};
  add('empty',0,24,{id:arrival,behavior:'spawn',name:'Átrio do nascente'});
  for(const s of [-1,1]){
    add('empty',s*8,0,{behavior:'solid',y:-4,scale:3,scaleY:40,scaleZ:130});
    add('empty',0,s*27,{behavior:'solid',y:-4,scale:60,scaleY:40,scaleZ:3});
    for(let i=-4;i<=4;i++){
      add('column',s*7.6,i*6,{scale:i%2?1:1.32});
      add(i%2?'bloom':'pine',s*11,i*6,{scale:1.43});
      add('bed',s*7,i*6+1.6,{scale:.65,rotation:90});
    }
    for(const z of [14,-12]){
      for(let i=0;i<5;i++)add('column',s*(2.05+i*1.43),z,{behavior:'solid',scale:i===0?1.26:.93});
    }
    for(const z of [24,4,-9,-18])add('bloomheart',s*5,z,{name:'Lírio de cura',components:{healOnTouch:{amount:50,consume:true},particles:dust('#73ff9b')}});
    for(const z of [16,1,-14,-24])add('bush',s*6,z);
  }
  for(const [channel,z] of [['aurora',14],['zenite',-12]])add('radiance',0,z,{behavior:'solid',activation:{channel,startsDisabled:false}});
  const penalty=[{action:'damagePlayer',amount:5},say('Esse altar já está aceso. Procure o que não tem faíscas.')];
  for(const x of [-5,0,5]){
    const dark=x===5;
    add('glyph1',x,19,{name:'Altar do fogo',activation:{channel:'fogo',startsDisabled:false},
      components:dark?{}:glow('#ff9c24'),eventRules:[rule('interact',...(dark?[toggle('fogo',false),toggle('aurora',false),chime,done(0),say('O átrio se abriu! Espere os raios passarem.')]:penalty))]});
    if(!dark)add('spark',x,19,{y:2.8,activation:{channel:'fogo',startsDisabled:false}});
  }
  for(const [z,x,speed] of [[11,-4,3.1],[8,4,4.2],[-15,-4,4.5]]){
    add('ray',x,z,{components:{damageOnTouch:{amount:11,interval:1.2},particles:dust('#ff2956'),
      path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.35}]}}});
  }
  add('lens-jade',0,-12,{y:3.38,name:'Cor desejada'});
  for(const [key,x,color] of [['aqua',-5,'#4177ff'],['scarlet',0,'#ff3050'],['amber',5,'#ffdd22']]){
    const actions=key==='scarlet'?[{action:'damagePlayer',amount:5},say('O vermelho não faz parte desta mistura.')]:
      [toggle(key,false),toggle('luz'+key),{action:'addVariable',name:'tintas',value:1},chime,say('Uma tinta coletada. Escolha a outra cor.')];
    add('lens-'+key,x,-6,{activation:{channel:key},eventRules:[rule('interact',...actions)]});
    if(key!=='scarlet')add('empty',x,-6,{name:'Luz do prisma',activation:{channel:'luz'+key},components:glow(color)});
  }
  for(const [asset,x,z,hp,speed,amount] of [['mote',-4,1,66,3,8],['oracle',4,-1,110,2.4,10],['helios',0,-22,264,3.25,14]]){
    const boss=asset==='helios';
    const enemy=add(asset,x,z,{...(boss?{scale:1.49,activation:{channel:'guardiao'}}:{}),components:{
      pursue:{speed,stopDistance:boss?1:.72,vision:{range:boss?7:5,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount,interval:boss?2:1.5},
      ...glow(asset==='oracle'?'#4bffff':'#ff8e23')
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',done(3),toggle('solLivre'),chime,{action:'addScore',amount:3000},say('O sol está livre. Use E no altar ao norte!')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'vigias',value:1},{action:'addScore',amount:350},chime),
      {...rule('destroyed',done(1),toggle('amber'),toggle('aqua'),toggle('scarlet'),say('Quais duas tintas formam o verde do prisma sobre a barreira?')),variableCondition:{name:'vigias',comparison:'eq',value:2}});
  }
  add('altar',0,-25);
  add('sigil-sun',0,-25,{name:'Sol do Meio-Dia',y:.45,activation:{channel:'solLivre'},components:glow('#fff18c'),
    eventRules:[rule('interact',chime,toggle('solLivre',false),toggle('torre'),say('O Sol do Meio-Dia abriu a Torre do Eclipse à direita do altar!'),done(4))]});
  add('portal',4,-23,{name:'Torre do Eclipse',color:'#ba74ff',activation:{channel:'torre'},components:glow('#aa57ff'),
    eventRules:[rule('interact',{action:'changeScene',scene:towerId,arrival:patio,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Templo da Luz',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:18,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:1.63,sun:2.28,sunColor:'#fff0cc',sky:'#ffe1af',fog:true,visibility:44},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('Procure as flores de cura ao lado da entrada. Cada erro custa vida.')),
      {...rule('update',{action:'setVariable',name:'tintas',value:3},toggle('scarlet',false),toggle('zenite',false),toggle('guardiao'),done(2),say('O verde abriu a barreira. Hélion despertou!')),variableCondition:{name:'tintas',comparison:'eq',value:2}}]};
}
