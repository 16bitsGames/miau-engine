import {objectProperty} from './object-properties.js';
import {maxPathPoints} from './motion-path.js';

export const arithmetic={
  add:{label:'Somar',symbol:'+',initial:0,calculate:(a,b)=>a+b},
  subtract:{label:'Subtrair',symbol:'−',initial:0,calculate:(a,b)=>a-b},
  multiply:{label:'Multiplicar',symbol:'×',initial:1,calculate:(a,b)=>a*b},
  divide:{label:'Dividir',symbol:'÷',initial:1,calculate:(a,b)=>b===0?0:a/b}
};

export const logic={
  and:{label:'AND',keys:['a','b'],calculate:(a,b)=>a&&b},
  or:{label:'OR',keys:['a','b'],calculate:(a,b)=>a||b},
  not:{label:'NOT',keys:['a'],calculate:a=>!a}
};

export const comparisons={
  eq:{label:'Igual',symbol:'=',calculate:(a,b)=>a===b},
  ne:{label:'Diferente',symbol:'≠',calculate:(a,b)=>a!==b},
  gt:{label:'Maior',symbol:'>',calculate:(a,b)=>a>b},
  lt:{label:'Menor',symbol:'<',calculate:(a,b)=>a<b},
  gte:{label:'Maior ou igual',symbol:'≥',calculate:(a,b)=>a>=b},
  lte:{label:'Menor ou igual',symbol:'≤',calculate:(a,b)=>a<=b}
};

export function numberFields(rule){
  const fields=new Map(),g=rule.graph;
  if(!g)return fields;
  function add(key,label,value,min=-Infinity,max=Infinity,integer=false){
    fields.set(key,{key,label,value,min,max,integer});
  }
  if(Object.hasOwn(arithmetic,g.data)||Object.hasOwn(comparisons,g.data)){
    add('a','A',g.a??0);
    add('b','B',g.b??arithmetic[g.data]?.initial??0);
    return fields;
  }
  if(g.data==='random'){
    add('min','Mínimo',g.min??0);
    add('max','Máximo',g.max??1);
    return fields;
  }
  if(g.data)return fields;
  if(g.delay!==undefined)add('delay','Segundos',g.delay,0);
  if(g.test&&!g.inputs?.predicate)add('test','Valor',g.test.value,-1000000,1000000);
  add('startDelay','Atraso inicial (s)',rule.startDelay??0,0);
  add('chance','Chance (%)',rule.chance,0,100);
  if(['statusWhile','timer','while','near','walking','running','jumping'].includes(rule.event))add('interval','Intervalo (s)',rule.interval,.01,180);
  if(['near','seePlayer'].includes(rule.event))add('distance','Distância',rule.distance??(rule.event==='near'?1.4:10),rule.event==='near'?.3:2,20);
  if(rule.event==='seePlayer')add('visionAngle','Campo de visão',rule.visionAngle??110,20,360);
  if(rule.event==='pathArrival')add('pathPoint','Ponto do percurso',rule.pathPoint??1,1,maxPathPoints+1,true);
  add('maxHealth','Vida até (%)',rule.maxHealth??100,0,100,true);
  if(rule.itemCondition)add('item','Quantidade',rule.itemCondition.amount,1,999,true);
  if(rule.variableCondition)add('condition','Valor da condição',rule.variableCondition.value,-1000000,1000000);
  rule.actions.forEach((a,i)=>{
    const field=(key,label,...limits)=>add(i+'.'+key,label,a[key],...limits);
    if(a.action==='changeProperty'){
      const p=objectProperty(a.property);
      if(p?.type==='number')field('value',p.label,p.min,p.max,p.integer);
    }else if(['createVariable','setVariable','addVariable'].includes(a.action))field('value',a.action==='createVariable'?'Valor inicial':'Valor',-1000000,1000000);
    else if(a.action==='chainEvent')field('delay','Atraso (s)',0);
    else if(a.action==='teleportPlayer'){
      for(const axis of ['x','y','z'])field(axis,axis.toUpperCase(),axis==='y'?0:-80,axis==='y'?40:80);
    }else if(a.action==='punchPlayer'){
      field('amount','Dano',1,1000,true);field('range','Alcance',.1,10);
    }else if(a.action==='addScore')field('amount','Pontos',-1000000,1000000,true);
    else if(['healPlayer','damagePlayer','giveItem','removeItem'].includes(a.action))field('amount','Quantidade',1,['giveItem','removeItem'].includes(a.action)?999:100,true);
  });
  return fields;
}

