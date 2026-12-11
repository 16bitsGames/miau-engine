import {brushTerrain,terrainGrid} from '../terrain.js';

const rule=(event,actions)=>({event,chance:100,interval:1,actions});
const say=text=>({action:'showMessage',text});
const sound=id=>({action:'playSound',sound:id});

function build(makeId,title,category,steps) {
  const objects=[], objectives=steps.map(title=>({id:makeId(),title}));
  function add(assetId,behavior,x,z,fields={}) {
    const object={id:makeId(),assetId,behavior,x,y:0,z,rotation:0,scale:1,...fields};
    objects.push(object);
    return object;
  }
  return {
    add,
    complete:index=>({action:'completeObjective',target:objectives[index].id}),
    scene:{title,category,objectives,objects,playerSettings:{weapon:null,health:100,camera:'third'},hud:{health:false,collectibles:false}}
  };
}

function terrain(color,hills) {
  const heights=Array(terrainGrid**2).fill(0);
  for(const [x,z,radius,height] of hills)brushTerrain(heights,x,z,radius,height,'raise');
  return {color,heights};
}

export function raceExample(makeId) {
  const {add,scene}=build(makeId,'Circuito da Serra','corrida',[]);
  add('spawn','spawn',-12.6,8);
  const grid=[[-11,8],[-14,8]];
  for(const x of [-17,-20,-23,-26])for(const z of [8,5,2,-1]){
    if(grid.length<16)grid.push([x,z]);
  }
  for(const [x,z] of grid)add('crate','solid',x,z,{rotation:180,scaleY:.55,scaleZ:1.25,
    components:{vehicle:{maxSpeed:13,acceleration:8,steering:2.2,seatHeight:1}}});
  for(let t=-12;t<=12;t+=4) {
    for(const x of [-12,12])add('house-floor-stone','decor',x,t);
    if(Math.abs(t)<12)for(const z of [-12,12])add('house-floor-stone','decor',t,z);
  }
  const gates=[[-12,-9],[9,-12],[12,9],[-9,12]];
  for(const [index,[x,z]] of gates.entries()){
    const finish=index===gates.length-1;
    add(finish?'finish':'gem','decor',x,z,{y:.7,components:{
      raceGate:{order:index+1,finish,laps:2,radius:3.1,vehicleOnly:true},
      light:{color:finish?'#fff089':'#75dcff',intensity:16,range:6}},
      eventRules:[rule('racePass',[sound(finish?'chime':'pickup')])]});
  }
  for(const [x,z] of [[-6,-6],[-6,6],[6,-6],[6,6]])add('tree','solid',x,z,{scale:1.7});
  for(const [x,z] of [[-23,-12],[22,-12],[-23,6],[23,6],[-7,23],[10,23],[-9,-21],[8,-21]])add('tree','decor',x,z);
  return {...scene,terrain:terrain('#63804a',[[-24,-17,10,6],[23,-15,10,5],[-24,16,10,4],[23,17,10,7],[4,0,7,3]]),
    lighting:{sky:'#90b2c9',ambient:2,sun:2.4,sunColor:'#fff1cc',fog:false},
    sceneRules:[rule('start',[say('Entre no carro com E e marque Pronto com K. Ao sinal, complete duas voltas passando pelos quatro pontos na ordem.')])]};
}

