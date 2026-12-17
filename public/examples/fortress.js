import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function fortress(makeId,id,arrival,heartId,doors){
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
  const dust=color=>({color,offset:.6,spread:1.6,rate:11,lifetime:1.9,speed:1.3,size:.1,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:35,range:7},particles:dust(color)});
  const objectives=['Atravesse o espelho azul. Use E no relógio três horas antes das nove.',
    'Embarque à esquerda e derrote os dois guardiões.',
    'Repita os símbolos do arco da direita para a esquerda com E.',
    'Derrote Vórtex na sala do trono.',
    'Use E na estrela para romper a ilusão.',
    'Vença a forma final de Vórtex.',
    'Use E na Chave do Vazio ao norte.','Use E no portal à direita do altar.'].map(title=>({id:makeId(),title}));
  const terrain={color:'#261c35',heights:Array.from({length:terrainGrid**2},(_,i)=>{
    const x=Math.abs(i%terrainGrid*2-32),z=Math.floor(i/terrainGrid)*2-32;
    return x>8?-6:z>6&&z<16?-4:0;
  }),materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
    const x=i%terrainPaintGrid-31.5,z=Math.floor(i/terrainPaintGrid)-31.5;
    if(Math.abs(x)>8)return '#160f29';
    if(Math.abs(Math.hypot(x,z+21)-5)<.48||Math.abs(x)>7)return '#cd8948';
    if(z< -10&&Math.abs(x)<2)return '#802868';
    return (Math.floor(x/2)+Math.floor(z/2))%2?'#483564':'#302543';
  })};
  add('empty',0,26,{id:arrival,behavior:'spawn',name:'Pátio dos ecos'});
  for(const s of [-1,1]){
    add('empty',8*s,0,{behavior:'solid',y:-5,scale:3,scaleY:40,scaleZ:150});
    add('empty',0,28*s,{behavior:'solid',y:-5,scale:70,scaleY:40,scaleZ:3});
    for(let i=-4;i<=4;i++){
      add('rampart',8.4*s,6*i,{rotation:-90*s});
      add('cloud',s*11,6*i,{y:-4,scale:2,color:'#652f85'});
      if(i%2===0)add('void-spire',s*9.2,6*i,{rotation:-s*48});
      add('shards',s*7,6*i+1,{scale:.86,components:{particles:dust('#f890ff')}});
    }
    for(const z of [26,4,-8,-18])add('bloomheart',s*5,z,{name:'Rosa do vazio',components:{healOnTouch:{amount:50,consume:true},particles:dust('#86ffbc')}});
    add('rampart',s*4.8,-11,{behavior:'solid'});
    add('void-spire',s*5.8,-25);
    for(const z of [21,-10,-23])add('lamp',s*3,z,{components:glow(s>0?'#fb39aa':'#58deff')});
    add('lamp',-4+s*2.42,16);
    add('lamp',4+s*2.42,6);
  }
  for(const x of [-5.4,0,5.4]){
    if(x!==0)add('veil',x,22,{behavior:'solid'});
    else add('veil',x,22,{activation:{channel:'espelho',startsDisabled:false},
      components:glow('#4cfaff'),eventRules:[rule('enter',toggle('espelho',false),chime,say('O tempo corre ao contrário. Volte três horas a partir das nove.'))]});
  }
  for(const z of [23,24,25])add('echo',0,z,{scale:.41});
  [9,3,6].forEach((hour,i)=>add('clock'+hour,(i-1)*4.8,18.7,{activation:{channel:'horas',startsDisabled:false},
    eventRules:[rule('interact',...(hour===6?[toggle('horas',false),toggle('balsa'),chime,done(0),say('O veleiro chegou. Espere entre as lanternas à esquerda e embarque.')]:
      [{action:'damagePlayer',amount:5},say('Observe o ponteiro curto. Subtraia três horas.')]))]}));
  add('lava',0,11,{name:'Fenda de plasma',behavior:'hazard',color:'#ff307e',y:-1.6,scale:6,scaleY:1,scaleZ:4.75});
  add('winddeck',-4,14.2,{behavior:'solid',y:-.42,activation:{channel:'balsa'},
    components:{path:{speed:3.2,repeat:'pingpong',startPause:4,points:[{x:8,y:0,z:-6.4,pause:4}]}}});
  for(let i=-3;i<=3;i++)add('empty',i*2,11+Math.sin(i)*2,{y:-1,components:{particles:dust('#ffbe4b')}});
  for(const [asset,z,x,speed] of [['cog',2,-5,3.5],['eye',-3,5,3.9],['ray',-15,-5,4.5]]){
    add(asset,x,z,{y:asset==='cog'?.84:0,components:{damageOnTouch:{amount:9,interval:1.25},
      path:{speed,repeat:'pingpong',startPause:0,points:[{x:-2*x,y:0,z:0,pause:.4}]}}});
  }
  add('astral-arch',0,-11);
  add('portcullis',0,-11,{behavior:'solid',activation:{channel:'grade',startsDisabled:false}});
  ['moon','star','sun'].forEach((key,i)=>add('sigil-'+key,(i-1)*3,-10.5,{y:i===1?4.85:3.62,scale:.89,name:'Inscrição do arco'}));
  const order=['sun','star','moon'];
  order.forEach((answer,step)=>{
    ['star','moon','sun'].forEach((key,i)=>{
      const correct=[toggle('eco'+step,false),chime];
      if(step===2)correct.push(toggle('grade',false),toggle('vortex'),done(2),say('A grade se abriu. Encontre Vórtex ao norte.'));
      else correct.push(toggle('eco'+(step+1)),say('Selo '+(step+1)+' de 3. Continue para a esquerda na inscrição.'));
      const miss=[{action:'damagePlayer',amount:5},say('Sequência reiniciada. Comece pela direita do arco.')];
      if(step)miss.push(toggle('eco'+step,false),toggle('eco0'));
      add('sigil-'+key,(i-1)*5,-6,{activation:{channel:'eco'+step},eventRules:[rule('interact',...(key===answer?correct:miss))]});
    });
  });
  for(const [asset,x,z,hp,speed,phase] of [['rift',4,0,88,3,0],['watcher',-4,0,132,2.85,0],
    ['nullking',0,-23,176,2.65,1],['nullking',0,-23.5,220,3.65,2]]){
    const enemy=add(asset,x,z,{...(phase?{scale:phase===1?1.32:1.52,activation:{channel:phase===1?'vortex':'final'}}:{}),
      ...(phase===2?{name:'Vórtex, forma final',color:'#ff549e'}:{}),
      components:{pursue:{speed,stopDistance:phase?1:.7,vision:{range:phase===2?10:phase?7:4.7,angle:360}},
        health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount:phase?14:9,interval:phase?1.85:1.5},
        ...(phase?glow(phase===1?'#824eff':'#ff2266'):{particles:dust('#eb9cff')})}});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(phase===1)enemy.eventRules.push(rule('destroyed',done(3),toggle('ilusao'),chime,say('Cure-se nas rosas. A estrela rompe a ilusão e revela a forma final.')));
    else if(phase===2)enemy.eventRules.push(rule('destroyed',done(5),toggle('chave'),chime,{action:'addScore',amount:7000},say('Recolha a Chave do Vazio no altar.')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'sentinelas',value:1},{action:'addScore',amount:700},chime),
      {...rule('destroyed',done(1),toggle('eco0'),say('Leia os símbolos sobre o arco da direita para a esquerda.')),variableCondition:{name:'sentinelas',comparison:'eq',value:2}});
  }
  for(const x of [-4,4])add('nullking',x,-23,{scale:1.32,name:'Ilusão de Vórtex',activation:{channel:'ilusao'}});
  add('polaris',0,-21,{y:1.3,activation:{channel:'ilusao'},components:glow('#83ffff'),
    eventRules:[rule('interact',toggle('ilusao',false),toggle('final'),done(4),say('Vórtex voltou mais rápido!'))]});
  add('altar',0,-26);
  add('void-key',0,-26,{y:.46,activation:{channel:'chave'},components:glow('#ffe590'),
    eventRules:[rule('interact',chime,toggle('chave',false),toggle('coracao'),say('A Chave do Vazio abriu o Coração de Lumina à direita do altar.'),done(6))]});
  add('portal',4,-23,{name:'Coração de Lumina',activation:{channel:'coracao'},components:{particles:dust('#ffba77')},
    eventRules:[rule('interact',{action:'changeScene',scene:heartId,arrival:doors,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Fortaleza do Vazio',category:'exploracao',objects,terrain,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:20,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:2.12,sun:2.29,sunColor:'#c3bcff',sky:'#331843',fog:true,visibility:43},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('As rosas recuperam vida. Siga os cristais azuis através do espelho.'))]};
}
