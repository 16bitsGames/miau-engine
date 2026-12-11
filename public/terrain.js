export const terrainGrid = 33;
export const terrainSize = 64;
export const terrainHalf = terrainSize/2;
export const terrainCell = terrainSize/(terrainGrid-1);

export function terrainHeight(terrain,x,z) {
  if (!terrain || Math.abs(x)>=terrainHalf || Math.abs(z)>=terrainHalf) return 0;
  const u=(x+terrainHalf)/terrainCell, v=(z+terrainHalf)/terrainCell;
  const col=Math.floor(u), row=Math.floor(v);
  const i=row*terrainGrid+col, a=u-col, b=v-row;
  const h=terrain.heights;
  if (a+b<=1) return h[i]+a*(h[i+1]-h[i])+b*(h[i+terrainGrid]-h[i]);
  const corner=h[i+terrainGrid+1];
  return corner+(1-a)*(h[i+terrainGrid]-corner)+(1-b)*(h[i+1]-corner);
}

export function brushTerrain(heights,x,z,radius,strength,mode) {
  const before=heights.slice();
  let changed=false;
  for (let row=1;row<terrainGrid-1;row++) {
    for (let col=1;col<terrainGrid-1;col++) {
      const distance=Math.hypot(col*terrainCell-terrainHalf-x,row*terrainCell-terrainHalf-z);
      if(distance>=radius)continue;
      const i=row*terrainGrid+col;
      const weight=(1-distance/radius)**2;
      const average=(before[i-1]+before[i+1]+before[i-terrainGrid]+before[i+terrainGrid])/4;
      const value=mode==='smooth' ? before[i]+(average-before[i])*Math.min(1,strength*weight)
        : before[i]+(mode==='lower'?-1:1)*strength*weight;
      heights[i]=Math.round(Math.max(-8,Math.min(12,value))*1000)/1000;
      changed ||= heights[i]!==before[i];
    }
  }
  return changed;
}

export const terrainPaintGrid=65;
export const terrainPaintPalette=[
  {name:'Cor do terreno',color:null},
  {name:'Trilha',color:'#795735'},
  {name:'Areia',color:'#c8ab6a'},
  {name:'Rocha',color:'#727984'}
];
export const blankTerrainPaint=()=>Array(terrainPaintGrid**2).fill(0);

export function paintTerrain(materials,x,z,radius,material){
  const spacing=terrainSize/(terrainPaintGrid-1);
  const firstX=Math.max(0,Math.ceil((x-radius+terrainHalf)/spacing));
  const firstZ=Math.max(0,Math.ceil((z-radius+terrainHalf)/spacing));
  const lastX=Math.min(terrainPaintGrid-1,Math.floor((x+radius+terrainHalf)/spacing));
  const lastZ=Math.min(terrainPaintGrid-1,Math.floor((z+radius+terrainHalf)/spacing));
  let changed=false;
  for(let row=firstZ;row<=lastZ;row++){
    for(let col=firstX;col<=lastX;col++){
      const i=row*terrainPaintGrid+col;
      if(materials[i]===material || Math.hypot(col*spacing-terrainHalf-x,row*spacing-terrainHalf-z)>radius)continue;
      materials[i]=material;
      changed=true;
    }
  }
  return changed;
}
