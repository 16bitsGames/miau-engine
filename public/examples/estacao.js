import { stationVectorHUD } from '../vector-demos.js';

export function stationExample(makeId=()=>crypto.randomUUID(),{unarmed=false}={}) {
  const objects = [];
  const group = name=>({groupId:makeId(),groupName:name});
  const add = (assetId,behavior,x,z,properties={})=>{
    const placement = {id:makeId(),assetId,behavior,x,y:0,z,rotation:0,scale:1,...properties};
    objects.push(placement);
    return placement;
  };
  const goals = [
    'Recolha o cartão azul na segurança, à esquerda.',
    'Com o cartão, pressione Q perto da porta do laboratório, à direita.',
    'Derrote a criatura liberada pela abertura do laboratório.'
  ].map(title=>({id:makeId(),title}));
  const act = (action,fields={})=>({action,...fields});
  const say = text=>act('showMessage',{text});
  const sound = id=>act('playSound',{sound:id});
  const complete = index=>act('completeObjective',{target:goals[index].id});
  const points = amount=>act('addScore',{amount});
  const target = (action,channel,execution='all')=>act(action,{channel,execution});
  const state = (name,value)=>({name,value,comparison:'eq'});
  const set = (name,value)=>act('setVariable',{name,value});
  const has = item=>({item,amount:1});
  const remove = item=>act('removeItem',{item,amount:1});
  const give = item=>act('giveItem',{item,amount:1});
  const rule = (event,actions,options={})=>({event,chance:100,interval:1,actions,...options});
  const light = (color,intensity=25,range=7)=>({light:{color,intensity,range}});
  const floor = (x,z,style,scope)=>add('house-floor-'+style,'solid',x,z,scope);
  const wall = (x,z,rotation,scope,frame=false)=>add(frame?'house-frame':'house-wall','solid',x,z,{rotation,...scope});
  const door = (x,z,rotation,scope,eventRules)=>add('house-door','door',x,z,{rotation,...scope,eventRules});
  const marker = (x,z,actions,options)=>add('trigger-zone','trigger',x,z,{eventRules:[rule('enter',actions,options)]});
  const card = 'Cartão azul', fuse = 'Fusível industrial', permit = 'Credencial de evacuação';

  const corridor = group('Corredor central');
  const end = group('Comporta e evacuação');
  for (const z of [8,4,0,-4,-8,-12,-16,-20,-24,-28]) floor(0,z,'stone',corridor);
  wall(0,10,0,corridor);
  wall(0,-30,0,end);
  for (const z of [-24,-28]) for (const side of [-1,1]) wall(side*2,z,90,end);
  wall(0,-22,0,end,true);

  const sections = [
    {name:'Segurança',side:-1,entry:8},
    {name:'Enfermaria',side:1,entry:8},
    {name:'Arquivo',side:-1,entry:0},
    {name:'Laboratório',side:1,entry:0},
    {name:'Gerador',side:-1,entry:-8},
    {name:'Contenção',side:1,entry:-8},
    {name:'Depósito',side:-1,entry:-16},
    {name:'Alojamento',side:1,entry:-16}
  ];
  const rooms = new Map();
  for (const {name,side,entry} of sections) {
    const scope = group(name);
    rooms.set(name,scope);
    for (const z of [entry,entry-4]) {
      floor(side*4,z,side<0?'wood':'stone',scope);
      wall(side*6,z,90,scope);
      wall(side*2,z,90,scope,z===entry);
    }
    if (entry===8) wall(side*4,entry+2,0,scope);
    wall(side*4,entry-6,0,scope);
  }
  const prop = (room,asset,behavior,x,z,properties={})=>add(asset,behavior,x,z,{...rooms.get(room),...properties});
  const console = (room,x,z,components,eventRules)=>prop(room,'crate','solid',x,z,{scale:.72,components,eventRules});
  const pickup = (room,x,z,item,value,color)=>{
    const piece = prop(room,'gem','collect',x,z,{components:{...light(color,13,4),
      inventoryPickup:{item,amount:1,onTouch:false}}});
    piece.eventRules = [
      rule('interact',[act('collectObject',{target:piece.id})]),
      rule('inventoryCollect',[points(value),sound('pickup'),say(item+' recolhido.')])
    ];
    return piece;
  };
  add('spawn','spawn',0,8.8);
  pickup('Segurança',-4.7,6.2,card,100,'#4a9fff');
  prop('Segurança','crate','solid',-5.1,4.6,{scale:.65});
  console('Enfermaria',4.5,7.2,light('#5df0b0'),[rule('interact',[say('Enfermaria. O suprimento restaura até 40 de vida.')])]);
  prop('Enfermaria','gem','decor',4.9,5.5,{components:{healOnTouch:{amount:40,consume:true}}});
  prop('Arquivo','crate','solid',-4.8,-3.7,{scale:1.15});
  console('Arquivo',-4.8,.2,{},[
    rule('interact',[say('Registro 07. A abertura do laboratório pode soltar uma criatura. Siga as luzes laranja até o gerador.')])
  ]);

  door(2,0,90,rooms.get('Laboratório'),[
    rule('keyPressed',[act('openDoor'),set('laboratório aberto',1),complete(1),points(150),
      sound('chime'),say('Laboratório aberto. A criatura está à solta.'),target('enable','criaturas','one')],
      {inputKey:'q',itemCondition:has(card),variableCondition:state('laboratório aberto',0)}),
    rule('keyPressed',[say('O leitor do laboratório exige o cartão azul.'),sound('alert')],
      {inputKey:'q',variableCondition:state('laboratório aberto',0)})
  ]);
  const capturedFuse = pickup('Laboratório',4.8,-3.6,fuse,200,'#ffb366');
  capturedFuse.eventRules[1].actions.push(sound('alert'));
  prop('Laboratório','crate','solid',4.7,-1.7,{scale:.55});
  prop('Laboratório','gem','decor',3.7,-2,{components:{damageOnTouch:{amount:20,interval:1.5}}});

  prop('Gerador','platform','solid',-4.1,-7.6,{scale:.52,components:{checkpoint:{},...light('#ff984a',20)}});
  console('Gerador',-4.7,-10.8,light('#ff9e42',36),[
    rule('interact',[remove(fuse),give(permit),set('energia',1),target('enable','energia'),
      act('healPlayer',{amount:25}),points(250),sound('chime'),
      say('Energia restaurada. As luzes frias indicam o caminho até a comporta.')],
      {itemCondition:has(fuse),variableCondition:state('energia',0)}),
    rule('interact',[say('O gerador precisa do fusível do laboratório.')],{variableCondition:state('energia',0)})
  ]);
  for (const [room,x,z] of [['Contenção',4.4,-8.4],['Arquivo',-4,-.5]]) {
    const creature = prop(room,'scene-character','decor',x,z,{activation:{channel:'criaturas'},components:{
      pursue:{speed:3.6},health:{health:100,hide:true,damage:{pistol:34,machine:12,shotgun:50,bazooka:100}},
      ...light('#ff3548',30,6)
    },eventRules:[rule('destroyed',[points(125),sound('chime'),say('Criatura neutralizada. Missão concluída.'),act('completeMission')])]});
    creature.eventRules.push(rule('near',[act('punchPlayer',{target:creature.id,amount:24,range:.75})],{distance:1.05,interval:1.1}));
  }
  prop('Contenção','gem','decor',5,-11.8,{components:{damageOnTouch:{amount:15,interval:2}}});
  prop('Depósito','crate','solid',-4.8,-18.4,{scale:1.15});
  prop('Alojamento','platform','solid',4.5,-19.7,{scale:.52,components:{healOnTouch:{amount:30,consume:false}}});
  for (const z of [-12,-19,-25]) add('gem','decor',1.45,z,{y:1.5,scale:.65,activation:{channel:'energia'},components:light('#54d9ff',45,8)});
  add('gem','decor',1.45,5.8,{y:1.5,scale:.65,components:light('#ff553f',24,7)});
  marker(0,4,[say('Luzes de emergência ativas. A enfermaria fica à direita.')],{chance:55});
  marker(0,-6,[sound('alert')],{chance:35,variableCondition:state('energia',0)});

  door(0,-22,0,end,[
    rule('interact',[act('openDoor'),remove(permit),set('comporta',1),points(200),sound('chime'),
      say('Comporta aberta. O terminal fica no fim da passagem.')],
      {itemCondition:has(permit),variableCondition:state('comporta',0)}),
    rule('interact',[say('Comporta travada. Restaure a energia no gerador.')],{variableCondition:state('comporta',0)})
  ]);
  add('crate','solid',0,-28,{...end,components:light('#92fff0',47,8),eventRules:[
    rule('interact',[act('teleportPlayer',{x:0,y:3.5,z:-35}),points(300),sound('chime'),
      say('Evacuação concluída. Você saiu da Estação 17.')],{variableCondition:state('comporta',1)})
  ]});
  add('platform','solid',0,-35,{...end,y:3,scale:2,scaleY:1});
  add('finish','decor',0,-36,{...end,y:3.5});

  return {
    title:unarmed?'Estação 17 · Sem armas':'Estação 17 · Protocolo de Evacuação',category:'terror',objects,objectives:goals,
    playerSettings:{weapon:unarmed?null:'pistol',health:120,camera:'both',punchDamage:38,punchRange:1.15},
    hud:{health:false,collectibles:true,points:true,inventory:true,objectives:true},
    vector:stationVectorHUD(makeId),
    lighting:{sky:'#121728',ambient:.74,sun:.42,sunColor:'#91adff',fog:true,visibility:35},
    sceneRules:[rule('start',[say(unarmed ? 'Estação 17. Use E para interagir e clique para dar socos. Encontre o cartão na primeira sala à esquerda.' : 'Estação 17. Use E para interagir e F para disparar. Encontre o cartão na primeira sala à esquerda.')])],
    playerRules:[
      rule('inventoryCollect',[complete(0),say('Cartão azul recolhido. Pressione Q junto à porta do laboratório.')],{inventoryItem:card}),
      rule('damage',[sound('alert'),say('Vida baixa. Procure a enfermaria ou o alojamento.')],{maxHealth:45}),
      rule('death',[sound('alert')])
    ]
  };
}