export function setNumber(rule,key,value){
  const graph=rule.graph;
  if(['delay','min','max','a','b'].includes(key))return {...rule,graph:{...graph,[key]:value}};
  if(key==='test')return {...rule,graph:{...graph,test:{...graph.test,value}}};
  if(key==='condition')return {...rule,variableCondition:{...rule.variableCondition,value}};
  if(key==='item')return {...rule,itemCondition:{...rule.itemCondition,amount:value}};
  if(!key.includes('.'))return {...rule,[key]:value};
  const [index,prop]=key.split('.');
  return {...rule,actions:rule.actions.map((a,i)=>i===Number(index)?{...a,[prop]:value}:a)};
}

export function resolveNumbers(rule,effect,trigger=false){
  const inputs=rule.graph?.inputs;
  if(!inputs||!effect?.number)return rule;
  const fields=numberFields(rule),cache=new Map();
  for(const [key,id] of Object.entries(inputs)){
    const field=fields.get(key);
    if(!field||trigger!==['interval','maxHealth','distance','visionAngle','pathPoint'].includes(key))continue;
    const n=effect.number(id,cache);
    if(Number.isFinite(n))rule=setNumber(rule,key,Math.max(field.min,Math.min(field.max,field.integer?Math.round(n):n)));
  }
  return rule;
}

export function sampleNumber(byId,id,player,cache=new Map()){
  if(cache.has(id))return cache.get(id);
  const rule=byId.get(id)?.rule;
  const g=rule?.graph;
  const action=rule?.actions?.[0];
  if(g&&!g.data&&action?.action==='readProperty'){
    const value=player?.('property',action);
    cache.set(id,value);
    return value;
  }
  if(!g?.data||cache.size>=256)return;
  cache.set(id,undefined);
  let value;
  if(Object.hasOwn(logic,g.data)){
    const op=logic[g.data];
    const args=op.keys.map(key=>g.inputs?.[key]
      ?sampleNumber(byId,g.inputs[key],player,cache)
      :g['bool'+key.toUpperCase()]??false);
    if(args.every(v=>typeof v==='boolean'))value=op.calculate(...args);
  }else if(Object.hasOwn(arithmetic,g.data)||Object.hasOwn(comparisons,g.data)){
    const op=arithmetic[g.data]??comparisons[g.data];
    const a=sampleNumber(byId,g.inputs?.a,player,cache)??g.a??0;
    const b=sampleNumber(byId,g.inputs?.b,player,cache)??g.b??op.initial??0;
    const result=Number.isFinite(a)&&Number.isFinite(b)?op.calculate(a,b):undefined;
    value=typeof result==='boolean'||Number.isFinite(result)?result:0;
  }else if(g.data==='random'){
    const a=sampleNumber(byId,g.inputs?.min,player,cache)??g.min??0;
    const b=sampleNumber(byId,g.inputs?.max,player,cache)??g.max??1;
    const t=Math.random();
    value=a===b?a:Math.min(a,b)*(1-t)+Math.max(a,b)*t;
  }else if(g.data==='status')value=player?.('status',rule.statusWatch)===true;
  else if(g.data==='booleanVariable')value=player?.('booleanVariable',g.variable)===true;
  else if(g.data==='variable')value=player?.('variable',g.variable)??0;
  else value=player?.(g.data);
  cache.set(id,value);
  return value;
}
