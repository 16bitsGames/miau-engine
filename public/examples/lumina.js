import {book,go} from './lumina-book.js';
import {heartOfLumina} from './heart.js';
import {fortress} from './fortress.js';
import {forge} from './forge.js';
import {abyss} from './abyss.js';
import {timeGarden} from './time-garden.js';
import {palace} from './palace.js';
import {sanctuary} from './sanctuary.js';
import {tower} from './tower.js';
import {temple} from './temple.js';
import {castle} from './castle.js';
import {islands} from './islands.js';
import {caverns} from './caverns.js';
import {ruins} from './ruins.js';
import {whispers} from './whispers.js';
import {vectorElement} from '../vector-graphics.js';
import {addSceneryCollisions} from './lumina-collision.js';
import {guardian} from './dawn-kit.js';
import {defaultWater} from '../water.js';
import {terrainGrid,terrainPaintGrid,terrainHeight} from '../terrain.js';

function landscape(){
  const heights=Array.from({length:terrainGrid**2},(_,i)=>{
    const x=i%terrainGrid*2-32,z=Math.floor(i/terrainGrid)*2-32;
    const edge=Math.max(0,Math.abs(x)-15,Math.abs(z)-17);
    const hill=Math.min(9,edge*(.51+.23*Math.cos(x*.47+z*.27)+.13*Math.sin(z*.9)));
    return Math.abs(z+6)<4 ? -2.3 : hill;
  });
  const materials=Array.from({length:terrainPaintGrid**2},(_,i)=>{
    const x=i%terrainPaintGrid-32,z=Math.floor(i/terrainPaintGrid)-32;
    const wave=Math.sin(x*.91+z*.3)+Math.cos(z*.88-x*.25);
    if(Math.abs(z+6)<=3)return '#3bafa2';
    if(Math.abs(z+6)===4)return '#dbc879';
    const path=Math.min(Math.abs(x)-1.55,Math.abs(z-9)-1.45,Math.abs(z+13)-1.3,Math.hypot(x,z-2)-3.25,
      Math.abs(x)>5&&Math.abs(x)<9&&z>=5&&z<=9?-1:99);
    if(path+wave*.23<0&&Math.abs(x)<15&&z<20&&z>-16)return wave>.5?'#efbb72':'#e7a966';
    return wave>.9?'#91cc68':wave<-.8?'#329a68':'#62b856';
  });
  return {heights,materials,color:'#73b855'};
}

