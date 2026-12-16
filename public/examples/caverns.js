import {guardian} from './dawn-kit.js';
import {terrainGrid,terrainPaintGrid} from '../terrain.js';

export function caverns(makeId,id,arrival,skyId,garden){
  const objects=[];
  function add(asset,x,z,options={}){
    const assetId=['empty','lava'].includes(asset)?asset:'dawn-'+asset;
    const o={id:makeId(),assetId,x,z,y:0,scale:1,rotation:0,behavior:'decor',...options};
    objects.push(o);
    return o;
  }
  const objectives=['Atravesse na jangada e vença os dois guardiões.','Embarque à direita e derrote a Hidra de Vidro.','Use E na estrela do santuário ao norte.','Use E no portal à direita da estrela.'].map(title=>({id:makeId(),title}));
  const rule=(event,...actions)=>({event,actions,chance:100,interval:1});
  const say=text=>({action:'showMessage',text});
  const enable=channel=>({action:'enable',execution:'all',channel});
  const done=i=>({action:'completeObjective',target:objectives[i].id});
  const chime={action:'playSound',sound:'chime'};
  const dust=color=>({color,offset:.5,spread:2,rate:8,lifetime:2.8,speed:.62,size:.09,gravity:0});
  const glow=color=>({light:{color,height:2,intensity:32,range:7},particles:dust(color)});
  const terrain={color:'#302c61',heights:Array.from({length:terrainGrid**2},(_,i)=>{
    const x=Math.abs(i%terrainGrid*2-32),z=Math.abs(Math.floor(i/terrainGrid)*2-32);
    if(x>8||z>26)return Math.min(10,Math.max(x-8,z-26)*(.94+.31*Math.sin(i)));
    return z>6&&z<16?-4:0;
  }),materials:Array.from({length:terrainPaintGrid**2},(_,i)=>{
    const x=i%terrainPaintGrid-32,z=Math.floor(i/terrainPaintGrid)-32;
    if(Math.abs(x)>8)return '#252147';
    const ring=Math.hypot(x,z+22);
    if(Math.abs(ring-4)<.45||Math.abs(x-(z<0?3:0))<1.6&&Math.abs(z)>4&&Math.abs(z)<19)return '#427c98';
    return Math.sin(x*1.2+z*.76)+Math.cos(z*1.9-x)>.4?'#514586':'#393668';
  })};
  add('empty',0,21,{id:arrival,behavior:'spawn',name:'Galeria das geodas'});
  for(const s of [-1,1]){
    add('empty',8*s,0,{behavior:'solid',y:-5,scale:3,scaleY:40,scaleZ:150});
    add('empty',0,27*s,{behavior:'solid',y:-5,scale:70,scaleY:40,scaleZ:3});
    for(let i=0;i<18;i++){
      const z=i*3-25,k=1+Math.sin(i*8+s)*.36;
      add('shards',s*(8+k),z,{scale:k*1.9,rotation:i*47%360});
      add('bank',s*7.9,z,{rotation:90,scale:k});
      if(i%2===0)add('shards',s*6.8,z,{scale:k,rotation:33*i%360,components:i%6===0?glow(s>0?'#de55ff':'#36eaff'):{particles:dust('#80fdff')}});
    }
    for(const z of [19,3,-3,-18,-24]){
      add('cap',s*5.9,z,{scale:.81,rotation:39*s});
      add('fern',s*5.4,z+.6);
    }
    for(const z of [21.5,-3.6,-17.6])add('bloomheart',s*4.5,z,{name:'Flor de cura',components:{healOnTouch:{amount:45,consume:true},particles:dust('#aeff7b')}});
    for(const [x,z] of [[0,16],[0,6],[3,-6],[3,-16]])add('shards',x+s*2.55,z,{scale:.64,components:{particles:dust('#7cffff')}});
  }
  for(const [x,z] of [[0,11],[3,-11]]){
    add('lava',0,z,{name:'Abismo violeta',behavior:'hazard',color:'#bd42da',y:-1.6,scale:6,scaleY:1,scaleZ:4.75});
    add('prismdeck',x,z+3.2,{behavior:'solid',y:-.43,...(x?{activation:{channel:'segunda'}}:{}),
      components:{path:{speed:2.55,repeat:'pingpong',startPause:3.5,points:[{x:0,y:0,z:-6.4,pause:3.5}]}}});
    add('empty',x,z,{name:'Poeira de ametista',components:glow('#a040ff')});
  }
  for(const [asset,x,z,hp,speed,amount] of [['bat',-3,2,44,2.75,7],['crawler',3,-1,88,1.95,10],['hydra',0,-22,242,2.6,13]]){
    const boss=asset==='hydra';
    const enemy=add(asset,x,z,{...(boss?{activation:{channel:'segunda'}}:{}),components:{
      pursue:{speed,stopDistance:boss?1.12:.72,vision:{range:boss?6:4.3,angle:360}},
      health:{health:hp,hide:true,showBar:true,damage:{}},damageOnTouch:{amount,interval:boss?1.95:1.6},
      ...(boss?glow('#ff49bb'):{particles:dust('#89faff')})
    }});
    enemy.eventRules=[rule('receiveHit',{action:'alertPursuer',target:enemy.id})];
    if(boss)enemy.eventRules.push(rule('destroyed',done(1),enable('estrela'),chime,{action:'addScore',amount:1500},say('A estrela se libertou! Use E no altar ao norte.')));
    else enemy.eventRules.push(rule('destroyed',{action:'addVariable',name:'geodas',value:1},{action:'addScore',amount:200},chime),
      {...rule('destroyed',done(0),enable('segunda'),say('A segunda jangada apareceu à direita. Procure as flores antes de embarcar.')),variableCondition:{name:'geodas',comparison:'eq',value:2}});
  }
  add('altar',0,-25);
  add('spark',0,-25,{name:'Estrela das profundezas',y:1.6,scale:1.5,activation:{channel:'estrela'},components:glow('#ffd880'),
    eventRules:[rule('interact',chime,{action:'disable',channel:'estrela',execution:'all'},enable('ilhas'),say('O caminho das Ilhas Flutuantes abriu à direita do altar!'),done(2))]});
  add('portal',4,-23,{name:'Ilhas Flutuantes',activation:{channel:'ilhas'},components:glow('#fff487'),
    eventRules:[rule('interact',{action:'changeScene',scene:skyId,arrival:garden,keepHealth:true,keepInventory:true,keepScore:true})]});
  return {id,name:'Cavernas de Cristal',category:'exploracao',terrain,objects,objectives,
    playerSettings:{health:100,speed:5,weapon:null,camera:'elevated',cameraDistance:17,appearance:guardian,punchDamage:22,punchRange:2.1,meleeAssist:true},
    lighting:{shadows:true,ambient:2.25,sun:2.2,sunColor:'#a9baff',sky:'#19163c',fog:true,visibility:38},
    hud:{health:true,inventory:false,points:false,collectibles:false,objectives:true,objectivesAtStart:true},
    sceneRules:[rule('start',say('Espere a plataforma azul encostar. Suba e solte as teclas até chegar à outra margem.'))]};
}
