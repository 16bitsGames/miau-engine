const rule = (event,actions,extra={})=>({event,chance:100,interval:1,actions,...extra});
const say = text=>({action:'showMessage',text});
const set = (name,value)=>({action:'setVariable',name,value});
const eq = (name,value)=>({variableCondition:{name,comparison:'eq',value}});
const sound = id=>({action:'playSound',sound:id});

function builder(makeId,title,category,steps) {
  const objects = [];
  const objectives = steps.map(title=>({id:makeId(),title}));
  const add = (assetId,behavior,x,z,details={})=>{
    const object = {id:makeId(),assetId,behavior,x,y:0,z,rotation:0,scale:1,...details};
    objects.push(object);
    return object;
  };
  const complete = index=>({action:'completeObjective',target:objectives[index].id});
  return {add,complete,scene:{title,category,objects,objectives}};
}

export function arenaExample(makeId) {
  const {add,complete,scene} = builder(makeId,'Câmara do Prisma','aventura',[
    'Ative o prisma e sobreviva à primeira rodada.',
    'Volte ao prisma e vença a segunda rodada.',
    'Ative a última rodada e derrote o guardião.'
  ]);
  for (const x of [-4,0,4]) for (const z of [-4,0,4]) {
    add('house-floor-stone','solid',x,z);
    if (x!==0) add('house-wall','solid',Math.sign(x)*6,z,{rotation:90});
    if (z!==0) add('house-wall','solid',x,Math.sign(z)*6);
  }
  add('spawn','spawn',0,4.4);
  const core = add('crate','solid',0,2.5,{components:{light:{color:'#c177ff',intensity:48,range:8}},eventRules:[]});
  for (const [x,z] of [[-3,-1],[3,0],[-3,2],[3,-3]]) add('crate','solid',x,z,{scale:.72});
  for (const x of [-4.6,4.6]) {
    add('gem','decor',x,3.8,{scale:.65,components:{healOnTouch:{amount:30,consume:true},light:{color:'#6affb5',intensity:16,range:4}}});
  }
  for (let i=0;i<3;i++) {
    const channel = 'rodada-'+(i+1);
    core.eventRules.push(rule('interact',[
      {action:'enable',channel,execution:'one'},set('rodada',2*i+1),sound('alert'),say('Rodada '+(i+1)+' iniciada.')
    ],eq('rodada',2*i)));
    for (const [x,z] of [[-4.3,-3.8],[0,-4.8],[4.3,-3.8]]) {
      const monster = add('scene-character','decor',x,z,{scale:1+i*.13,activation:{channel},
        components:{pursue:{speed:2.1+i*.5},health:{health:45+i*20,hide:true,damage:{}},light:{color:i===2?'#ff4c55':'#ffd266',intensity:16,range:4}},
        eventRules:[rule('destroyed',[set('rodada',2*i+2),{action:'addScore',amount:100*(i+1)},sound('chime'),
          say(i===2?'As três rodadas terminaram.':'Rodada vencida. Volte ao prisma.'),complete(i)])]});
      monster.eventRules.push(rule('near',[{action:'punchPlayer',target:monster.id,amount:13+i*4,range:.75}],{distance:1.1,interval:1.35}));
    }
  }
  return {...scene,playerSettings:{weapon:'pistol',health:120,camera:'both'},
    lighting:{sky:'#241937',ambient:1.35,sun:.8,sunColor:'#a58eff',fog:false},
    hud:{collectibles:false},
    sceneRules:[rule('start',[say('Pressione E no prisma. Três rodadas sorteiam inimigos. Use F ou clique para disparar.')])]};
}

export function platformExample(makeId) {
  const {add,complete,scene} = builder(makeId,'Saltos do Céu','plataforma',[
    'Recolha os três cristais das plataformas.',
    'Alcance a bandeira no topo e pressione E.'
  ]);
  const platforms = [[0,0,5],[0,.55,2.45],[1.05,1.1,0],[-.1,1.7,-2.55],[-1.1,2.3,-5.15],[0,2.9,-7.75],[1.1,3.5,-10.35],[0,4.1,-12.95]];
  for (const [index,[x,y,z]] of platforms.entries()) {
    add('platform','solid',x,z,{y,components:index===4?{checkpoint:{}}:undefined});
    if (index>1) add('crate','decor',x,z,{y:Math.max(0,y/2-.15),scale:.75,scaleY:Math.max(.25,y/1.3)});
  }
  for (const z of [3,-6,-14]) add('lava','hazard',0,z,{scale:5,scaleY:.7});
  for (const [x,z] of [[-6,4],[6,0],[-6,-6],[6,-11]]) add('tree','decor',x,z,{scale:1.3});
  add('spawn','spawn',0,5,{y:.53});
  for (const index of [2,4,6]) {
    const [x,y,z] = platforms[index];
    const key = 'cristal-'+index;
    const gem = add('gem','collect',x,z,{y:y+.51,scale:.68,components:{inventoryPickup:{item:'Cristal',amount:1,onTouch:false}},eventRules:[]});
    gem.eventRules.push(rule('interact',[{action:'collectObject',target:gem.id},set(key,1),
      {action:'addVariable',name:'cristais',value:1},{action:'addScore',amount:100},sound('pickup')],eq(key,0)));
    gem.eventRules.push(rule('interact',[complete(0),say('Três cristais recolhidos. Agora alcance a bandeira.')],eq('cristais',3)));
  }
  const [x,y,z] = platforms.at(-1);
  add('finish','decor',x,z,{y:y+.5,eventRules:[
    rule('interact',[say('Chegada!'),sound('chime'),complete(1)],eq('cristais',3)),
    rule('interact',[say('Recolha os três cristais antes da chegada.')],{variableCondition:{name:'cristais',comparison:'lte',value:2}})
  ]});
  return {...scene,playerSettings:{weapon:null,health:100,camera:'third'},hud:{inventory:false},lighting:{sky:'#5279ad',ambient:2.4,sun:2.8,sunColor:'#fff1ce',fog:false},
    sceneRules:[rule('start',[say('Espaço para pular. Use E perto dos cristais e da bandeira. A lava devolve você ao início ou ao checkpoint.')])]};
}
 
