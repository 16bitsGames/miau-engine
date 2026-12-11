import {defaultPointLight,lightFields} from './light-settings.js';

export const accessoryShapes = Object.freeze({
  box:'Cubo',sphere:'Esfera',cylinder:'Cilindro',cone:'Cone',torus:'Anel',gem:'Cristal',capsule:'Cápsula'
});
export const accessoryMounts = Object.freeze({
  head:{name:'Cabeça',origin:[0,.66,0],paired:false},
  back:{name:'Costas',origin:[0,.09,-.18],paired:false},
  arms:{name:'Braços',origin:[0,-.17,0],paired:true},
  legs:{name:'Pernas',origin:[0,-.22,.08],paired:true}
});
export const accessoryPartLimit = 12;
export const accessorySides = ['both','left','right'];

export const accessoryEffectOptions={
  light:lightFields,
  particles:{
    color:{label:'Cor das partículas',value:'#75f5e3'},
    rate:{label:'Emissão por segundo',value:16,min:1,max:60,step:1},
    lifetime:{label:'Duração (s)',value:1.25,min:.1,max:4,step:.05},
    size:{label:'Tamanho',value:.13,min:.05,max:2,step:.01},
    speed:{label:'Velocidade vertical',value:.85,min:-8,max:8,step:.05},
    spread:{label:'Dispersão',value:.55,min:0,max:8,step:.05},
    gravity:{label:'Aceleração vertical',value:0,min:-12,max:12,step:.1}
  }
};

export function defaultAccessoryEffect(type){
  if(type==='light')return {...defaultPointLight};
  return Object.fromEntries(Object.entries(accessoryEffectOptions[type]).map(([key,field])=>[key,field.value]));
}

function normalizeAccessoryEffects(value,parts){
  if(!value || (!value.light && !value.particles))return undefined;
  const effects={position:[0,1,2].map(index=>{
    const coordinate=value.position?.[index];
    return Number.isFinite(coordinate) ? Math.max(-2,Math.min(2,coordinate)) : 0;
  })};
  for(const [type,fields] of Object.entries(accessoryEffectOptions)){
    const source=value[type];
    if(!source)continue;
    effects[type]=Object.fromEntries(Object.entries(fields).map(([key,{value:fallback,min,max,step}])=>{
      const entry=source[key];
      if(key==='color')return [key,typeof entry==='string' && /^#[a-f\d]{6}$/i.test(entry) ? entry : fallback];
      const bounded=Number.isFinite(entry) ? Math.max(min,Math.min(max,entry)) : fallback;
      return [key,step===1 ? Math.round(bounded) : bounded];
    }));
  }
  if(effects.light){
    effects.light.type=value.light.type==='spot' ? 'spot' : 'point';
    effects.light.startsOff=Boolean(value.light.startsOff);
    // Existing accessory lights were centered on the shared origin.
    if(!Number.isFinite(value.light.height))effects.light.height=0;
    if(Number.isInteger(value.lightPart) && value.lightPart>=0 && value.lightPart<parts)effects.lightPart=value.lightPart;
  }
  return effects;
}
export function accessoryLights(appearance){
  return Object.values(appearance?.customAccessories ?? {}).flatMap(accessory=>
    accessory.effects?.light ? [accessory.effects.light] : []);
}

export function normalizeAccessory(value) {
  if (!value || !Object.hasOwn(accessoryMounts,value.slot) || !accessorySides.includes(value.side) ||
      typeof value.name!=='string' || !value.name.trim() || !Array.isArray(value.parts)) return null;
  const parts = [];
  for (const part of value.parts.slice(0,accessoryPartLimit)) {
    if (!part || !Object.hasOwn(accessoryShapes,part.shape) || !/^#[a-f\d]{6}$/i.test(part.color)) continue;
    const fields = [['position',-2,2],['rotation',-360,360],['scale',.025,2]];
    if (!fields.every(([field])=>Array.isArray(part[field]) && part[field].length===3 && part[field].every(Number.isFinite))) continue;
    const next = {shape:part.shape,color:part.color};
    for (const [field,min,max] of fields) next[field] = part[field].map(n=>Math.max(min,Math.min(max,n)));
    parts.push(next);
  }
  const effects=normalizeAccessoryEffects(value.effects,parts.length);
  return {slot:value.slot,name:value.name.trim().slice(0,60),side:value.side,parts,...(effects ? {effects} : {})};
}

export function normalizeAccessories(value) {
  const result = {};
  for (const slot of Object.keys(accessoryMounts)) {
    const accessory = normalizeAccessory(value?.[slot]);
    if (accessory?.slot===slot && accessory.parts.length) result[slot] = accessory;
  }
  return result;
}

export function mountIndices(slot,side) {
  if (!accessoryMounts[slot].paired || side==='left') return [0];
  return side==='right' ? [1] : [0,1];
}
