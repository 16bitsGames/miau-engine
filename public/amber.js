// Integer cells, with y measured from the bottom face. Shared by solo play and rooms.
export const names=['Ar','Relva','Basalto','Cedro','Folhas','Areia','Âmbar','Tábuas','Lanterna','Farol'];
export const colors=['','#79bc55','#707995','#995132','#23886b','#ffda8c','#ff942c','#da9150','#75ffed','#fff1ae'];
export const key=(x,y,z)=>(y*64+z+32)*64+x+32;
export const decode=k=>[k%64-32,Math.floor(k/4096),Math.floor(k/64)%64-32];
export const inside=(x,y,z)=>Math.abs(x)<=24&&Math.abs(z)<=24&&y>=0&&y<28;
export const isAmber=objects=>objects.some(o=>o.assetId==='primitive-cube'&&o.activation?.channel==='amber-isles');
export function amberExample(id){
  return {title:'Ilhas de Âmbar',category:'aventura',objects:[
    {id:id(),assetId:'primitive-cube',name:'Arquipélago • mundo em blocos',x:0,y:0,z:0,scale:1,rotation:0,color:'#ffa22b',behavior:'solid',activation:{channel:'amber-isles',startsDisabled:false}},
    {id:id(),assetId:'spawn',behavior:'spawn',x:0,y:6,z:8,scale:.05,rotation:0}],
    playerSettings:{camera:'first',speed:4.5,jumpHeight:1.45,health:100,weapon:null},
    hud:{health:false,inventory:false,points:false,collectibles:false},
    lighting:{sky:'#8adaff',sunColor:'#fff0cb',sun:2,ambient:1.9,shadows:false,fog:true,visibility:48}};
}
export function noise(x,z){
  const n=Math.sin(x*17.33+z*77.67)*37458.24;
  return n-Math.floor(n);
}
function terrain(){
  const cells=new Map(),trees=[];
  for(let x=-24;x<=24;x++)for(let z=-24;z<=24;z++){
    const hill=(a,b,h)=>h-Math.hypot(x-a,z-b)*.69;
    const ground=Math.max(hill(0,6,7),hill(-12,-8,12),hill(10,-12,13),hill(16,10,9),hill(-16,16,8));
    const h=Math.abs(x)<5&&z>=2&&z<=11?6:Math.max(2,Math.floor(ground+.65*Math.sin(z)+.5*Math.cos(x)));
    for(let y=0;y<h;y++){
      if(y>1&&y<h-2&&Math.sin(x*.53)+Math.cos(z*.57)+Math.sin(y)>2)continue;
      const ore=y>0&&noise(x+y*71,z)<.055;
      cells.set(key(x,y,z),y===0?2:y===h-1?(h<=4?5:h>10?2:1):ore?6:2);
    }
    if(h>=5&&h<=10&&Math.abs(x)>3&&Math.abs(x)<22&&Math.abs(z)<22&&noise(x,z)>.931)trees.push([x,h,z]);
  }
  for(const [x,y,z] of [...trees,[-3,6,4],[4,6,2]]){
    for(let i=0;i<4;i++)cells.set(key(x,y+i,z),3);
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(let h=3;h<=5;h++){
      const k=key(x+i,y+h,z+j);
      if(i*i+j*j<= (h===5?1:5)&&!cells.has(k))cells.set(k,4);
    }
  }
  for(const [x,z] of [[0,4],[-2,2],[3,6]])cells.set(key(x,5,z),6);
  return cells;
}
export function trace(cells,origin,dir){
  const pos=origin.map((v,i)=>Math.floor(v+(i===1?0:.5)));
  const delta=dir.map(v=>v?Math.abs(1/v):Infinity);
  const next=dir.map((v,i)=>v?(pos[i]+(v>0?1:0)-(i===1?0:.5)-origin[i])/v:Infinity);
  let prev;
  while(true){
    const k=key(...pos);
    if(inside(...pos)&&cells.has(k))return {hit:k,prev};
    prev=inside(...pos)?k:undefined;
    const d=Math.min(...next);
    if(d>12)return;
    const axis=next.indexOf(d);
    pos[axis]+=Math.sign(dir[axis]);next[axis]+=delta[axis];
  }
}
export class Islands {
  cells=terrain();
  placementError(k,players){
    if(k===undefined)return 'Afaste-se da superfície ou mire dentro da ilha';
    if(this.cells.has(k))return 'Já existe um bloco aqui';
    const [x,y,z]=decode(k);
    if(x===0&&z===8&&y>=6&&y<=7)return 'Área de nascimento protegida';
    if(players.some(([a,b,c])=>Math.abs(a-x)<.77&&Math.abs(c-z)<.77&&b+.61>y&&b-.61<y+1))
      return 'Há um jogador aqui • Afaste-se ou mire mais longe';
    return '';
  }
  changes=new Map();
  revision=0;
  latest=null;
  apply(action,position,players,half=.615){
    const {operation,item,dir,target}=action;
    if(!Number.isInteger(item)||item<1||item>9)return false;
    if(!position||!Array.isArray(dir)||dir.length!==3||!dir.every(Number.isFinite)||Math.abs(Math.hypot(...dir)-1)>.001)return false;
    const [px,py,pz]=position;
    const ray=trace(this.cells,[px,py+half*.73,pz],dir);
    if(!ray||ray.hit!==target)return false;
    const mine=operation==='mine',k=mine?target:ray.prev;
    if(k===undefined)return false;
    const [,y]=decode(k);
    if(mine){
      if(!y)return false;
      this.cells.delete(k);
    }else{
      if(operation!=='place'||this.placementError(k,players))return false;
      this.cells.set(k,item);
    }
    this.latest=[k,mine?0:item];
    this.changes.set(...this.latest);
    this.revision++;
    return true;
  }
  snapshot(peer){
    if(peer.amberRevision===this.revision)return;
    const full=peer.amberRevision!==this.revision-1;
    peer.amberRevision=this.revision;
    return {revision:this.revision,full,changes:full?[...this.changes]:this.latest?[this.latest]:[]};
  }
}
