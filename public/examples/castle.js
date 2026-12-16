import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function castle(makeId,id,arrival,templeId,atrium){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=asset==='empty'?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const objectives=['E nos selos: mudo de fase e reflito a luz do sol.',
    'Atravesse os espinhos e derrote os dois guardas.',
    'Leia a parede da direita para a esquerda. Repita nos selos com E.',
    'Vença Nox na sala do trono.','Use E no trono para libertar a aurora.','Use E no portal à direita do trono.'].map(title=>({id:makeId(),title}));
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:1,spread:1.2,rate:8,lifetime:2,speed:.65,size:.08,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:32,range:7},particles:dust(color)});
  const terrain={color:'#201833',heights:Array(terrainGrid**2).fill(0),
    materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
      const x=Math.abs(i%terrainPaintGrid-32+.5),z=Math.floor(i/terrainPaintGrid)-32+.5;
      if(x>8||Math.abs(z)>28)return '#201833';
      if(x<2)return Math.floor(z)%2?'#94254d':'#862047';
      if(x<3||Math.abs(Math.hypot(x,z+21)-4)<.42)return '#c08149';
      return (Math.floor(x/2)+Math.floor(z/2))%2?'#554c70':'#484363';
    })};
  add('empty',0,24,{id:arrival,behavior:'spawn',name:'Pátio da meia-noite'});
  for(const s of [-1,1]){
    for(let i=-4;i<=4;i++){
      add('rampart',8*s,i*6,{rotation:-90*s,behavior:'solid'});
      add('pine',11*s,i*6,{scale:1.7});
      if(i%2===0)add('obelisk',6.94*s,i*6,{scale:1.19});
    }
    for(const x of [-6,0,6])add('rampart',x,27*s,{behavior:'solid'});
    for(const z of [14,-12]){
      add('rampart',4.75*s,z,{behavior:'solid'});
      add('obelisk',1.92*s,z,{behavior:'solid',scale:1.13});
    }
    for(const z of [22,14.9,1,-11,-22]){
      add('lamp',s*(z===1?6:3),z,{components:glow(s<0?'#5dbaff':'#ff4278')});
    }
    for(const z of [24,4,-8,-17])add('bloomheart',s*5,z,{name:'Rosa de cura',components:{healOnTouch:{amount:45,consume:true},particles:dust('#8dffce')}});
    for(const z of [21,8,-6,-19,-25])add('shards',s*6,z,{scale:.95,rotation:24*s});
  }
  for(const [channel,z] of [['entrada',14],['trono',-12]])add('portcullis',0,z,{behavior:'solid',activation:{channel,startsDisabled:false}});
  const wrong=[{action:'damagePlayer',amount:5},say('O selo queimou! Tente outro símbolo.')];
  const symbols=['moon','star','sun'];
  symbols.forEach((key,i)=>{
    add('sigil-'+key,(i-1)*5,19,{activation:{channel:'charada',startsDisabled:false},
      eventRules:[rule('interact',...(i===0?[toggle('charada',false),toggle('entrada',false),chime,done(0),say('A Lua abriu a grade. Observe o ritmo dos espinhos.')]:wrong))]});
  });
  for(const [z,x,speed] of [[11,-4,2.9],[8,4,3.5],[-15,4,3.8]]){
    add('grate',x,z,{name:'Espinhos deslizantes',scale:1.27,components:{damageOnTouch:{amount:12,interval:1.2},
      particles:dust('#ff5d32'),path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.4}]}}});
  }
  // The wall reads Sun, Moon, Star. The floor must echo it in reverse.
  ['sun','moon','star'].forEach((key,i)=>add('sigil-'+key,(i-1)*3,-11.5,{y:2.8,scale:.86,name:'Inscrição do espelho'}));
  const order=['star','moon','sun'];
  order.forEach((answer,step)=>{
    symbols.forEach((key,i)=>{
      const correct=[toggle('eco'+step,false),chime];
      if(step===2)correct.push(toggle('trono',false),toggle('nox'),done(2),say('O espelho se partiu. Nox aguarda no trono.'));
      else correct.push(toggle('eco'+(step+1)),say(step===0?'Primeiro eco! Agora o centro da inscrição.':'Segundo eco! Falta a última luz.'));
      const miss=[toggle('eco'+step,false),toggle('eco0'),{action:'damagePlayer',amount:5},say('Sequência reiniciada. Comece pelo símbolo à direita na parede.')];
      add('sigil-'+key,(i-1)*5,-6,{activation:{channel:'eco'+step},eventRules:[rule('interact',...(key===answer?correct:miss))]});
    });
  });
  for(const [asset,x,z,hp,speed,amount] of [['shade',-4,1,66,2.8,9],['knight',4,-1,110,2.1,12],['noctis',0,-22,264,3.1,15]]){
    const boss=asset==='noctis';
    const enemy=add(asset,x,z,{...(boss?{scale:1.58,activation:{channel:'nox'}}:{}),components:{
      pursue:{speed,stopDistance:boss?1.1:.73,vision:{range:boss?7:5,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount,interval:boss?2:1.5},
      ...(boss?glow('#e43bff'):{particles:dust(asset==='shade'?'#5bffff':'#ff4493')})
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',done(3),toggle('auroraLivre'),chime,{action:'addScore',amount:2500},say('A noite recuou. Use E no trono!')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'guardas',value:1},{action:'addScore',amount:300},chime),
      {...rule('destroyed',done(1),toggle('eco0'),say('Espelho da noite: leia os três símbolos sobre a grade, da direita para a esquerda.')),variableCondition:{name:'guardas',comparison:'eq',value:2}});
  }
  add('altar',0,-25);
  add('sigil-sun',0,-25,{name:'Trono da aurora',y:.45,activation:{channel:'auroraLivre'},components:glow('#ffe565'),
    eventRules:[rule('interact',chime,toggle('auroraLivre',false),toggle('templo'),say('A aurora revelou o Templo da Luz. Use E no portal à direita.'),done(4))]});
  add('portal',4,-23,{name:'Templo da Luz',color:'#ffda65',activation:{channel:'templo'},components:{particles:dust('#ffdc61')},
    eventRules:[rule('interact',{action:'changeScene',scene:templeId,arrival:atrium,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Castelo das Sombras',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:18,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:1.87,sun:2.07,sunColor:'#acafff',sky:'#261c42',fog:true,visibility:41},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('O castelo cobra vida por cada erro. Use E nos pedestais e procure as rosas de cura.'))]};
}
