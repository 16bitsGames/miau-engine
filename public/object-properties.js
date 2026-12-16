import {defaultParticles} from './particles.js';
import {defaultPointLight,lightFields,lightTypes} from './light-settings.js';
import {maxPathPoints} from './motion-path.js';
import {maxSeats} from './seats.js';

const number = (label,min,max,value=0,integer=false)=>({label,type:'number',min,max,value,integer});
const integer = (label,min,max,value)=>number(label,min,max,value,true);
const toggle = (label,value=false)=>({label,type:'boolean',value});
const text = (label,max,value='')=>({label,type:'text',max,value});
const color = (label,value='#ffffff')=>({label,type:'color',value});
const choice = (label,options,value=Object.keys(options)[0])=>({label,options,value});
const fields = new Map();
function add(group,prefix,entries,vector=false) {
  for (const [key,field] of Object.entries(entries)) {
    const path = prefix ? [...prefix.split('.'),key] : [key];
    fields.set((vector ? '2d.' : '')+path.join('.'),{...field,path,group,vector});
  }
}
add('Objeto','',{
  name:text('Nome',60,'Objeto'),color:color('Cor'),enabled:toggle('Habilitado',true),
  behavior:choice('Comportamento',{solid:'Sólido',decor:'Decoração',hazard:'Perigo',collect:'Colecionável',goal:'Objetivo final',spawn:'Ponto inicial'}),
  x:number('X',-80,80),y:number('Altura',-8,40),z:number('Z',-80,80),
  rotationX:number('Giro X',-360,360),rotation:number('Giro Y',-360,360),rotationZ:number('Giro Z',-360,360),
  scale:number('Escala X',0,Infinity,1),scaleY:number('Escala Y',0,Infinity,1),scaleZ:number('Escala Z',0,Infinity,1)
});
add('Ativação','activation',{channel:text('Canal',40,'principal'),startsDisabled:toggle('Desativado')});
add('Gatilho','encounter',{
  channel:text('Canal',40,'principal'),chance:number('Chance (%)',0,100,100),interval:number('Intervalo (s)',.01,180,1),
  action:choice('Ação',{chase:'Perseguir',enable:'Habilitar',disable:'Desativar'}),
  event:choice('Disparar',{enter:'Ao entrar',exit:'Ao sair',while:'Enquanto estiver na zona'}),
  execution:choice('Alvos',{one:'Sortear um',all:'Executar todos'}),duration:number('Duração',2,120,12),
  speed:number('Velocidade',1,10,4.3),stopDistance:number('Distância de parada',0,10,0),distance:number('Distância',2,20,4)
});
add('Perseguição','components.pursue',{speed:number('Velocidade',1,10,4.3)});
add('Visão','components.pursue.vision',{range:number('Alcance',2,20,10),angle:number('Campo de visão',20,360,110)});
add('Vida','components.health',{health:integer('Vida máxima',1,10000,100),multiplier:number('Multiplicador de dano',.01,100,1),showBar:toggle('Mostrar barra de vida',false),hide:toggle('Sumir ao chegar a zero',true)});
add('Dano por arma','components.health.damage',{
  pistol:integer('Pistola',0,10000,24),machine:integer('Metralhadora',0,10000,9),
  shotgun:integer('Espingarda',0,10000,42),bazooka:integer('Bazuca',0,10000,95)
});
add('Câmera','components.camera',{
  fov:number('Campo de visão (°)',10,120,48),color:color('Cor','#000000'),alpha:number('Alpha (0–1)',0,1),
  startsOff:toggle('Começar desligada')
});
for(const vector of [false,true])for(const slot of ['tween','tween2']){
  const prefix=(vector?'':'components.')+slot;
  add(slot==='tween'?'Tween 1':'Tween 2',prefix,{
    type:choice('Tipo',{position:'Posição',rotation:'Rotação',scale:'Escala',fade:'Fade'}),
    duration:number('Duração (s)',0,Infinity,1),delay:number('Atraso (s)',0,Infinity),
    autoPlay:toggle('Executar ao iniciar'),alpha:number('Alpha (0–1)',0,1),color:color('Cor'),
    x:number('X',-Infinity,Infinity),y:number('Y',-Infinity,Infinity),z:number('Z',-Infinity,Infinity)
  },vector);
}
add('Luz','components.light',{
  type:choice('Tipo',lightTypes),startsOff:toggle('Luz desligada'),
  ...Object.fromEntries(Object.entries(lightFields).map(([key,field])=>[key,key==='color'
    ? color(field.label,field.value) : number(field.label,field.min,field.max,field.value)]))
});
add('Partículas','components.particles',{
  color:color('Cor'),rate:integer('Taxa',1,400,20),lifetime:number('Duração',.1,6,1),size:number('Tamanho',.05,2,.2),
  speed:number('Velocidade',-8,8,1),spread:number('Dispersão',0,8,1),gravity:number('Gravidade',-12,12),
  offset:number('Altura',-8,12),startsOff:toggle('Partículas desligadas')
});
add('Veículo','components.vehicle',{
  maxSpeed:number('Velocidade máxima',3,35,12),acceleration:number('Aceleração',1,30,8),
  steering:number('Direção',.5,4,2),seatHeight:number('Altura do banco',.3,8,1)
});
add('Percurso','components.path',{
  speed:number('Velocidade',.2,20,2),repeat:choice('Repetição',{once:'Só uma vez',loop:'Em circuito',pingpong:'Ida e volta'}),
  startPause:number('Pausa inicial',0,60)
});
for (let index=0;index<maxPathPoints;index++){
  add('Ponto '+(index+2)+' do percurso','components.path.points.'+index,{
    x:number('X',-80,80),y:number('Y',-40,40),z:number('Z',-80,80),pause:number('Pausa',0,60)
  });
}
for (let index=0;index<maxSeats;index++){
  add('Assento '+(index+1),'components.seats.'+index,{
    role:choice('Função',{driver:'Motorista',passenger:'Passageiro'},'passenger'),
    x:number('X',-8,8),y:number('Y',.3,8,1),z:number('Z',-8,8)
  });
}
add('Água','components.water',{
  depth:number('Profundidade',.5,12,2),speed:number('Velocidade de nado',1,10,3),
  direction:number('Direção da correnteza',-360,360),strength:number('Força da correnteza',0,10)
});
add('Corrida','components.raceGate',{
  order:integer('Ordem',1,30,1),finish:toggle('Linha de chegada'),laps:integer('Voltas',1,12,1),
  radius:number('Raio',.5,12,2),vehicleOnly:toggle('Exigir veículo'),countdown:integer('Contagem regressiva',1,15,3)
});
add('Inventário','components.inventoryPickup',{
  item:text('Item',40,'Chave'),amount:integer('Quantidade',1,999,1),onTouch:toggle('Coletar ao tocar',true),perPlayer:toggle('Coleta individual')
});
add('Dano ao tocar','components.damageOnTouch',{amount:integer('Dano',1,100,25),interval:number('Intervalo',.2,30,1)});
add('Cura ao tocar','components.healOnTouch',{amount:integer('Cura',1,100,25),consume:toggle('Sumir ao curar')});
add('Desenho 2D','',{
  name:text('Nome',60,'Desenho'),enabled:toggle('Habilitado',true),text:text('Texto',160),fontSize:number('Tamanho do texto',8,100,24),
  x:number('X',-4096,4096),y:number('Y',-4096,4096),w:number('Largura',1,1920,120),h:number('Altura',1,1080,40),
  pivotX:number('Pivô X',-4096,4096),pivotY:number('Pivô Y',-4096,4096),
  alpha:number('Alpha (0–1)',0,1,1),
  anchor:choice('Âncora',{'top-left':'Superior esquerdo','top-right':'Superior direito','bottom-left':'Inferior esquerdo','bottom-right':'Inferior direito',center:'Centro'}),
  fill:color('Preenchimento'),stroke:color('Contorno'),strokeWidth:number('Espessura do contorno',0,32,2),
  closed:toggle('Fechar caminho'),collision:toggle('Colisão sólida'),spawn:toggle('Ponto inicial'),
  touchDamage:integer('Dano ao tocar',0,1000,0),damageInterval:number('Intervalo do dano',.2,30,1),
  receivesDamage:toggle('Recebe dano'),damageMultiplier:number('Multiplicador de dano',.01,100,1),
  maxHealth:integer('Vida máxima',1,10000,100),channel:text('Canal',40),startsDisabled:toggle('Desativado')
},true);

