import {defaultWater} from '../water.js';
import {blankTerrainPaint,paintTerrain,terrainCell,terrainGrid,terrainHalf,terrainHeight,terrainPaintGrid,terrainSize} from '../terrain.js';

const riverCenter=z=>3.7*Math.sin(z*.14);
const hills=[[-17,-16,15,11],[17,-12,15,10],[-20,15,13,8],[17,18,15,10]];
function valleyTerrain(){
  const heights=Array(terrainGrid**2).fill(0);
  for(let row=1;row<terrainGrid-1;row++){
    const z=row*terrainCell-terrainHalf;
    for(let col=1;col<terrainGrid-1;col++){
      const x=col*terrainCell-terrainHalf;
      const mountain=hills.reduce((height,[cx,cz,size,peak])=>
        Math.max(height,peak*Math.max(0,1-Math.hypot(x-cx,z-cz)/size)**1.35),0);
      const channel=Math.max(0,1-(Math.abs(x-riverCenter(z))/6)**2);
      const end=Math.max(0,Math.min(1,(29-Math.abs(z))/5));
      heights[row*terrainGrid+col]=Math.round((mountain-3.1*channel*end)*100)/100;
    }
  }
  const terrain={heights,color:'#5e894a',materials:blankTerrainPaint()};
  const spacing=terrainSize/(terrainPaintGrid-1);
  for(let row=0;row<terrainPaintGrid;row++){
    const z=row*spacing-terrainHalf;
    for(let col=0;col<terrainPaintGrid;col++){
      const x=col*spacing-terrainHalf;
      const height=terrainHeight(terrain,x,z);
      const shore=Math.abs(x-riverCenter(z));
      if(Math.abs(z)<28 && shore>3.8 && shore<7.2 && height<.55)terrain.materials[row*terrainPaintGrid+col]=2;
      if(height>5.2)terrain.materials[row*terrainPaintGrid+col]=3;
    }
  }
  const trails=[
    [[-10,0],[-11,-6],[-14,-10],[-17,-16]],
    [[-10,0],[-8,7],[-9,11],[-10,17]],
    [[8,0],[9,7],[11,11],[14,15],[17,18]]
  ];
  for(const points of trails){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[toX,toZ]=points[i];
      const steps=Math.ceil(Math.hypot(toX-x,toZ-z)*2);
      for(let j=0;j<=steps;j++)paintTerrain(terrain.materials,x+(toX-x)*j/steps,z+(toZ-z)*j/steps,1.1,1);
    }
  }
  return terrain;
}
const rule=(event,actions)=>({event,interval:1,chance:100,actions});
const say=text=>({action:'showMessage',text});
export function valleyExample(makeId){
  const terrain=valleyTerrain(), height=(x,z)=>terrainHeight(terrain,x,z);
  const objects=[];
  const add=(assetId,behavior,x,z,extra={})=>objects.push({id:makeId(),assetId,behavior,x,z,
    y:Math.max(0,height(x,z)),rotation:0,scale:1,...extra});
  const objectives=['Visite o mirante ao norte da margem oeste.','Atravesse o rio de balsa, a nado ou pela ponte e suba ao marco leste.','Volte para a cabana no vale.']
    .map(title=>({id:makeId(),title}));
  for(const z of [-20,0,20])add('water-surface','decor',0,z,{y:0,scale:4.9,scaleY:1,scaleZ:2.5,components:{water:{...defaultWater,direction:0,strength:1.6}}});
  for(const x of [-4,0,4,8])add('house-floor-wood','solid',x,8,{y:0});
  add('spawn','spawn',-10,0);
  add('ferry-deck','solid',-7.2,0,{y:0,
    components:{path:{speed:2.5,repeat:'pingpong',startPause:6,points:[{x:14.4,y:0,z:0,pause:6}]}},
    eventRules:[{...rule('pathArrival',[say('A balsa chegou à margem leste. Ela parte em 6 segundos.')]),pathPoint:2},
      {...rule('pathArrival',[say('A balsa chegou à margem oeste. Ela parte em 6 segundos.')]),pathPoint:1}]});
  for(const x of [-10,10])add('house-floor-wood','decor',x,0,{y:0});

  for(const [x,z] of [[-25,-7],[-21,-9],[-15,-21],[-12,-10],[-20,11],[-24,16],[-13,19],
    [25,-8],[22,-16],[15,-19],[12,-13],[14,10],[20,14],[23,18],[17,24],[-20,22],[-10,22]]){
    add('tree','decor',x,z,{scale:1.15});
  }
  for(const [x,z] of [[-7,9],[9,9],[-9,16],[-15,-11],[13,13]])
    add('gem','decor',x,z,{scale:.42});
  add('crate','solid',-12,17,{scale:2.25,scaleY:1.75,scaleZ:1.6});
  const marks=[[-17,-16],[17,18],[-10,17]];
  for(const [index,[x,z]] of marks.entries()){
    add('finish','decor',x,z,{components:{light:{color:index===2?'#ffd074':'#9ffff3',intensity:20,range:7}},
      eventRules:[rule('interact',[{action:'completeObjective',target:objectives[index].id},{action:'playSound',sound:'chime'}])]});
  }
  return {title:'Vale das Duas Margens',category:'exploracao',objects,objectives,terrain,hud:{collectibles:false},
    lighting:{sky:'#96c7dc',ambient:2,sun:2.7,sunColor:'#fff3d7',fog:false},
    playerSettings:{weapon:null,health:100,camera:'both'},
    sceneRules:[rule('start',[say('Siga os objetivos e pressione E junto às bandeiras. Siga as trilhas pintadas. Atravesse pela balsa ou ponte, ou nade contra a correnteza.')])]};
}
