import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function heartOfLumina(makeId,id,arrival,credits){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=['empty','lava'].includes(asset)?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const objectives=[
    'I · Quebre a couraça de Umbriel.',
    'Use E na Lua para entrar no espelho.',
    'II · Siga as faíscas azuis e vença a forma verdadeira.',
    'Use E no Sol para iniciar o último eclipse.',
    'III · Desvie dos cometas e derrote Umbriel.',
    'Use E no coração para devolver a luz à vila.',
    'Converse com Lua usando E.'
  ].map(title=>({id:makeId(),title}));
  const dust=color=>({color,offset:1,spread:1.4,rate:12,lifetime:2.5,speed:.85,size:.1,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:32,range:7},particles:dust(color)});
  const terrain={color:'#46315c',heights:Array(terrainGrid**2).fill(0),materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
    const x=i%terrainPaintGrid-31.5,z=Math.floor(i/terrainPaintGrid)-31.5;
    if(x>0)return Math.abs(x-17)<2||Math.abs(z)<2?'#f5c579':'#85bd5f';
    const r=Math.hypot(x+14,z);
    if([4,8,11].some(k=>Math.abs(r-k)<.46))return '#e5af68';
    return r>11?'#231835':Math.floor(Math.atan2(z,x+14)*6/Math.PI)%2?'#573d72':'#3c315d';
  })};
  // Keep the arena and the village in one scene so the final conversation ends the same mission.
  const arena=(asset,x,z,opts)=>add(asset,x-14,z,opts);
  const home=(asset,x,z,opts)=>add(asset,x+17,z,opts);
  arena('empty',0,8,{id:arrival,behavior:'spawn',name:'Portas do coração'});
  for(const s of [-1,1]){
    for(const place of [arena,home]){
      place('empty',s*11,0,{behavior:'solid',y:-4,scale:3,scaleY:40,scaleZ:60});
      place('empty',0,s*12,{behavior:'solid',y:-4,scale:50,scaleY:40,scaleZ:3});
    }
    for(const z of [-10,-5,0,5,10]){
      arena('void-spire',s*11,z,{scale:.89,rotation:-s*38});
      arena('shards',s*9.5,z,{components:{particles:dust('#de9eff')}});
      home(z>0?'bloom':'oak',s*10,z,{rotation:27*z});
    }
    for(const z of [-10,10])arena('obelisk',s*4,z,{scale:1.22});
    arena('lamp',s*3,7,{components:glow(s>0?'#ff8055':'#56ccff')});
    for(const z of [8,0,-6])arena('bloomheart',s*6,z,{name:'Rosa da aurora',components:{healOnTouch:{amount:50,consume:true},particles:dust('#8affba')}});
    arena('orrery',s*6,-10,{y:3.1});
    home('lamp',s*2.6,3,{components:glow('#ffad47')});
    home('bed',s*3,1);
    home('bloom',s*6,5,{components:{particles:{...dust('#ffbad3'),offset:4,speed:-.6}}});
    home('walk',s*5,0,{rotation:90});
  }
  arena('astral-arch',0,-10);
  arena('altar',0,-9);
  arena('heart',0,-9,{y:2.9,color:'#6c4889',activation:{channel:'prisao',startsDisabled:false}});
  const heal={action:'healPlayer',amount:100};
  for(const [phase,hp,speed,amount,interval] of [[1,198,2.3,13,1.9],[2,220,3.4,12,1.8],[3,286,3.85,13,1.85]]){
    const boss=arena('umbriel'+phase,0,-5,{scale:phase===3?1.35:1.24,activation:{channel:'forma'+phase,startsDisabled:phase!==1},
      components:{pursue:{speed,stopDistance:1,vision:{range:phase===1?10:19,angle:360}},
        health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount,interval},
        ...glow(['','#ffad48','#38ffff','#ff3764'][phase])}});
    const aftermath=phase===1?[toggle('lua'),say('A couraça rachou. Use E na Lua ao centro para revelar os reflexos.')]:
      phase===2?[toggle('sol'),say('O espelho se desfez. Use E no Sol ao centro para o último combate.')]:
      [toggle('prisao',false),toggle('liberto'),say('O coração voltou a bater! Use E no altar ao norte.')];
    boss.eventRules=[rule('receiveHit',{action:'alertPursuer',target:boss.id}),
      rule('destroyed',toggle('forma'+phase,false),done(2*phase-2),chime,{action:'addScore',amount:phase*2000},...aftermath)];
  }
  for(const s of [-1,1]){
    arena('umbriel2',s*4,-4,{name:'Miragem de Umbriel',scale:1.24,activation:{channel:'forma2'},
      components:{damageOnTouch:{amount:6,interval:2},path:{speed:2,repeat:'pingpong',startPause:0,points:[{x:0,y:0,z:9,pause:.4}]}}});
    arena('comet',s*7,s*3,{activation:{channel:'forma3'},components:{damageOnTouch:{amount:7,interval:1.5},
      path:{speed:s>0?3.4:4,repeat:'pingpong',startPause:.5,points:[{x:-14*s,y:0,z:0,pause:.2}]}}});
  }
  for(const [asset,channel,stage] of [['sigil-moon','lua',1],['sigil-sun','sol',3]]){
    arena(asset,0,0,{activation:{channel},components:{particles:dust('#ffda71')},
      eventRules:[rule('interact',toggle(channel,false),heal,done(stage),toggle(stage===1?'forma2':'forma3'),chime,
        say(stage===1?'Umbriel se dividiu. Procure a luz azul.':'Último eclipse! Os cometas cruzam a arena.'))]});
  }
  home('mill',-5,-6,{behavior:'solid'});
  const sails=home('sails',-5,-3.63,{y:4.58});
  home('honey',5,-5,{behavior:'solid',rotation:-16});
  home('rose',7,1,{behavior:'solid',rotation:-24});
  home('altar',0,-3);
  home('heart',0,-3,{y:2.45,scale:.8,components:glow('#ffbf68')});
  for(const x of [-2,0,2])home('spark',x,-1.4,{y:1.55,scale:.65,components:{particles:dust('#ffdf66')}});
  home('walk',0,4);
  arena('heart',0,-9,{y:2.9,activation:{channel:'liberto'},components:glow('#ffdf65'),
    eventRules:[rule('interact',chime,heal,done(5),{action:'animateModel',target:sails.id,clip:'Giro'},
      {action:'teleportPlayer',x:17,y:0,z:5},say('Vila do Amanhecer · O moinho voltou a girar. Lua está esperando.'))]});
  const start=makeId(),reply=makeId(),last=makeId(),finish=makeId();
  home('lua',0,2,{name:'Lua',dialogue:{name:'Lua · Vila do Amanhecer',start,lines:[
    {id:start,text:'Sol! Ouvi o moinho antes de ver a luz. Os três sóis de âmbar subiram do altar e, por um instante, vi todas as ilhas nas janelas da vila.',replies:[{id:makeId(),text:'O coração voltou a bater, Lua. E a sombra?',next:reply}]},
    {id:reply,text:'Olhe debaixo das árvores. A sombra voltou para onde pertence. Agora as flores podem descansar à noite e abrir de manhã.',replies:[{id:makeId(),text:'Então acabou?',next:last}]},
    {id:last,text:'Acabou a longa noite. Amanhã o moinho vai moer trigo, a padaria vai abrir e você pode dormir até tarde. Bem-vindo de volta, Sol.',replies:[{id:finish,text:'Finalmente em casa. · Fim de Lumina',next:null}]}
  ]},eventRules:[{...rule('dialogueChoice',chime,say('LUMINA · FIM · A vila amanheceu.'),done(6),credits),dialogueReply:finish}]});
  return {id,name:'Coração de Lumina',category:'exploracao',objects,terrain,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:19,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:2.05,sun:2.36,sunColor:'#ffdfce',sky:'#ffcbac',fog:true,visibility:38},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('Umbriel aprisionou o coração. As rosas curam e cada novo selo restaura sua vida.'))]};
}