const optionalComponents = {
  health:{health:100,hide:true,multiplier:1,damage:{}},light:defaultPointLight,particles:defaultParticles,pursue:{},
  water:{depth:2,speed:3,direction:0,strength:0},checkpoint:{},
  damageOnTouch:{amount:25,interval:1},healOnTouch:{amount:25,consume:true},
  inventoryPickup:{item:'Chave',amount:1,onTouch:true}
};
for (const [component,label] of Object.entries({
  health:'Recebe dano',light:'Luz local',particles:'Partículas',pursue:'Perseguir jogador',water:'Água',checkpoint:'Checkpoint',damageOnTouch:'Causa dano ao tocar',
  healOnTouch:'Cura ao tocar',inventoryPickup:'Coleta no inventário'
})) fields.set('component.'+component,{...toggle(label),group:'Componentes',component,path:[],vector:false});

export function objectProperty(key){ return fields.get(key); }

export function validPropertyValue(field,value) {
  if (!field) return false;
  if (field.options) return typeof value==='string' && Object.hasOwn(field.options,value);
  if (field.type==='boolean') return typeof value==='boolean';
  if (field.type==='color') return typeof value==='string' && /^#[a-f0-9]{6}$/i.test(value);
  if (field.type==='text') return typeof value==='string' && value.length<=field.max && (field.value==='' || Boolean(value.trim()));
  return typeof value==='number' && Number.isFinite(value) && value>=field.min && value<=field.max && (!field.integer || Number.isInteger(value));
}
function propertyParent(object,field) {
  return field.path.slice(0,-1).reduce((parent,key)=>parent?.[key],object);
}
export function availableObjectProperties(object,vector=false) {
  return [...fields].filter(([key,field])=>field.vector===vector && propertyParent(object,field) &&
    (!field.component || !['trigger','monster-spawn'].includes(object.behavior)) &&
    (key!=='behavior' || !['door','trigger','monster-spawn'].includes(object.behavior)) &&
    (key!=='color' || !['trigger','monster-spawn'].includes(object.behavior)) &&
    (!vector || !['2d.text','2d.fontSize'].includes(key) || ['text','button'].includes(object.type)) &&
    (!vector || object.layer==='world' || !['2d.collision','2d.spawn','2d.touchDamage','2d.damageInterval','2d.receivesDamage','2d.damageMultiplier','2d.maxHealth','2d.channel','2d.startsDisabled'].includes(key)) &&
    (key!=='2d.anchor'||object.layer==='hud') &&
    (key!=='2d.closed' || object.type==='path') &&
    (!vector || key!=='2d.collision' || ['path','ellipse','rect'].includes(object.type)));
}
export function currentPropertyValue(object,field) {
  return field.component ? Boolean(object.components?.[field.component]) : propertyParent(object,field)?.[field.path.at(-1)] ?? field.value;
}
export function readableProperty(field){
  return field?.type==='number'||field?.type==='boolean';
}
export function propertyNumber(object,disabled,{property},vector){
  const field=objectProperty(property);
  if(!object||!readableProperty(field)||field.vector!==vector||!propertyParent(object,field))return;
  const value=property==='enabled'||property==='2d.enabled'?!disabled.has(object.id):currentPropertyValue(object,field);
  return Number.isFinite(Number(value))?Number(value):undefined;
}
export function readPropertyVariable(object,disabled,variables,action,vector){
  const value=propertyNumber(object,disabled,action,vector);
  if(value===undefined)return false;
  if(action.name)variables.set(action.name,Math.max(-1000000,Math.min(1000000,value)));
  return true;
}
export function applyObjectProperty(object,key,value,vector=false) {
  const field = objectProperty(key);
  if (!field || field.vector!==vector || !validPropertyValue(field,value) || !propertyParent(object,field)) return false;
  if (vector && ((key==='2d.closed' && object.type!=='path') ||
      (key==='2d.collision' && !['path','ellipse','rect'].includes(object.type)))) return false;
  if (field.component) {
    if (['trigger','monster-spawn'].includes(object.behavior)) return false;
    const components = {...object.components};
    if (value) components[field.component] ??= structuredClone(optionalComponents[field.component]);
    else delete components[field.component];
    object.components = components;
    return true;
  }
  if (key==='behavior' && ['door','trigger','monster-spawn'].includes(object.behavior)) return false;
  if (key.endsWith('.role') && value==='driver' && object.components.seats.some((seat,index)=>
    seat.role==='driver' && String(index)!==field.path[2])) return false;
  const set = (target,index)=>{
    const prop = field.path[index];
    if (index===field.path.length-1) target[prop]=value;
    else {
      const child=target[prop];
      target[prop]=Array.isArray(child) ? child.slice() : {...child};
      set(target[prop],index+1);
    }
  };
  set(object,0);
  return true;
}

export function propertyReference(){return [...fields];}
