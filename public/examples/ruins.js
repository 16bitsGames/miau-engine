import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function ruins(makeId,id,arrival,caveId,gallery){
  const objects=[];
  function add(asset,x,z,options={}){
    const o={id:makeId(),assetId:asset==='empty'?asset:'dawn-'+asset,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const objectives=[
    'E nos selos: sou o único número par.',
    'E nos selos: tenho um a mais que a resposta anterior.',
    'Derrote Kairós, o Rei do Eclipse.',
    'Use E no coração solar ao norte.', 'Use E no portal violeta à esquerda do altar.'
  ].map(title=>({id:makeId(),title}));
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const glow=color=>({light:{color,height:2,intensity:23,range:6},particles:{color,offset:1,spread:1,rate:7,lifetime:2,speed:.7,size:.1,gravity:0}});
  const terrain={color:'#996057',heights:Array(terrainGrid**2).fill(0),materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
    const x=i%terrainPaintGrid-32,z=Math.floor(i/terrainPaintGrid)-32;
    const radius=Math.floor(Math.hypot(x,z+11));
    if(radius===5||radius===2||Math.abs(x)===7)return '#efae55';
    if(Math.abs(x)>8||Math.abs(z)>18)return '#483651';
    return (Math.floor(x/2)+Math.floor(z/2))%2?'#ad6960':'#bc7961';
  })};
  add('empty',0,16,{id:arrival,behavior:'spawn',name:'Escadaria do poente'});
  for(const s of [-1,1]){
    add('empty',s*9,0,{behavior:'solid',y:-4,scale:3,scaleY:40,scaleZ:110});
    add('empty',0,s*19,{behavior:'solid',y:-4,scale:74,scaleY:40,scaleZ:3});
    for(let i=0;i<13;i++){
      const z=18-i*3;
      add('obelisk',s*8,z,{scale:i%3?1:1.48});
      add('bank',s*9,z,{rotation:90});
      add(i%2?'pine':'shards',s*11,z,{scale:1.9});
      if(i%2)add('fern',s*7,z+.5,{scale:1.3});
    }
    for(const z of [14,3,-8])add('bloomheart',s*6,z,{components:{healOnTouch:{amount:40,consume:true},particles:glow('#abff83').particles}});
    for(const z of [6,-5]){
      for(let i=0;i<5;i++)add('obelisk',s*(2.6+i*1.38),z,{behavior:'solid',scale:1.08});
      add('lamp',s*2.2,z+1,{components:glow('#ff9f32')});
    }
    add('obelisk',s*3,-16,{scale:1.5});
    add('shards',s*4,-15,{scale:1.35});
  }
  for(const [i,z] of [6,-5].entries()){
    const lock='porta'+i,group='enigma'+i;
    add('gate',0,z);
    add('seal',0,z,{behavior:'solid',activation:{channel:lock,startsDisabled:false}});
    for(const [j,n] of (i?[1,2,3]:[2,3,1]).entries()){
      const x=(j-1)*5;
      const success=[toggle(group,false),toggle(lock,false),toggle(i?'rei':'enigma1',true),chime,
        say(i?'O eclipse começou. Kairós despertou!':'Dois! Grave esse número e atravesse o arco.'),done(i)];
      add('glyph'+n,x,z+4,{name:'Selo '+n,activation:{channel:group,startsDisabled:i===1},
        components:{particles:glow('#ffdb63').particles},
        eventRules:[rule('interact',...(n===2+i?success:[{action:'damagePlayer',amount:6},say('O selo queimou! Conte os cristais sobre cada pedestal.')]))]});
    }
  }
  for(const [x,z] of [[-2,4],[2,1],[0,-7]])add('grate',x,z,{components:{
    damageOnTouch:{amount:12,interval:1},particles:glow('#ff562b').particles,
    path:{startPause:0,speed:2.4,repeat:'pingpong',points:[{x:x?-2*x:4,y:0,z:0,pause:.25}]}
  }});
  const king=add('eclipse',0,-12,{activation:{channel:'rei'},components:{
    ...glow('#ff5043'),pursue:{speed:2.65,stopDistance:1.45,vision:{range:10,angle:360}},
    health:{health:198,hide:true,showBar:true,damage:{}},damageOnTouch:{amount:14,interval:1.8}
  }});
  king.eventRules=[rule('receiveHit',{action:'alertPursuer',target:king.id}),
    rule('destroyed',done(2),toggle('solar',true),chime,{action:'addScore',amount:1000},say('A coroa caiu. Desperte o coração solar!'))];
  add('altar',0,-16);
  add('spark',0,-16,{y:1.6,scale:1.6,name:'Coração solar',activation:{channel:'solar'},components:glow('#ffcb46'),
    eventRules:[rule('interact',chime,toggle('solar',false),toggle('cavernas',true),say('O Coração Solar revelou uma passagem à esquerda do altar. Use E para entrar.'),done(3))]});
  add('portal',-5,-14,{name:'Cavernas de Cristal',color:'#cb70ff',activation:{channel:'cavernas'},components:glow('#a760ff'),
    eventRules:[rule('interact',{action:'changeScene',scene:caveId,arrival:gallery,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Ruínas Antigas',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:17,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:2.1,sun:2.5,sunColor:'#ffdb9e',sky:'#dc827a',fog:true,visibility:42},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('Conte os cristais e use E no pedestal correto. Cada erro custa vida.'))]};
}
