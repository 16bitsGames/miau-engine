import {guardian} from './dawn-kit.js';

export function islands(makeId,id,arrival,castleId,court){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=['empty','lava'].includes(asset)?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:5,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const objectives=['Embarque ao norte e vença as duas aves.','Atravesse até a Fênix da Aurora.','Use E na pluma para desafiar a Fênix renascida.','Derrote a Fênix renascida.','Use E na coroa do céu.','Use E no portal à direita do altar.'].map(title=>({id:makeId(),title}));
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const toggle=(channel,on=true)=>({action:on?'enable':'disable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:.5,spread:1.5,rate:9,lifetime:2,speed:.8,size:.09,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:24,range:6},particles:dust(color)});
  add('empty',-4,21,{id:arrival,behavior:'spawn',name:'Jardim suspenso'});
  add('lava',0,0,{behavior:'hazard',name:'Queda nas nuvens',y:0,scale:22,scaleY:1,scaleZ:36,color:'#99d9f6'});
  for(const [x,z] of [[-4,22],[4,0],[-4,-22]]){
    add('skyland',x,z,{y:-1,scale:2,behavior:'solid'});
    add('walk',x,z+2,{scale:.85});
    add('walk',x,z-2,{scale:.85});
    for(const s of [-1,1]){
      add('bloom',x+s*4.9,z-4.9,{scale:.83,rotation:s*27});
      add('bed',x+s*4.3,z-4.1,{scale:.68});
      add('bush',x+s*5,z+4.7,{scale:.76});
      add('lamp',x+s*2.7,z-5.4,{components:{particles:dust('#fff9a3')}});
      add('bloomheart',x+3.9*s,z+1,{components:{healOnTouch:{amount:50,consume:true},particles:dust('#c7ff87')}});
      for(let i=0;i<4;i++){
        add('fern',x+s*5.6,z-3+2*i,{rotation:i*64});
        add('cloud',x+s*(10+i*1.5),z+5*i-9,{y:-1+i*.7,scale:1.4+i*.23,rotation:i*31});
      }
      add('skyland',x+s*19,z-6,{y:-2,scale:.93});
      add('pine',x+s*19,z-6,{y:.79,scale:1.21});
    }
  }
  for(let i=0;i<13;i++)add('cloud',Math.sin(i*7)*6,30-i*5,{y:1.1,scale:1.52,rotation:i*24});
  for(const [x,z] of [[-4,14.2],[4,-7.8]]){
    add('winddeck',x,z,{behavior:'solid',y:4.58,...(x>0?{activation:{channel:'vento'}}:{}),
      components:{path:{speed:3,repeat:'pingpong',startPause:4,points:[{x:-2*x,y:0,z:-6.4,pause:4}]}}});
  }
  for(const [asset,x,z,hp,speed,amount,phase] of [
    ['swift',1,1.6,66,3,8,0],['kite',7,-2,88,2.7,10,0],
    ['phoenix',-4,-22,154,2.35,12,1],['phoenix',-4,-23.5,176,3.4,15,2]
  ]){
    const bird=add(asset,x,z,{scale:phase?1.38:1,...(phase?{activation:{channel:phase===1?'vento':'renascimento'}}:{}),
      ...(phase===2?{name:'Aureon renascido',color:'#ff7247'}:{}),
      components:{
        pursue:{speed,stopDistance:phase?1:.77,vision:{range:phase===1?5.5:phase?10:4.6,angle:360}},
        health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount,interval:1.7},
        ...(phase?glow(phase===1?'#ffaa45':'#ff4528'):{path:{speed:1.35,repeat:'pingpong',startPause:.2,points:[{x:0,y:.15,z:1.65,pause:.3}]}})
      }});
    bird.eventRules=[rule('receiveHit',{action:'alertPursuer',target:bird.id})];
    if(!phase)bird.eventRules.push(rule('destroyed',{action:'addVariable',name:'aves',value:1},{action:'addScore',amount:250},chime),
      {...rule('destroyed',done(0),toggle('vento'),say('O vento mudou! Embarque ao norte.')),variableCondition:{name:'aves',comparison:'eq',value:2}});
    else if(phase===1)bird.eventRules.push(rule('destroyed',done(1),toggle('pluma'),chime,say('A Fênix deixou uma pluma. Cure-se nas flores antes de usar E.')));
    else bird.eventRules.push(rule('destroyed',done(3),toggle('coroa'),chime,{action:'addScore',amount:2000},say('Aureon se rendeu. Recolha a coroa ao norte!')));
  }
  add('spark',-4,-22,{name:'Pluma da Aurora',y:6,activation:{channel:'pluma'},components:glow('#ffa244'),
    eventRules:[rule('interact',toggle('pluma',false),toggle('renascimento'),done(2),say('Aureon renasceu!'))]});
  add('altar',-4,-26);
  add('portal',-4,-26,{name:'Coroa do céu',activation:{channel:'coroa'},components:glow('#fff591'),
    eventRules:[rule('interact',chime,toggle('coroa',false),toggle('castelo'),say('A Coroa do Céu revelou o castelo. Use E no portal à direita.'),done(4))]});
  add('portal',0,-24,{name:'Castelo das Sombras',color:'#b573ff',activation:{channel:'castelo'},components:glow('#b346ff'),
    eventRules:[rule('interact',{action:'changeScene',scene:castleId,arrival:court,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Ilhas Flutuantes',category:'exploracao',objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:18,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:1.85,sun:2.52,sunColor:'#ffe4c1',sky:'#91d2fa',fog:true,visibility:42},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('Espere o veleiro dourado encostar entre as lanternas. Solte as teclas durante o voo.'))]};
}