export function sideScrollerExample(makeId) {
  const {add,complete,scene}=builder(makeId,'Travessia dos Cristais','plataforma',[
    'Recolha os três cristais pelo caminho.',
    'Chegue à bandeira e pressione E para seguir ao mirante.'
  ]);
  const nextId=makeId(),arrival=makeId();
  const islands=[[0,0,1.4],[4.6,.35,1],[8.7,.8,1],[12.8,1.2,1.1],
    [17,.75,1],[21.2,1.2,1],[25.4,1.65,1],[30,1.25,1.4]];
  for(const [index,[x,y,scale]] of islands.entries()){
    add('platform','solid',x,0,{y,scale,scaleY:1,scaleZ:1.2,
      ...(index===3 ? {components:{checkpoint:{},light:{color:'#8df7cb',intensity:17,range:4}}} : {})});
    add('crate','decor',x,-.65,{y:y-1.7,scale:scale*.84,scaleY:1.35});
  }
  for(let x=-1;x<=32;x+=6)add('lava','hazard',x,0,{y:-.18,scale:2,scaleY:1});
  for(let x=-5;x<=34;x+=4){
    const index=(x+5)/4;
    add('tree','decor',x,-4-index%3,{y:-.9,scale:1.2+index%3*.35});
  }
  add('spawn','spawn',0,0,{y:.52});
  for(const index of [1,4,6]){
    const [x,y]=islands[index];
    add('gem','collect',x,0,{y:y+.52,scale:.72,components:{inventoryPickup:{item:'Cristal',amount:1,onTouch:true,perPlayer:true}},
      eventRules:[
        rule('inventoryCollect',[{action:'addScore',amount:100},sound('pickup')]),
        rule('inventoryCollect',[complete(0),say('Três cristais reunidos. Siga até a bandeira.')],{itemCondition:{item:'Cristal',amount:3}})
      ]});
  }
  add('finish','decor',31,0,{y:1.75,eventRules:[
    rule('interact',[{action:'changeScene',scene:nextId,arrival,keepHealth:true,keepInventory:true,keepScore:true}],{itemCondition:{item:'Cristal',amount:3}})
  ]});
  const playerSettings={weapon:null,health:100,camera:'platform'};
  const {add:addSummit,complete:completeSummit,scene:summit}=builder(makeId,'Ponte do Mirante','plataforma',[
    'Atravesse as plataformas do mirante e alcance a bandeira.'
  ]);
  const ledges=[[0,.6,1.4],[4.6,1.1,1],[8.7,1.5,1],[12.8,2,1],
    [17,2.4,1],[21.3,2.8,1.4]];
  for(const [x,y,scale] of ledges){
    addSummit('platform','solid',x,0,{y,scale,scaleY:1,scaleZ:1.2});
    addSummit('tree','decor',x,-5,{y:-1,scale:1.5});
  }
  for(let x=-1;x<=23;x+=6)addSummit('lava','hazard',x,0,{y:-.18,scale:2,scaleY:1});
  addSummit('spawn','spawn',-1.4,0,{y:1.12});
  addSummit('spawn','spawn',0,0,{id:arrival,y:1.12});
  addSummit('finish','decor',22.3,0,{y:3.3,eventRules:[
    rule('interact',[sound('chime'),say('Travessia concluída!'),completeSummit(0)],{itemCondition:{item:'Cristal',amount:3}})
  ]});
  const {title,...summitContent}=summit;
  return {...scene,firstSceneName:'Travessia da Lava',playerSettings,
    hud:{collectibles:true,inventory:true,points:true},
    lighting:{sky:'#7299d4',ambient:2,sun:2.1,sunColor:'#fff0c9',fog:false},
    sceneRules:[rule('start',[say('Use A/D ou as setas para mover e Espaço para saltar. Recolha três cristais e use E na bandeira.')])],
    scenes:[{...summitContent,id:nextId,name:title,playerSettings,
      hud:{collectibles:false,inventory:true,points:true},
      lighting:{sky:'#795995',ambient:1.8,sun:2.2,sunColor:'#ffc5a1',fog:false},
      sceneRules:[rule('start',[say('Ponte do Mirante. Leve os três cristais até a bandeira final.')])]}]};
}
