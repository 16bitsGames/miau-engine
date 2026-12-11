import { neutralVectorPose, vectorRootTrack } from './vector-animation.js';
import { vectorElement, vectorWorldOriginX, vectorWorldOriginY, vectorWorldScale } from './vector-graphics.js';

export function stationVectorHUD(makeId) {
  const item=(type,props)=>vectorElement(makeId(),type,props);
  return {mode:'hud',elements:[
    item('rect',{name:'Painel da estação',x:16,y:154,w:222,h:104,fill:'#172337',stroke:'#45647a',strokeWidth:1}),
    item('text',{name:'Vida do jogador',x:29,y:164,fill:'#d2fff1',fontSize:17,text:'VIDA  {{vida}} / {{vidaMaxima}}'}),
    item('bar',{name:'Barra de vida',x:29,y:191,w:195,h:12,fill:'#55e1bc',stroke:'#34516b'}),
    item('text',{name:'Contador de munição',x:29,y:215,fill:'#ffdc93',fontSize:17,text:'MUNIÇÃO  {{municao}} / {{capacidade}}'}),
    item('button',{name:'Botão de reiniciar',x:16,y:414,w:126,h:38,fontSize:16,fill:'#97e4d2',text:'Reiniciar',anchor:'bottom-left',action:'restart'})
  ]};
}

