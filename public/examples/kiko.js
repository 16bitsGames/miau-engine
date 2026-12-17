import {vectorElement} from '../vector-graphics.js';
import {neutralVectorPose} from '../vector-animation.js';

const moons=[
  ['Bosque de Âmbar','#29174e','#fe686d','#ffce82','#af4264','#672657','#251539','#ff7880','#ffd77c'],
  ['Lago dos Espíritos','#141d50','#158aa2','#9affea','#24618a','#1b3d67','#101634','#47efe2','#a3ffda'],
  ['Cume das Orquídeas','#1e1146','#a34cbd','#ffadca','#663090','#402063','#180e33','#ff6cb7','#ffe186']
];
// Left edge, elevation in drawing coordinates and landing width.
const routes=[
  [[-50,355,232],[254,319,104],[446,364,124],[654,302,96],[830,336,210]],
  [[-50,355,211],[256,289,90],[471,238,79],[665,318,84],[854,248,180]],
  [[-50,355,204],[272,262,75],[480,324,94],[708,232,76],[897,302,163]]
];
export function kikoExample(id){
  const ids=moons.map(()=>id());
  function shrine(level){
    const [name,sky,dusk,sun,far,mid,ink,bloom,gold]=moons[level];
    const elements=[],drift=[],run=[];
    let seed=78+level,layer='world',parallax=1;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    function draw(type,name,x,y,w,h,fill,options={}){
      const item=vectorElement(id(),type,{name,layer,x,y,w,h,fill,strokeWidth:0,...(parallax?{parallax}:{}),...options});
      elements.push(item);
      return item;
    }
    const box=(...args)=>draw('rect',...args);
    const oval=(...args)=>draw('ellipse',...args);
    const grad=color=>({gradient:{direction:'vertical',color}});
    function poly(name,x,y,points,fill,opts){
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const a=Math.min(...xs),b=Math.min(...ys);
      return draw('path',name,x+a,y+b,Math.max(...xs)-a,Math.max(...ys)-b,fill,
        {closed:true,points:points.map(([u,v])=>[u-a,v-b]),...opts});
    }
    function sway(item,dx,dy,angle=0,walking=false){
      (walking?run:drift).push({part:item.id,keys:[0,1,0,-1,0].map((k,i)=>({
        ...neutralVectorPose,x:k*dx,y:k*dy,rz:k*angle,time:i*(walking?110:1050)
      }))});
    }
    box('Firmamento',-800,-180,1920,940,sky);
    box('Aurora',-800,180,1920,214,sky,grad(dusk));
    box('Horizonte',-800,394,1920,260,dusk,grad(sun));
    for(let i=0;i<35;i++){
      const x=random()*760-220,y=random()*140+104;
      if(i%6) oval('Estrela',x,y,1.3,1.3,sun,{alpha:.65});
      else poly('Estrela polar',x,y,[[0,-4],[1,-1],[4,0],[1,1],[0,4],[-1,1],[-4,0],[-1,-1]],'#fff6da');
    }
    const moonX=[249,85,223][level];
    for(const r of [109,85,69,58])oval('Halo lunar',moonX-r,227-r,r*2,r*2,sun,{alpha:.09});
    oval('Lua',moonX-51,176,102,102,'#fffee4',grad(sun));
    for(let i=0;i<12;i++) {
      const x=random()*620-160,y=205+random()*95;
      sway(oval('Névoa',x,y,45+random()*90,2+random()*4,sun,{alpha:.38}),7,0);
    }
    for(let i=0;i<5;i++){
      const x=moonX-65+i*14,y=211+Math.sin(i)*9;
      poly('Andorinha',x,y,[[0,0],[5,2],[10,-1],[5,4]],ink);
    }
    function hill(depth,y,color){
      parallax=depth;
      const points=Array.from({length:68},(_,i)=>[i*28,Math.sin(i*.95)*21+random()*29]);
      poly('Serra',-570,y,[...points,[1876,370],[0,370]],color,grad(dusk));
    }
    hill(.88,265,far);
    parallax=.74;
    function pagoda(x,y,s){
      box('Agulha',x-s,y-35*s,2*s,42*s,mid);
      for(let j=0;j<(level===2?2:4);j++){
        const w=(21+j*4)*s,t=y+j*19*s;
        box('Torre',x-w*.54,t,w*1.08,27*s,mid);
        for(let k=-1;k<=1;k++)box('Janela',x+k*7*s,t+5*s,2*s,6*s,sun);
        poly('Beiral',x,t,[[-w,-6*s],[-w*.7,-4*s],[0,-17*s],[w*.7,-4*s],[w,-6*s],[w*.76,0],[0,3*s],[-w*.76,0]],mid);
      }
    }
    for(const x of [-82,36,319,535])pagoda(x,224+random()*65,.66+random()*.7);
    hill(.6,305,mid);
    parallax=.42;
    for(let i=0;i<30;i++){
      const x=i*32-260,h=22+random()*78;
      poly('Cedro',x,382,[[0,0],[7,-h*.44],[2,-h*.39],[11,-h*.71],[7,-h*.68],[16,-h],[24,-h*.68],[20,-h*.71],[30,-h*.39],[24,-h*.44],[35,0]],mid);
    }
    parallax=0;
    box('Rio dos sonhos',-540,408,1920,470,mid,{...grad(ink),touchDamage:100,damageInterval:1});
    for(let i=0;i<22;i++)sway(oval('Ondulação',random()*1270-110,410+random()*74,14+random()*59,1.6,sun,{alpha:.36}),9,0);
    function tree(x,y,side){
      if(level===1){
        // Willow-like clusters of floating lanterns above the lake.
        for(let j=0;j<4;j++){
          const cx=x+side*(j*35-47),cy=y-92-Math.cos(j*1.5)*29;
          const radius=13+j*2;
          for(const offset of [-7,0,7]){
            const points=Array.from({length:15},(_,k)=>[k*3,Math.sin(k*.45)*3]);
            poly('Fio de luz',cx+offset,cy,points.map(([v,u])=>[u,v]),sun,{closed:false,strokeWidth:1,stroke:sun,alpha:.6});
          }
          oval('Halo de água',cx-radius-7,cy-radius-9,radius*2+14,radius*2+14,bloom,{alpha:.18});
          oval('Espírito do lago',cx-radius,cy-radius,radius*2,radius*1.32,sun,grad(far));
          for(const d of [-1,1])oval('Olho de luz',cx+4*d-1,cy-6,2,4,gold);
        }
        return;
      }
      if(level===2){
        for(let j=0;j<2;j++){
          const cx=x+side*(j*48-24);
          box('Bambu',cx,y-296,7,296,mid,grad(ink));
          for(let k=0;k<3;k++){
            const cy=y-58-k*69-j*4;
            box('Nó',cx-1,cy,9,3,far);
            for(const s of [-1,1])poly('Folhas',cx+4,cy,[[0,0],[s*12,-17],[s*26,-23],[s*12,-9]],k%2?mid:far);
          }
        }
        return;
      }
      const branch=[[-9,0],[2,-48],[-7,-82],[-46,-101],[-64,-124],[-42,-108],[-9,-98],[-22,-159],[-12,-147],[7,-98],[26,-113],[46,-142],[39,-117],[89,-132],[54,-112],[12,-86],[18,-44],[8,0]];
      poly('Cerejeira',x,y,branch.map(([u,v])=>[u*side,v]),ink);
      for(const [u,v,r] of [[-47,-121,37],[-10,-149,43],[31,-132,36],[75,-136,31],[-24,-112,21]]){
        const cx=x+u*side;
        oval('Copa',cx-r,y+v-r*.59,r*2,r*1.18,bloom,grad(far));
        for(let j=0;j<3;j++)oval('Florada',cx-r+random()*r*1.55,y+v-r*.57,18,9,sun,{alpha:.5});
      }
      const lx=x+side*59;
      box('Fio',lx,y-119,1,43,ink);
      oval('Luz de seda',lx-13,y-91,26,28,gold,{alpha:.23});
      oval('Lanterna',lx-6,y-86,12,17,'#fff6c5',grad(bloom));
      box('Pingente',lx-1,y-69,2,9,gold);
    }
    const route=routes[level];
    tree(2,355,1);
    tree(route[2][0]+50,route[2][1],level===1?1:-1);
    tree(1040,route[4][1],-1);
    const rule=(event,actions,extra={})=>({event,chance:100,interval:1,actions,...extra});
    const sound=sound=>({action:'playSound',sound});
    const flames='chamas'+level;
    for(const [i,[x,y,w]] of route.entries()){
      poly('Basalto',x,y,[[0,0],[w,0],[w-6,24],[w*.82,46],[w*.71,98],[w*.56,83],[w*.41,127],[w*.3,69],[9,39]],ink,grad(mid));
      for(let j=0;j<6;j++){
        const a=j*w/6,b=w/6;
        poly('Cristal de rocha',x+a,y,[[0,0],[b,0],[b*.64,19+random()*43]],mid,{alpha:.52});
        oval('Musgo',x+a,y-4,b+3,10,bloom);
        box('Raiz',x+a+6,y+4,2,7+random()*21,bloom);
      }
      box('Piso',x,y,w,6,bloom,{collision:true});
      box('Luz na borda',x,y-1,w,2,sun);
      if(i===0)oval('Partida',90,y-3,18,3,gold,{spawn:true});
      if(i>0&&i<4){
        const channel='fogo'+i,cx=x+w/2;
        const opts={channel};
        oval('Aura',cx-21,y-51,42,42,gold,{alpha:.2,channel});
        sway(poly('Chama '+i,cx,y-30,[[0,-19],[4,-5],[8,-8],[10,2],[6,10],[-3,12],[-10,5],[-9,-4],[-6,0]],gold,{...grad(bloom),channel}),0,4);
        sway(oval('Faísca',cx-4,y-34,8,12,'#fffde3',opts),0,4);
        box('Recolher chama',cx-16,y-56,32,56,gold,{alpha:0,channel,eventRules:[rule('enter',[
          {action:'addVariable',name:flames,value:1},sound('pickup'),{action:'disable',channel,execution:'all'}
        ])]});
      }
    }
    const gx=route[4][0]+71,gy=route[4][1];
    oval('Passagem',gx-31,gy-87,62,87,gold,{alpha:.48,...grad(sky)});
    for(const sign of [-1,1]){
      const x=gx+sign*36;
      box('Pilar',x-5,gy-97,10,97,'#e34147',grad(ink));
      box('Base',x-7,gy-19,14,19,ink);
      box('Aliança',x-7,gy-20,14,3,gold);
    }
    box('Travessa',gx-51,gy-81,102,5,bloom);
    poly('Portal da lua',gx,gy-92,[[-64,-17],[-45,-11],[45,-11],[64,-17],[56,-4],[0,0],[-56,-4]],ink);
    box('Selo',gx-8,gy-97,16,22,gold);
    box('Símbolo',gx-5,gy-95,10,18,ink);
    draw('text','Entrar',gx-6,gy-54,20,26,'#fff6d8',{text:'E',fontSize:19});
    const next=ids[level+1];
    box('Atravessar',gx-27,gy-72,54,72,ink,{alpha:0,eventRules:[
      rule('interact',[{action:'showMessage',text:'Reúna as três chamas para abrir o portal.'}],{variableCondition:{name:flames,comparison:'lte',value:2}}),
      rule('interact',[sound('chime'),...(next?[{action:'changeScene',scene:next,keepHealth:false,keepInventory:false,keepScore:false}]:
        [{action:'showMessage',text:'As três luas voltaram a brilhar. Kiko encontrou o caminho de casa!'},{action:'completeMission'}])],{variableCondition:{name:flames,comparison:'eq',value:3}})
    ]});
    for(let i=0;i<23;i++)sway(oval('Pétala',random()*1100,170+random()*210,4,2,sun),10+random()*17,random()*20,69);
    layer='avatar';
    const white='#fff5db',red='#fc582b';
    const fox=(name,points,color,extra)=>poly(name,480,270,points,color,extra);
    sway(fox('Cauda',[[-6,7],[-19,10],[-32,5],[-39,-9],[-24,-5],[-10,0]],red,{pivotX:32,pivotY:14}),0,0,15,true);
    sway(fox('Ponta',[[-39,-9],[-24,-5],[-29,-1],[-26,5],[-33,5]],white,{pivotX:32,pivotY:14}),0,0,15,true);
    for(const d of [-1,1])sway(oval('Pata',475+d*6,280,9,11,ink),d*6,0,d*23,true);
    oval('Peito',467,265,26,21,red);
    oval('Coleira',467,263,29,9,'#26dccc');
    fox('Orelhas',[[-15,-9],[-16,-27],[-4,-20],[7,-20],[16,-28],[16,-9],[20,-6],[8,0],[-9,0],[-20,-6]],'#ff8837',grad(red));
    fox('Máscara',[[-18,-8],[-7,-10],[2,-6],[12,-10],[20,-7],[8,-1],[-8,-1]],white);
    for(const x of [477,490])oval('Olho',x,256,3.5,6,ink);
    oval('Focinho',485,263,4,3,ink);
    layer='hud';
    box('Placa',18,17,244,54,ink,{alpha:.87});
    box('Filete',18,17,3,54,gold);
    draw('text','Santuário',31,22,216,21,white,{text:'0'+(level+1)+'   '+name,fontSize:16});
    draw('text','Progresso',31,45,215,20,gold,{text:'CHAMAS   {{var:'+flames+'}} / 3     ·     E   PORTAL',fontSize:12});
    draw('text','Controles',26,500,360,22,'#fff5db',{anchor:'bottom-left',fontSize:14,text:'A / D   Mover      Espaço × 2   Salto duplo'});
    return {objects:[],objectives:[{id:id(),title:'Reúna três chamas e use E no portal.'}],
      playerSettings:{weapon:null,health:100,camera:'platform',speed:5.6,jumpHeight:2.55,jumpDuration:.93,maxJumps:2},
      hud:{objectives:false,health:false,collectibles:false,inventory:false,points:false},
      vector:{mode:'2d',elements,animations:[
        {id:id(),name:'Vento',autoplay:true,layer:'world',loop:true,duration:4200,tracks:drift},
        {id:id(),name:'Corrida',trigger:'walking',layer:'avatar',loop:true,duration:440,tracks:run}
      ]}};
  }
  return {title:'Kiko e as Três Luas',firstSceneName:moons[0][0],...shrine(0),
    scenes:[1,2].map(i=>({id:ids[i],name:moons[i][0],...shrine(i)}))};
}
