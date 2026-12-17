import {circuit} from '../circuit.js';

const nodes=[[-45,0],[-45,-19],[-42,-36],[-31,-47],[-11,-49],[8,-41],[24,-43],[42,-39],[52,-24],[51,-8],[41,5],[24,11],[17,23],[20,40],[12,52],[-6,55],[-23,48],[-39,42],[-45,28],[-45,14]].map(([x,z])=>({x,z}));
const road=circuit(nodes);
export const coastKit=[];
function model(id,name,parts,behavior='decor'){
  coastKit.push({id:'costa-'+id,name,parts,source:'model',collision:behavior==='solid'?'bounds':'none',behavior});
}
const b=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>({shape:'box',color,x,y,z,w,h,d,rx,ry,rz});
const c=(...args)=>({...b(...args),shape:'cylinder'});
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).flat();
const white='#fff8dc',yellow='#ffbd24',ink='#111a30',red='#ff3546',teal='#09c9bd',steel='#61728a';
for(const [id,color,trim,name] of [['sol',yellow,ink,'Sol GT'],['onda',teal,white,'Onda'],['rubi',red,white,'Rubi'],['iris','#935cf6',yellow,'Íris']]){
  const parts=[c('#1d2335',0,.007,0,2.6,.04,4.8),b(ink,0,.27,0,1.96,.21,4.12),b(color,0,.55,0,2.04,.48,4),
    b(color,0,.79,1.26,1.92,.18,1.43,5),b('#153452',0,.98,-.19,1.73,.58,1.73),
    b('#315474',0,1.03,.74,1.7,.1,.96,34),b(ink,0,1.02,-1.19,1.77,.12,.85,-35),
    b(color,0,1.34,-.23,1.77,.11,1.48),b(ink,0,.54,-2.02,1.86,.25,.06),
    b(ink,0,1.12,-1.83,2.17,.085,.36),b(trim,0,1.4,-.2,.31,.025,1.41),
    b(trim,0,.897,1.41,.31,.025,1.12,5),b(white,0,.51,-2.06,.48,.13,.03)];
  for(const d of [-1,1]){
    parts.push(b(ink,d*.68,.93,-1.81,.08,.43,.13),b(color,d*1.08,1.11,-1.84,.05,.23,.43),
      b('#ff143d',d*.61,.61,-2.061,.6,.1,.04),b(white,d*.68,.68,2.021,.52,.16,.05),
      b(trim,d*1.03,.42,0,.035,.13,1.75),b(color,d*1.02,1,.6,.29,.12,.19),
      b(color,d*.862,1,-.45,.07,.6,.11),c(steel,d*.67,.24,-2.09,.17,.22,.17,90));
    for(const z of [-1.29,1.29])parts.push(c('#131529',d*.96,.375,z,.76,.3,.76,0,0,90),
      c(white,d*1.12,.375,z,.53,.04,.53,0,0,90),c(ink,d*1.15,.375,z,.34,.045,.34,0,0,90));
  }
  model(id,name,parts);
}
// Each sector is an editable mesh. Shared edge samples prevent cracks between bends.
nodes.forEach(({x,z},i)=>{
  const vertices=[],faces=[];
  for(let j=0;j<12;j++){
    const a=road.line[i*12+j].s,d=road.line[i*12+j+1].s;
    const panel=(left,right,color,y=.02,h=y)=>{
      const indices=[[a,left,y],[a,right,h],[d,right,h],[d,left,y]].map(([s,l,v])=>{
        const p=road.sample(s,l);
        return vertices.push([(p.x-x)/4,v,(p.z-z)/4])-1;
      });
      faces.push({indices,color});
    };
    panel(-5.4,5.4,'#354058');
    if(j%6<2)panel(-.07,.07,white,.035);
    for(const k of [-1,1]){
      panel(k*5.15,k*5.36,white,.04);
      panel(k*5.4,k*6.1,j%2?white:red,.035);
      panel(k*6.1,k*7.55,teal);
      panel(k*7.55,k*7.55,j%6<3?ink:steel,0,.69);
      panel(k*7.55,k*7.55,j%6<3?yellow:white,.69,.83);
    }
  }
  model('via-'+i,'Riviera · setor '+(i+1),[{...b(white,0,0,0,4,1,4),mesh:{vertices,faces}}]);
});
model('meta','Pórtico quadriculado',[...[-1,1].flatMap(k=>[b(ink,k*6.45,3,0,.52,6,.78),b(red,k*6.45,1.2,0,.62,2.4,.85)]),
  b(ink,0,5.7,0,11.9,1.54,.8),b(yellow,0,6.56,0,12,.18,.91),
  ...row(14,i=>[b(white,(i-6.5)*.82,5.44+i%2*.47,0,.82,.47,.82),b(i%2?white:ink,(i-6.5)*.8,.055,0,.8,.025,.6)])]);
model('festival','Bandeirolas',[
  ...[-1,1].map(k=>b(ink,k*5.8,2.8,0,.1,5.6,.1)),
  b(ink,0,5.5,0,11.7,.04,.04),
  ...row(16,i=>({...b([yellow,white,red,teal][i%4],(i-7.5)*.71,5.16,0,.62,.66,.06,0,0,180),shape:'triangle'}))
]);
model('espuma','Marolas',row(14,i=>b(i%3?'#66e4db':'#c4fff6',Math.sin(i*7)*4,.01,i*.7-5,1+i%4,.04,.083)));
model('mar','Mar de jade',[b('#28bfc4',0,-.055,0,10,.1,10)]);
model('ilha','Ilha de basalto',[{...c('#43546b',0,2,0,10,5,9),shape:'taper'},c('#72ad6d',0,4.5,0,5.48,.34,5)]);
model('nuvem','Nuvem de verão',row(5,i=>({...b(white,i*1.8-4,Math.sin(i*1.2)*.6,0,4,2+Math.sin(i)*1.4,2.8),shape:'sphere'})));
model('vela','Veleiro',[b(white,0,.32,0,1.9,.65,5.2),b(ink,0,.47,0,2,.21,5.3),c(white,0,3.55,0,.095,7,.095),
  {...b(red,0,3.74,1.14,2.08,5.67,.06,0,90),shape:'triangle'},{...b(white,0,3,-1.25,2.26,4.35,.06,0,90),shape:'triangle'}]);