export function dawnVillage(makeId){
  const terrain=landscape(),objects=[];
  function add(id,x,z,extra={}){
    const assetId=['water-surface','empty'].includes(id)?id:'dawn-'+id;
    const object={id:makeId(),assetId,behavior:'decor',x,y:terrainHeight(terrain,x,z),z,rotation:0,scale:1,...extra};
    objects.push(object);
    return object;
  }
  // Invisible solid volumes use the standard 0.36-unit Empty marker.
  for(const side of [-1,1]){
    for(const vertical of [false,true]){
      add('empty',vertical?side*16.6:0,vertical?0:side*17.8,{
        name:vertical?(side<0?'Limite oeste':'Limite leste'):(side<0?'Limite norte':'Limite sul'),
        behavior:'solid',y:-4,scale:vertical?3:104,scaleY:40,scaleZ:vertical?104:3
      });
    }
    for(const [x,z,size] of [[2,-21,1.74],[11,-22,1.46],[20,-6,1.9],[19.7,7,1.63],[7,22,.74]]){
      add('pine',x*side,z,{scale:size,rotation:side*22});
    }
    add('bed',side*2.8,14.1,{scale:1.3,rotation:-side*29});
  }
  const light=(color,height,intensity=14,range=5)=>({color,height,intensity,range});
  const motes=(color,offset,spread=1.5)=>({color,rate:10,lifetime:2,size:.084,speed:.78,spread,gravity:0,offset});
  const rule=(event,actions,extra={})=>({event,actions,chance:100,interval:1,...extra});
  const say=text=>({action:'showMessage',text}),sound=sound=>({action:'playSound',sound});
  const heartId=makeId(),doors=makeId(),fortressId=makeId(),courtGate=makeId(),forgeId=makeId(),boilers=makeId(),abyssId=makeId(),shore=makeId(),timeId=makeId(),spring=makeId(),palaceId=makeId(),gardenGate=makeId(),sanctuaryId=makeId(),stars=makeId(),towerId=makeId(),patio=makeId(),templeId=makeId(),atrium=makeId(),castleId=makeId(),court=makeId(),skyId=makeId(),garden=makeId(),caveId=makeId(),gallery=makeId(),ruinsId=makeId(),steps=makeId(),forestId=makeId(),arrival=makeId();
  const objectives=['Oeste, leste e manivela ao norte.','Use E no altar da praça.','Use E no portal ao norte da ponte.'].map(title=>({id:makeId(),title}));
  const complete=i=>({action:'completeObjective',target:objectives[i].id});
  add('gate',0,-15.8,{name:'Arco dos Sussurros'});
  add('seal',0,-15.72,{behavior:'solid',activation:{channel:'cipós',startsDisabled:false},eventRules:[
    rule('interact',[say('As raízes selam a passagem. Restaure o altar na praça com os três sóis.')])
  ]});
  add('portal',0,-15.55,{name:'Floresta dos Sussurros',activation:{channel:'aurora'},
    components:{light:light('#4fffd5',2,36,6),particles:motes('#a4fff0',.4,1.06)},eventRules:[
      rule('interact',[{action:'changeScene',scene:forestId,arrival,keepHealth:true,keepInventory:true,keepScore:true}])
    ]});
  add('empty',0,10,{behavior:'spawn',name:'Chegada à praça'});
  const start=makeId(),north=makeId();
  add('lua',-1.42,9.35,{rotation:55,name:'Lua',dialogue:{name:'Lua · Zeladora do altar',start,lines:[
    {id:start,text:'Sol! O moinho parou e a luz da vila se apagou. Três sóis de âmbar saltaram do altar. Pode trazê-los de volta?',replies:[
      {id:makeId(),text:'Onde devo procurar?',next:north},{id:makeId(),text:'Vou encontrá-los.',next:null}]},
    {id:north,text:'Siga a rua para os dois lados. Há um no pomar e outro no jardim. Para o último, cruze a ponte e use E na manivela à esquerda para ligar o moinho.',replies:[{id:makeId(),text:'Até já, Lua!',next:null}]}
  ]}});
  const token='Sol de âmbar';
  for(const [x,z] of [[-12,9],[12,9],[-5,-12.4]]){
    add('spark',x,z,{...(z<0?{activation:{channel:'moinho'}}:{}),behavior:'collect',y:1,scale:.75,components:{
      inventoryPickup:{item:token,amount:1,onTouch:true},particles:motes('#fff6a4',0,.48),light:light('#ffce4d',0,12,3)}});
  }
  add('altar',0,2,{name:'Altar da alvorada',components:{particles:motes('#9effff',.64)},eventRules:[
    rule('interact',[say('Leve os três sóis até aqui. Há um de cada lado da feira e um junto ao moinho, depois da ponte.')],{variableCondition:{name:'sois',comparison:'lte',value:2}}),
    rule('interact',[sound('chime'),{action:'enable',execution:'all',channel:'aurora'},{action:'disable',channel:'cipós',execution:'all'},say('O portal abriu! Atravesse a ponte e use E no arco ao norte.'),complete(1)],{itemCondition:{item:token,amount:3}})
  ]});
  add('spark',0,2,{y:2.58,scale:1.22,name:'Luz restaurada',activation:{channel:'aurora'},components:{light:light('#ffbb32',-.5,68,8),particles:motes('#ffdd5d',0,2)}});
  for(const [id,x,z,rotation] of [['rose',-7,3,12],['blue',7,3,-12],['honey',9,-16,-13],['blue',-14,-15,17]]){
    add(id,x,z,{rotation,behavior:'solid',components:{particles:{...motes('#ffe5c6',5,.33),rate:3,size:.27}}});
  }
  add('mill',-6,-16,{behavior:'solid'});
  const sails=add('sails',-6,-13.63,{y:4.58,rotationZ:24});
  add('lever',-3.2,-12.3,{components:{particles:motes('#ffe89b',1,.42)},eventRules:[
    rule('interact',[{action:'animateModel',target:sails.id,clip:'Giro'},
      {action:'enable',channel:'moinho',execution:'all'},sound('chime'),say('O moinho despertou! Pegue o sol de âmbar à esquerda.')])
  ]});
  add('market',-10.6,5.59,{behavior:'solid',rotation:19});
  add('market',5.6,-15.5,{behavior:'solid',rotation:-16});
  add('dock',9,-3.5,{y:.06,behavior:'solid'});
  for(const x of [-11,-6,5,11])add('lilies',x,-6.4,{y:-.235});
  for(const s of [-1,1]){
    add('banner',s*6.35,7.49,{scale:.88,rotation:s*5});
    add('banner',s*9,-10.89,{scale:.86});
    for(const [x,z] of [[5.3,6.22],[9.6,6.6],[12.2,12.9],[11.3,-13.3],[4.05,-.65],[5.6,13.35]]){
      add('bush',s*x,z,{rotation:Math.cos(x)*23,scale:.86});
    }
  }
  add('water-surface',0,-6,{y:0,scale:16,scaleY:1,scaleZ:.97,color:'#1bc3c7',components:{water:{...defaultWater,direction:90,strength:.8}}});
  add('bridge',0,-6,{behavior:'solid',y:0});
  for(const x of [-17,-6,6,17])add('ripple',x,-6,{y:-.235});
  for(const x of [-13,-8,-3,3,8,13])for(const z of [-9.22,-2.78])if(Math.abs(x)>3)add('bank',x,z,{y:-.16});
  for(const x of [-2.24,2.24])for(const z of [-10.5,-1.55,6.18])add('lamp',x,z,{components:{light:light('#ffbd48',2.15,16,4)}});
  for(const [x,z] of [[-3.6,7],[3.6,7],[-6.3,11],[7.6,11],[-12.4,7],[11.45,6],[3.3,4.6],[-3.3,4.6],[-8.7,-11],[4.4,-12.2]])add('bed',x,z,{rotation:x*21,scale:.72});
  for(const s of [-1,1]){
    for(const x of [5,10])add('walk',s*x,9,{rotation:90,scale:.82});
    if(s===1)for(const z of [5.72,12.85])add('walk',0,z);
    for(const x of [5,10,14])add('fence',s*x,12.2);
    for(const [x,z] of [[5,-1],[10,-1],[14,5],[4,11.5],[9,11.5],[14,11.5],[13,-10.6],[3,-15]])add('bed',s*x,z,{rotation:s*21,scale:.9});
    for(const [id,x,z,scale] of [['bloom',3.83,2.73,.85],['oak',10.86,3,1.19],['amber',14,6.3,.96],['bloom',14.8,11,1.1],
      ['amber',7.7,17,.75],['bloom',11.8,15,1.15],['pine',17,2,1.36],['pine',16,-12,1.27],['bloom',3.6,-14.6,.89],
      ['oak',13,-16,1.18],['pine',7,-21,1.76],['pine',15,-21,1.7],['pine',19,13,1.7],['pine',12,22,1.3]]){
      add(id,x*s,z+(s===-1 ? .43 : 0),{scale,rotation:s*x*9,...(id==='bloom'&&x<5?{components:{particles:{...motes('#ffbfd9',3),speed:-.66}}}:{})});
    }
  }
  const draw=(type,name,x,y,w,h,fill,style={})=>vectorElement(makeId(),type,{name,x,y,w,h,fill,...style});
  const vector={mode:'hud',elements:[
    draw('rect','Missão',14,48,256,47,'#183243',{alpha:.93,stroke:'#ffcf75',strokeWidth:1.5}),
    draw('ellipse','Medalha',21,56,32,32,'#ed883b',{stroke:'#ffdc78',strokeWidth:2}),
    draw('path','Estrela',25,60,24,24,'#fff5bd',{closed:true,strokeWidth:0,points:[[12,0],[16,8],[24,12],[16,16],[12,24],[8,16],[0,12],[8,8]]}),
    draw('text','Título',62,53,204,16,'#ffd581',{text:'LUMINA    ·    {{coletados}} / 3',fontSize:13}),
    draw('text','Rota',62,73,204,16,'#fff5dc',{text:'{{objetivo}}',fontSize:11})
  ]};
  const {scenes,logo,credits}=book(makeId);
  const chapters=[whispers(makeId,forestId,arrival,ruinsId,steps),ruins(makeId,ruinsId,steps,caveId,gallery),caverns(makeId,caveId,gallery,skyId,garden),islands(makeId,skyId,garden,castleId,court),castle(makeId,castleId,court,templeId,atrium),temple(makeId,templeId,atrium,towerId,patio),tower(makeId,towerId,patio,sanctuaryId,stars),sanctuary(makeId,sanctuaryId,stars,palaceId,gardenGate),palace(makeId,palaceId,gardenGate,timeId,spring),timeGarden(makeId,timeId,spring,abyssId,shore),abyss(makeId,abyssId,shore,forgeId,boilers),forge(makeId,forgeId,boilers,fortressId,courtGate),fortress(makeId,fortressId,courtGate,heartId,doors),heartOfLumina(makeId,heartId,doors,go(credits))];
  for(const scene of [{objects},...chapters])addSceneryCollisions(scene.objects,makeId);
  const autosave=()=>rule('start',[{action:'saveProgress'},sound('dawn')]);
  for(const chapter of chapters)(chapter.sceneRules??=[]).unshift(autosave());
  return {vector,firstSceneName:'Vila do Amanhecer',startScene:logo,scenes:[...chapters,...scenes],title:'Lumina · Vila do Amanhecer',category:'exploracao',terrain,objects,objectives,
    hud:{health:false,inventory:false,collectibles:false,objectives:false,objectivesAtStart:true,points:false},
    lighting:{ambient:1.78,sun:2.44,sunColor:'#ffe0bd',sky:'#ffdfc3',shadows:true,fog:true,visibility:53},
    playerSettings:{weapon:null,health:100,camera:'elevated',cameraDistance:19.5,speed:4.6,appearance:guardian},
    playerRules:[rule('inventoryCollect',[{action:'addVariable',name:'sois',value:1},sound('chime')],{inventoryItem:token})],
    sceneRules:[autosave(),
      rule('update',[complete(0),{action:'setVariable',name:'sois',value:4},say('Volte ao altar da praça e pressione E.')],{variableCondition:{name:'sois',comparison:'eq',value:3}})]};
}
