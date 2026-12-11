import {terrainGrid} from '../terrain.js';

const rule=(event,actions,conditions={})=>({event,chance:100,interval:1,actions,...conditions});
const message=text=>({action:'showMessage',text});
const sound=id=>({action:'playSound',sound:id});
const channel=(action,name)=>({action,channel:name,execution:'all'});
const kills=(comparison,value)=>({variableCondition:{name:'zumbis abatidos',comparison,value}});

export function quarantineExample(makeId){
  const objects=[];
  const objective={id:makeId(),title:'Elimine os 24 zumbis e acione o rádio de evacuação, no extremo norte.'};
  const complete={action:'completeObjective',target:objective.id};
  const group=name=>({groupId:makeId(),groupName:name});
  const add=(assetId,behavior,x,z,extra={})=>{
    const object={id:makeId(),assetId,behavior,x,y:0,z,rotation:0,scale:1,...extra};
    objects.push(object);
    return object;
  };
  const downtown=group('Avenidas e iluminação');
  for(const x of [-22,0,22])for(const z of [-24,-12,0,12,24])add('quarantine-road','decor',x,z,downtown);
  for(const z of [-18,18])for(const x of [-15,-7.5,7.5,15])
    add('quarantine-road','decor',x,z,{...downtown,rotation:90,scaleZ:.65});
  for(const [x,z] of [[-4,24],[4,13],[-4,1],[4,-12],[-4,-23],[-19,-6],[19,5],[4,27]]){
    add('quarantine-streetlight','decor',x,z,{...downtown,rotation:x<0?90:-90,
      components:{light:{color:'#ffc27d',intensity:42,range:11,height:3.15}}});
  }

  const sectors=[
    {name:'Residencial oeste',x:-12,z:12},
    {name:'Oficinas do leste',x:12,z:12},
    {name:'Centro comercial',x:-12,z:-12},
    {name:'Pátio industrial',x:12,z:-12}
  ];
  for(const [index,sector] of sectors.entries()){
    const {name,x,z}=sector;
    const district=group(name);
    add('quarantine-house','solid',x,z+3,{...district,rotation:index%2?180:0});
    add('quarantine-house','solid',x+5,z-2,{...district,rotation:index%2?90:-90});
    add('quarantine-building','solid',x-4.7,z-3.6,{...district,scaleY:1.05+index*.14,rotation:index%2?90:0});
    add('quarantine-building','solid',x-3.2,z+6.5,{...district,scale:.75,scaleY:1.3});
    add('crate','solid',x+4,z+4.6,{...district,scale:.8});
    add('tree','decor',x-6,z+2.2,{...district,scale:.85});
    for(const [i,[dx,dz]] of [[0,-5],[4,-5.6],[-.2,.25],[-6,.7],[6,2.6],[.2,6.3]].entries()){
      const [routeX,routeZ]=[[0,4],[4,0],[0,-4],[-4,0],[0,4],[4,0]][i];
      const zombie=add('quarantine-zombie','decor',x+dx,z+dz,{...district,rotation:[x<0?90:-90,180,0,90,-90,180][i],
        components:{pursue:{speed:Number(((9.7+i*.06)*.7).toFixed(3)),vision:{range:13,angle:115}},
          path:{speed:1.25+i*.08,repeat:'pingpong',startPause:.7+i*.25,points:[{x:routeX,y:0,z:routeZ,pause:.7+i*.1}]},
          damageOnTouch:{amount:100,interval:1},
          health:{health:i===5?54:46,hide:true,damage:{pistol:26,machine:17,shotgun:46,bazooka:100}}},
        eventRules:[rule('seePlayer',[sound('alert')],{distance:13,visionAngle:115}),rule('destroyed',[
          {action:'addVariable',name:'zumbis abatidos',value:1},{action:'addScore',amount:100},sound('pickup')
        ]),rule('destroyed',[
          channel('disable','bloqueio norte'),channel('enable','sinal evacuação'),
          message('Cidade limpa. Use E no rádio de evacuação, no extremo norte.'),sound('chime')
        ],kills('eq',24))]});
      zombie.eventRules.push(rule('receiveHit',[{action:'alertPursuer',target:zombie.id}]));
    }
  }

  const depot=group('Base de operações e suprimentos');
  add('spawn','spawn',0,27,depot);
  add('platform','solid',-3.6,25.4,{...depot,scale:1.1,scaleY:.25,components:{checkpoint:{}}});
  add('platform','solid',3.9,-25.2,{...depot,scale:1.1,scaleY:.25,components:{checkpoint:{}}});
  const briefing=makeId(),done=makeId();
  add('scene-character','decor',-4,27.4,{...depot,rotation:65,dialogue:{name:'Nina · Operações',start:briefing,lines:[
    {id:briefing,text:'São seis infectados por setor. Eles patrulham as ruas e perseguem quem avistam ou quem os acerta. Se um deles alcançar você, um toque é fatal. Use a metralhadora à distância e pegue o cartão perto da base.',replies:[
      {id:makeId(),text:'Onde fica a evacuação?',next:done}]},
    {id:done,text:'Siga a avenida central para o norte. A passagem abre quando a equipe eliminar os 24 alvos. Use o rádio com E.',replies:[
      {id:makeId(),text:'Entendido',next:null}]}
  ]}});
  add('gem','collect',1.65,26.4,{...depot,scale:.68,components:{
    inventoryPickup:{item:'Cartão de evacuação',amount:1,onTouch:true,perPlayer:true},
    light:{color:'#93dcff',intensity:19,range:4}
  },eventRules:[rule('inventoryCollect',[message('Cartão de evacuação recolhido.'),sound('pickup')])]});
  for(const [x,z,rotation] of [[-1.7,23,180],[2,21,180]]){
    add('utility-van','solid',x,z,{...depot,rotation,components:{
      vehicle:{maxSpeed:16,acceleration:13,steering:2,seatHeight:1.2},
      seats:[{role:'driver',x:-.4,y:1.2,z:.4},{role:'passenger',x:.4,y:1.2,z:.4}]
    }});
  }
  for(const [x,z,weapon] of [[-17,13,'shotgun'],[17,-14,'bazooka'],[3,26,'machine']]){
    add('crate','solid',x,z,{...depot,scale:.65,eventRules:[
      rule('interact',[{action:'equipWeapon',weapon},sound('chime'),
        message(weapon==='shotgun'?'Espingarda equipada.':weapon==='bazooka'?'Bazuca equipada.':'Metralhadora equipada.')])
    ]});
  }
  for(const x of [-3.1,0,3.1])add('crate','solid',x,-27,{...depot,scale:2.5,scaleY:1.5,scaleZ:.45,
    activation:{channel:'bloqueio norte',startsDisabled:false}});
  add('finish','decor',0,-30,{...depot,activation:{channel:'sinal evacuação'},
    components:{light:{color:'#65ffe2',intensity:48,range:10},
      particles:{color:'#65ffe2',rate:32,lifetime:1.6,size:.21,speed:2.3,spread:1.5,gravity:0,offset:1}},
    eventRules:[rule('interact',[sound('chime'),message('Evacuação concluída.'),complete],
      {...kills('gte',24),itemCondition:{item:'Cartão de evacuação',amount:1}})]
  });

  return {
    title:'Quarentena · Cidade Cinza',category:'terror',objects,objectives:[objective],
    terrain:{color:'#394c49',heights:Array(terrainGrid**2).fill(0)},
    playerSettings:{weapon:'machine',health:100,speed:5.4,camera:'both',restartOnDeath:true,
      flashlight:{color:'#fff1d0',intensity:105,range:20,angle:55,startsOn:false}},
    lighting:{sky:'#32354e',ambient:1.24,sun:1.15,sunColor:'#c5cafb',fog:true,visibility:52},
    hud:{health:true,inventory:true,points:true,objectives:true,collectibles:false},
    sceneRules:[rule('start',[message('Quatro setores, 24 zumbis. F ou clique para disparar. Pegue o cartão azul antes de sair da base.')])]
  };
}