export function cityExample(makeId) {
  const {add,complete,scene}=build(makeId,'Distrito 08','simulacao',[
    'Assuma o volante da van ao lado da central.',
    'Dirija até o armazém e use E para recolher a encomenda.',
    'Volte à central e use Entregar no inventário perto do balcão.'
  ]);
  scene.hud.objectivesAtStart=false;
  add('spawn','spawn',-10.8,11);
  const opening=makeId(),instructions=makeId(),accepted=makeId(),accept=makeId();
  add('scene-character','decor',-11.6,11.7,{rotation:135,
    dialogue:{name:'Lia · Central de entregas',start:opening,lines:[
      {id:opening,text:'Temos uma entrega para o armazém. Mostre seu crachá de entregador para assumir a rota.',replies:[
        {id:makeId(),text:'Onde encontro o crachá?',next:instructions},
        {id:accept,text:'Aceitar a missão de entrega',next:accepted,requires:{item:'Crachá de entregador',amount:1}},
        {id:makeId(),text:'Conversar depois',next:null}
      ]},
      {id:instructions,text:'O crachá está no marcador dourado ao lado da central, a poucos passos ao norte. Recolha-o e volte aqui.',replies:[
        {id:makeId(),text:'Voltar à conversa',next:opening}
      ]},
      {id:accepted,text:'A rota foi liberada. Assuma o volante da van e siga a primeira etapa no painel.',replies:[
        {id:makeId(),text:'Entendido',next:null}
      ]}
    ]},
    eventRules:[{...rule('dialogueChoice',[{action:'startObjectives'},sound('chime')]),dialogueReply:accept}]
  });
  add('gem','collect',-12.2,9.3,{scale:.55,components:{
    inventoryPickup:{item:'Crachá de entregador',amount:1,onTouch:true},
    light:{color:'#ffcb62',intensity:22,range:4}
  }});

  add('gem','collect',-9.8,9.3,{scale:.58,components:{inventoryPickup:{item:'Kit de primeiros socorros',amount:1,onTouch:true}}});
  add('utility-van','solid',-8.5,11,{rotation:180,
    components:{vehicle:{maxSpeed:12,acceleration:8,steering:2,seatHeight:1.2},seats:[
      {role:'driver',x:.4,y:1.2,z:.38},{role:'passenger',x:-.4,y:1.2,z:.38},
      {role:'passenger',x:-.4,y:1.2,z:-.46},{role:'passenger',x:.4,y:1.2,z:-.46}] },
    eventRules:[rule('vehicleEnter',[complete(0),say('Armazém: siga até a esquina nordeste. O pacote brilha em azul.')])]});
  for(let t=-20;t<=20;t+=4){
    add('house-floor-stone','decor',-8,t);
    add('house-floor-stone','decor',8,t);
    if(t!==-8&&t!==8){
      add('house-floor-stone','decor',t,-8);
      add('house-floor-stone','decor',t,8);
    }
  }
  for(const [index,[x,z]] of [[-15,-15],[0,-16],[16,-15],[-16,0],[0,0],[16,1],[-16,16],[1,16],[16,16]].entries()){
    add('crate','solid',x,z,{scale:4.6,scaleY:2+index%4,scaleZ:4.3});
    add('house-floor-wood','decor',x,z+3);
    add('tree','decor',x-3.5,z+3);
  }
  const parcel=add('gem','collect',13,-12,{y:.7,components:{inventoryPickup:{item:'Encomenda',amount:1,onTouch:false},
    light:{color:'#56caff',intensity:30,range:8}},eventRules:[]});
  parcel.eventRules.push({...rule('interact',[{action:'collectObject',target:parcel.id},complete(1),sound('pickup'),say('Encomenda recolhida. Volte ao balcão verde e abra o inventário com I.')]),
    variableCondition:{name:'entrega',comparison:'eq',value:0}});
  parcel.eventRules[0].actions.push({action:'setVariable',name:'entrega',value:1});
  add('crate','decor',-13,11,{scale:.8,components:{light:{color:'#7bff9d',intensity:36,range:8}},eventRules:[
    {...rule('inventoryDeliver',[complete(2),{action:'setVariable',name:'entrega',value:2},sound('chime'),say('Encomenda entregue!')]),
      inventoryItem:'Encomenda',variableCondition:{name:'entrega',comparison:'eq',value:1}},
    rule('interact',[say('Para entregar uma encomenda, abra o inventário com I e escolha Entregar.')])
  ]});
  return {...scene,terrain:terrain('#536b53',[[-24,-23,9,3],[24,23,9,4]]),
    playerRules:[
      {...rule('inventoryUse',[{action:'healPlayer',amount:25},{action:'removeItem',item:'Kit de primeiros socorros',amount:1},say('Kit de primeiros socorros usado.')]),inventoryItem:'Kit de primeiros socorros'}
    ],
    lighting:{sky:'#667eac',ambient:2.2,sun:1.9,sunColor:'#ffe1ac',fog:false},
    sceneRules:[rule('start',[say('Converse com Lia usando E para iniciar a missão. Recolha o crachá perto da central.')])]};
}