export function lighthouseVectorExample(makeId) {
  const elements=[];
  function shape(type,name,x,y,w,h,fill,extra={}) {
    const item=vectorElement(makeId(),type,{layer:'world',name,x,y,w,h,fill,...extra});
    elements.push(item);
    return item;
  }
  const rect=(...args)=>shape('rect',...args);
  const ellipse=(...args)=>shape('ellipse',...args);
  function path(name,x,y,points,fill,extra={}) {
    const w=Math.max(1,...points.map(point=>point[0]));
    const h=Math.max(1,...points.map(point=>point[1]));
    return shape('path',name,x,y,w,h,fill,{points,closed:true,strokeWidth:0,...extra});
  }
  ellipse('Lua',700,74,76,76,'#ffd492');
  path('Montanhas',5,168,[[0,155],[105,65],[170,119],[280,34],[372,92],[475,12],[550,122],[650,58],[750,128],[850,0],[955,150],[955,270],[0,270]],'#5a5280');
  path('Colinas do fundo',0,230,[[0,110],[120,73],[253,101],[347,46],[520,91],[650,37],[790,88],[960,19],[960,245],[0,245]],'#41456e');
  rect('Oceano',0,410,960,130,'#1c6379',{touchDamage:100,damageInterval:1});
  for (let i=0;i<9;i++) ellipse('Reflexo no mar '+(i+1),34+i*102,440+i%3*22,68,3,'#3d8b95');
  const islands=[[1.1,0,4.4],[6.7,.34,3.5],[11.6,.85,3.8],[16.6,1.35,3.8],[22.6,1.8,5.5]];
  for (const [index,[x,y,width]] of islands.entries()) {
    const left=vectorWorldOriginX+(x-width/2)*vectorWorldScale, top=vectorWorldOriginY-y*vectorWorldScale;
    path('Rocha '+(index+1),left,top,[[0,0],[width*32,0],[width*32-19,43],[width*32*.57,82],[22,69]],'#34404e');
    rect('Grama '+(index+1),left,top,width*32,8,'#86d7a9',{collision:true});
  }
  rect('Mureta de pedra',45,304,14,46,'#596575',{collision:true,stroke:'#9aabb6',strokeWidth:1});
  path('Ponto inicial',70,324,[[10,26],[10,0],[30,6],[10,12]],'#ffd492',{spawn:true,stroke:'#ffd492',strokeWidth:2});
  const left=80+22.9*32, top=350-1.8*32;
  path('Torre do farol',left,top-104,[[8,0],[34,0],[41,104],[0,104]],'#f7d6a4');
  rect('Faixa do farol',left+5,top-69,32,12,'#d96e68');
  rect('Lanterna do farol',left+6,top-110,30,16,'#ffea99');
  path('Telhado do farol',left+1,top-127,[[0,17],[20,0],[40,17]],'#d96e68');
  const beam=path('Feixe do farol',left-107,top-124,[[0,0],[115,17],[115,25],[0,35]],'#bd8e71',{pivotX:115,pivotY:21});
  const sweep={
    id:makeId(),name:'Luz do farol',layer:'world',duration:3200,loop:true,
    tracks:[{part:beam.id,keys:[0,-22,0,22,0].map((rz,index)=>({...neutralVectorPose,time:index*800,rz}))}]
  };
  rect('Porta do farol',left+14,top-25,13,25,'#39445c');
  const gateX=vectorWorldOriginX+23.05*vectorWorldScale;
  rect('Portão do farol',gateX,top-84,13,84,'#dd899d',{collision:true,channel:'portao-farol',stroke:'#ffd3d9',strokeWidth:2});
  rect('Alavanca do portão',gateX-74,top-24,20,24,'#76e5b6',{eventRules:[{
    event:'interact',chance:100,interval:1,actions:[
      {action:'disable',channel:'portao-farol',execution:'all'},
      {action:'animateModel',target:beam.id,clip:sweep.id},
      {action:'setVariable',name:'portao aberto',value:1},
      {action:'showMessage',text:'A alavanca abriu o portão do farol.'}
    ]
  }]});
  rect('Marco de chegada',vectorWorldOriginX+24.5*vectorWorldScale,top-36,16,36,'#f4ce8b',{eventRules:[{
    event:'interact',chance:100,interval:1,variableCondition:{name:'portao aberto',comparison:'eq',value:1},
    actions:[{action:'showMessage',text:'Você chegou ao Farol de Papel!'},{action:'completeMission'}]
  }]});
  const character={layer:'avatar'};
  const backLeg=rect('Perna de trás',475,277,9,15,'#3a4162',character);
  const backArm=ellipse('Braço de trás',472,265,9,19,'#bc744f',character);
  ellipse('Casaco',469,260,27,28,'#f5a266',character);
  const frontLeg=rect('Perna da frente',484,277,9,15,'#27324f',character);
  const frontArm=ellipse('Braço da frente',486,266,9,18,'#efb174',character);
  ellipse('Rosto',475,246,23,22,'#f8d7ae',character);
  ellipse('Capuz',469,239,31,17,'#a38dfa',character);
  ellipse('Olho',491,256,4,4,'#26223f',character);
  const stride=(part,sign,angle,reach)=>({
    part:part.id,keys:[1,0,-1,0,1].map((phase,index)=>({
      ...neutralVectorPose,time:index*150,rz:phase*sign*angle,x:phase*sign*reach,
      y:index%2 ? 0 : -1
    }))
  });
  const walking={
    id:makeId(),name:'Caminhada',layer:'avatar',duration:600,loop:true,trigger:'walking',
    tracks:[
      {part:vectorRootTrack,keys:[0,-2,0,-2,0].map((y,index)=>({...neutralVectorPose,y,time:index*150}))},
      stride(frontLeg,1,23,5),stride(backLeg,-1,23,5),
      stride(frontArm,-1,19,2),stride(backArm,1,19,2)
    ]
  };
  const ui={layer:'hud'};
  rect('Painel de instruções',14,14,262,62,'#272442',ui);
  shape('text','Título do HUD',26,20,225,30,'#ffe0ac',{...ui,text:'FAROL DE PAPEL',fontSize:21});
  shape('text','Instruções',26,49,225,20,'#dfd4fd',{...ui,text:'A/D · andar   Espaço · pular',fontSize:14});
  shape('button','Reiniciar',107,481,104,35,'#ffd492',{...ui,anchor:'bottom-left',text:'Reiniciar',fontSize:15,action:'restart'});
  return {
    title:'Farol de Papel',category:'plataforma',objects:[],
    objectives:[{id:makeId(),title:'Atravesse as ilhas e interaja com o farol.'}],
    playerSettings:{weapon:null,health:100,camera:'platform',speed:5.7,jumpHeight:1.95,jumpDuration:1},
    hud:{health:false,collectibles:false,inventory:false},
    vector:{mode:'2d',elements,animations:[walking,sweep]}
  };
}
