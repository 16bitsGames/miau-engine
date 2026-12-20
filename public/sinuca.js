import {rack,pockets} from './pool-physics.js';
export const palette=['#fffaf0','#ffc021','#2458e5','#ed323a','#7539ad','#ff7514','#058560','#962743','#11121a'];
export const tint=n=>palette[n>8?n-8:n];
export function poolExample(id){
  const objects=[];
  function piece(name,x,y,z,w,h,d,color,shape='cube',channel){
    objects.push({id:id(),assetId:'primitive-'+shape,name,x,y,z,scale:w,scaleY:h,scaleZ:d,
      color,rotation:0,behavior:'solid',...(channel?{activation:{channel,startsDisabled:false}}:{})});
  }
  piece('Veludo • Bola 8',0,-1,0,22,1,44,'#087661','cube','pool-eight');
  piece('Caixa de nogueira',0,-2,0,25,1,47,'#442233');
  const gold='#f4b95d';
  for(const side of [-1,1]){
    for(const [y,w,h,color] of [[-1,1.45,1.38,'#642f24'],[.38,1.45,.06,gold],[.44,1.31,.15,'#482336']]){
      piece('Longarina',side*11.83,y,0,w,h,44,color);
      piece('Cabeceira',0,y,side*22.83,22,h,w,color);
    }
    for(const z of [-11,11])piece('Borracha lateral',side*11.23,0,z,.46,.64,19.9,'#085548');
    piece('Borracha de fundo',0,0,side*22.23,19.9,.64,.46,'#085548');
    for(let i=-3;i<=3;i++)if(i)piece('Diamante',side*11.85,.59,i*5.5,.18,.035,.33,gold,'cylinder');
    for(let i=-1;i<=1;i++)piece('Diamante',i*5.5,.59,side*22.85,.33,.035,.18,gold,'cylinder');
  }
  pockets.forEach(([x,z],i)=>{
    piece('Aro '+(i+1),x,0,z,2.32,.08,2.32,gold,'cylinder');
    piece('Caçapa '+(i+1),x,.08,z,2.1,.02,2.1,'#090814','cylinder');
  });
  for(const b of rack())piece(b.n?'Bola '+b.n:'Branca',b.x,0,b.z,1,1,1,tint(b.n),'sphere','pool-ball-'+b.n);
  objects.push({id:id(),assetId:'spawn',behavior:'spawn',x:0,y:0,z:13,scale:.02,rotation:0});
  return {category:'simulacao',title:'Clube Aurora · Bola 8',objects,objectives:[],playerSettings:{camera:'third',health:100,weapon:null},
    hud:{health:false,inventory:false,points:false,collectibles:false},
    lighting:{sky:'#151128',sunColor:'#ffe6c6',sun:1.9,ambient:1.85,shadows:true,fog:true,visibility:95}};
}