model('hotel','Hotel Miramar',[b('#fff5ca',0,4,0,9,8,5),...row(4,i=>[b('#247c9c',0,1.4+i*2,0,9.08,.94,5.07),b(white,0,2+i*2,0,9.7,.2,5.74)]),...row(7,i=>b(white,i*1.4-4.2,4,0,.12,8,5.2)),b(red,0,8.22,0,9.6,.26,5.55)]);
model('seta','Setas de curva',[b(ink,0,1.5,0,5,1.7,.16),...row(4,i=>[-1,1].map(k=>b(yellow,i*1.1-1.65,1.5+k*.32,0,.29,.91,.2,0,0,k*45)))]);
model('balao','Balão festival',[{...b(red,0,5,0,6,6.5,6),shape:'sphere'},c(white,0,5,0,6.05,.99,6.05),c(yellow,0,2.2,0,2.2,.9,2.2),b(ink,0,.29,0,1.25,.67,1.2),...[-1,1].map(k=>b(ink,.55*k,1.25,0,.06,1.5,.06))]);

export function coastExample(id){
  const objects=[];
  function add(assetId,x,z,y=0,rotation=0,scale=1,extra={}){
    objects.push({id:id(),assetId,behavior:'decor',x,y,z,rotation,scale,...extra});
  }
  add('costa-mar',0,0,0,0,21,{scaleY:1});
  add('spawn',-44,10,0,0,.01,{behavior:'spawn'});
  for(const [i,car] of ['sol','onda','rubi','iris'].entries()){
    add('costa-'+car,[-45.9,-42,-48.2,-44][i],[10,6,5,15][i],.045,180,1,{
      name:['Sol GT','Onda','Rubi','Íris'][i],
      components:{vehicle:{maxSpeed:32,acceleration:14,steering:2.15,seatHeight:.33,driveMode:i?'cpu':'manual',trackWidth:15.1,botSpeed:[0,23,20,17][i]}}});
  }
  const route=[...nodes.slice(1),nodes[0]];
  nodes.forEach(({x,z},i)=>{
    add('costa-via-'+i,x,z);
    const finish=i===nodes.length-1;
    add('empty',route[i].x,route[i].z,0,0,1,{name:'Setor '+(i+1),components:{raceGate:{order:i+1,finish,laps:2,radius:7,vehicleOnly:true,countdown:3}}});
    const s=road.line[i*12].s;
    if([5,10,16].includes(i))add('costa-festival',x,z,0,road.sample(s).yaw*180/Math.PI);
    const water=road.sample(s,14);
    add('costa-espuma',water.x,water.z,0,water.yaw*180/Math.PI,1.2);
    for(const k of [-1,1]){
      const p=road.sample(s,k*10);
      add('porto-palma',p.x,p.z,0,i*17,1.25+i%4*.17);
      if(i%3===0)add('costa-ilha',p.x,p.z,-.8,i*12,.62,{scaleY:.25});
    }
    if([2,3,7,8,9,13,14,15,17].includes(i)){
      const p=road.sample(s,8.1);
      add('costa-seta',p.x,p.z,0,p.yaw*180/Math.PI-90);
    }
  });
  add('costa-meta',-45,0);
  for(const [x,z,a] of [[-64,25,90],[-65,8,90],[-65,-11,90],[-63,-29,90],[0,-68,0],[17,-66,0],[36,-66,0],[62,21,-55],[42,41,-80]]){
    add('costa-hotel',x,z,0,a,1.56,{scaleY:1.5+Math.abs(z%4)*.36});
    add('costa-ilha',x,z,-1,a,2.6,{scaleY:.3});
  }
  for(const [x,z,r,h] of [[-12,0,4.1,1.4],[-12,-20,3,2],[29,-20,2,2.4],[0,26,2,1],[-38,-69,2.9,1.45],[71,-37,2.6,2.2],[-66,64,4,4],[53,67,5,2]]){
    add('costa-ilha',x,z,-1,0,r,{scaleY:h});
    add('porto-farol',x,z,h*4.5-1,0,1.3);
  }
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    add('costa-nuvem',Math.sin(t)*77,Math.cos(t)*77,17+i%4*4,i*19,2.6);
  }
  for(const [x,z] of [[-30,20],[39,20],[35,29],[61,-6],[4,-23],[10,72],[-23,-32]])add('costa-vela',x,z,0,x*3,1.35);
  for(const [x,z,h] of [[-32,-37,11],[49,-15,20],[-12,54,14]])add('costa-balao',x,z,h,0,1.6);
  return {title:'Costa Veloz · Grande Prêmio',category:'corrida',objects,objectives:[],
    playerSettings:{weapon:null,health:100,camera:'third'},hud:{health:false,inventory:false,collectibles:false,points:false},
    lighting:{sky:'#89daf9',sunColor:'#fff1ce',sun:2.55,ambient:1.82,shadows:true,fog:true,visibility:146},
    sceneRules:[{event:'start',interval:1,chance:100,actions:[{action:'showMessage',text:'COSTA VELOZ   •   E para pilotar   /   K para largar   /   A/D para virar • Espaço para frear'}]}]};
}
