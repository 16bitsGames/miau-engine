// The scene is pure project data. All gameplay runs through the same graph as user projects.
export function graphExample(makeId){
  const objects=[];
  function add(assetId,name,x,z,props={}){
    const obj={id:makeId(),assetId,name,x,z,y:0,rotation:0,scale:1,behavior:'solid',...props};
    objects.push(obj);return obj;
  }
  const box=(name,x,y,z,scale,scaleY,scaleZ,color)=>add('primitive-cube',name,x,z,{y,scale,scaleY,scaleZ,color,behavior:'decor'});
  for(const z of [2,-2,-6]){
    for(const x of [-4,0,4])add('house-floor-stone','Piso',x,z,{color:'#35465b'});
    for(const x of [-6,6])add('house-wall','Parede lateral',x,z,{rotation:90,color:'#213046'});
  }
  for(const x of [-4,0,4])add('house-wall','Parede do fundo',x,-8,{color:'#273a51'});
  for(const x of [-4,4]){
    add('house-wall','Divisória',x,0,{color:'#28364b'});
    for(const z of [2,-2,-6])box('Faixa',x/2,.02,z,.09,.02,4,'#4be9eb');
    for(const y of [.2,1.9])box('Sinalização',x,y,.13,3.9,.08,.06,'#ffa844');
    for(const z of [-6,-3]){
      box('Coluna',x,0,z,.8,2.6,.8,'#192038');
      box('Luz',x,.2,z+.41,.2,2.2,.06,'#76faff');
    }
  }
  add('house-frame','Batente',0,0,{color:'#47526c'});
  const door=add('house-door','Portão',0,0,{behavior:'door',color:'#53698a'});
  const strip=box('Indicador',0,2.36,.14,1.5,.15,.11,'#ff644c');
  const light=add('empty','Luz do gerador',0,.9,{behavior:'decor',components:{light:{color:'#49ffce',range:6,intensity:18,height:2,startsOff:true}}});
  box('Gerador',-2.9,0,1.1,1.35,1.32,1.35,'#1a2840');
  for(let i=0;i<4;i++)box('Bobina',-3.35+i*.3,.23,1.81,.17,.88,.08,'#ffa531');
  add('empty','Luz do núcleo',0,-5,{behavior:'decor',components:{light:{color:'#ffb244',range:6,intensity:15,height:1.6}}});
  box('Pedestal',0,0,-5,1.6,.4,1.6,'#252848');
  const crystal=add('gem','Núcleo',0,-5,{y:.45,scale:1.55,behavior:'decor'});
  add('spawn','Entrada',0,1.48,{behavior:'spawn'});
  const say=text=>({action:'showMessage',text});
  const node=(eventId,eventName,x,y,next,actions=[],event='manual',extra={})=>({
    eventId,eventName,event,chance:100,interval:1,actions,graph:{x,y,next:next??undefined,...extra}});
  const playerRules=[
    {...node(1,'Gerador',0,0,2,[],'keyPressed'),inputKey:'g'},
    node(2,'Energizar',280,0,3,[{action:'setVariable',name:'energia',value:1}]),
    node(3,'Sinal verde',560,0,null,[
      {action:'changeProperty',target:strip.id,property:'color',value:'#3affbf'},
      {action:'lightOn',target:light.id},{action:'playSound',sound:'pickup'},say('Energia ligada! Pressione E no portão.')])
  ];
  door.eventRules=[
    node(4,'Painel',0,180,5,[],'interact'),
    node(5,'Tem energia?',280,180,6,[],'manual',{test:{source:'variable',name:'energia',comparison:'eq',value:1},no:8}),
    node(6,'Destravar',560,180,7,[],'manual',{delay:.75}),
    node(7,'Liberar passagem',840,180,null,[{action:'openDoor'},{action:'playSound',sound:'chime'},say('Atravesse o portão e pressione E no núcleo.')]),
    node(8,'Sem energia',560,355,null,[say('Sem energia. Pressione G para ligar o gerador.'),{action:'playSound',sound:'alert'}])
  ];
  crystal.eventRules=[
    node(9,'Extrair',0,520,10,[],'interact'),
    node(10,'Resgate',280,520,null,[{action:'addScore',amount:100},{action:'completeMission'}])
  ];
  return {title:'Núcleo Zero',category:'aventura',objects,playerRules,objectives:[{id:makeId(),title:'Use E no portão, ligue o gerador com G e recupere o núcleo.'}]};
}
