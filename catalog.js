const part = (shape, color, x,y,z, w,h,d, rz=0) => ({shape,color,x,y,z,w,h,d,rx:0,ry:0,rz});
export const starter = [
 ['platform','Plataforma','solid',part('box','#5686ea',0,.25,0,3,.5,2)],
 ['utility-van','Van utilitária','solid',
   part('box','#2f8f86',0,.42,0,1.58,.42,2.45),
   part('box','#7ecdc2',0,.71,.83,1.5,.24,.68),
   part('box','#244e55',0,.62,-.44,1.4,.14,.85),
   part('box','#a5d5d1',0,.94,.51,1.42,.25,.045),
   ...[-.4,.4].flatMap(x=>[.38,-.46].flatMap(z=>[
     part('box','#31454d',x,.68,z,.49,.09,.34),
     part('box','#31454d',x,.84,z-.16,.49,.32,.075)
   ])),
   ...[-1,1].flatMap(side=>[
     part('box','#3a6971',side*.72,.84,-.15,.13,.23,1.28),
     part('box','#fff1b9',side*.52,.52,1.24,.26,.11,.05),
     ...[-.81,.81].map(z=>part('cylinder','#242b33',side*.78,.28,z,.54,.24,.54,90))
   ])],
 ['ferry-deck','Balsa de madeira','solid',
   part('box','#bd9160',0,-.04,0,3.6,.13,2.7),
   part('box','#553e2f',0,-.24,-.9,3.25,.32,.42),
   part('box','#553e2f',0,-.24,.9,3.25,.32,.42),
   ...Array.from({length:7},(_,i)=>part('box',i%2?'#c89a6b':'#ac794c',0,.012,(i-3)*.38,3.58,.026,.36))],
 ['water-surface','Superfície de água','decor',part('box','#2497c2',0,-.27,0,4,.04,8)],
 ['crate','Caixote','solid',part('box','#bc8252',0,.65,0,1.3,1.3,1.3)],
 ['tree','Pinheiro','solid',part('cylinder','#9b6641',0,.6,0,.4,1.2,.4),part('cone','#39ae78',0,1.8,0,1.6,2,1.6),part('cone','#54ca88',0,2.65,0,1.15,1.55,1.15)],
 ['lava','Lava','hazard',part('box','#fc6650',0,.12,0,3,.24,2)],
 ['gem','Cristal','collect',part('gem','#ffd666',0,.62,0,.65,1.2,.65)],
 ['finish','Bandeira','goal',part('cylinder','#dadef2',0,1.1,0,.13,2.2,.13),part('box','#c78bff',.42,1.8,0,.8,.55,.1)],
 ['spawn','Ponto inicial','spawn',part('cylinder','#52ddb8',0,.07,0,1.5,.14,1.5)]
].map(([id,name,behavior,...parts])=>({id,name,behavior,parts,source:'base'}));
starter.push(...[
  ['cube','Cubo','box',1,1,1],
  ['sphere','Esfera','sphere',1,1,1],
  ['cylinder','Cilindro','cylinder',1,1,1],
  ['triangle','Triângulo','triangle',1,1,.35],
  ['rectangle','Retângulo','box',2,1,1],
  ['quad','Quad','box',1,.05,1]
].map(([id,name,shape,w,h,d])=>({
  id:'primitive-'+id,name,source:'base',behavior:'solid',category:'primitives',
  parts:[part(shape,'#8cb6f0',0,h/2,0,w,h,d)]
})));
starter.push({id:'empty',name:'Vazio',source:'base',behavior:'decor',prefab:'empty',
  parts:[part('gem','#a5e9ff',0,.18,0,.36,.36,.36)]});
starter.push({id:'lamp',name:'Lâmpada',source:'base',behavior:'decor',prefab:'lamp',parts:[
  part('cylinder','#48495d',0,.07,0,.45,.14,.45),
  part('cylinder','#827784',0,.24,0,.24,.23,.24),
  part('sphere','#ffe6b0',0,.49,0,.4,.49,.4)
]});
const oak = '#ad7952';
const plaster = '#d2c2ab';
const trim = '#735747';
const housePieces = [
  ['house-floor-wood','Piso de madeira','solid',
    ...Array.from({length:8},(_,i)=>part('box',i%2?'#ad8058':'#bc8f64',-1.75+i*.5,-.05,0,.5,.12,4))],
  ['house-floor-stone','Piso de pedra','solid',part('box','#6e7b88',0,-.05,0,4,.12,4),
    ...[-1,1].flatMap(x=>[-1,1].map(z=>part('box','#99a2aa',x,-.009,z,1.95,.046,1.95)))],
  ['house-wall','Parede lisa','solid',
    part('box',plaster,0,1.5,0,4,3,.24),part('box',trim,0,.07,0,4,.14,.28)],
  ['house-frame','Parede com batente','solid',
    part('box',plaster,-1.45,1.5,0,1.1,3,.24),part('box',plaster,1.45,1.5,0,1.1,3,.24),
    part('box',plaster,0,2.65,0,1.8,.7,.24),
    part('box',trim,-.85,1.14,0,.10,2.28,.29),part('box',trim,.85,1.14,0,.10,2.28,.29),
    part('box',trim,0,2.245,0,1.6,.11,.29)],
  ['house-door','Porta de madeira','door',
    part('box',oak,0,1.06,0,1.48,2.08,.12),
    part('box','#8f613f',0,1.54,.067,1.17,.72,.025),
    part('box','#8f613f',0,.58,.067,1.17,.64,.025),
    part('sphere','#edcb75',.53,1.04,.105,.09,.09,.09),
    part('sphere','#edcb75',.53,1.04,-.105,.09,.09,.09)]
];
for (const [id,name,behavior,...parts] of housePieces) {
  starter.push({id,name,behavior,parts,source:'base',modular:true});
}
export const triggerDefaults = Object.freeze({
  channel:'principal',event:'enter',action:'enable',execution:'one',chance:65,interval:12
});
starter.push(
  {id:'trigger-zone',name:'Zona de gatilho',behavior:'trigger',source:'base',settings:triggerDefaults,
    parts:[part('box','#ab8bf7',0,1,0,4,2,4)]},
  {id:'scene-character',name:'Personagem de cena',behavior:'decor',source:'base',prefab:'character',color:'#8d79f1'},
  {id:'monster-spawn',name:'Aparição de monstro (legado)',behavior:'monster-spawn',source:'base',legacy:true,settings:{channel:'principal'},
    parts:[part('cylinder','#ff6b81',0,.09,0,1.1,.18,1.1),part('gem','#ff8796',0,.55,0,.42,.78,.42)]}
);
starter.push(
  {id:'quarantine-zombie',name:'Zumbi da quarentena',source:'base',behavior:'decor',prefab:'character',color:'#93ae63',
    appearance:{skin:'#99af67',hair:'none',shirt:'#634635',pants:'#27373b',shoes:'#252c2e'}},
  {id:'quarantine-road',name:'Avenida asfaltada',source:'base',behavior:'decor',parts:[
    part('box','#333845',0,.01,0,6,.035,12),
    ...[-4,0,4].map(z=>part('box','#d7a65b',0,.031,z,.11,.012,1.55)),
    ...[-1,1].flatMap(side=>[
      part('box','#879198',side*3.48,.055,0,.95,.11,12),
      part('box','#c6c2a0',side*2.83,.035,0,.055,.012,12)
    ])
  ]},
  {id:'quarantine-building',name:'Prédio de tijolos',source:'base',behavior:'solid',parts:[
    part('box','#625776',0,3,0,5.4,6,4.5),
    part('box','#34394e',0,6.05,0,5.65,.25,4.75),
    part('box','#3d4055',0,.87,2.28,1.15,1.7,.07),
    ...[1.8,3.35,4.9].flatMap(y=>[-1.67,0,1.67].map(x=>part('box','#8da9a6',x,y,2.27,.78,.72,.06))),
    ...[2.25,4.25].flatMap(y=>[-1,1].map(side=>part('box','#839697',side*2.72,y,0,.06,.65,1.75)))
  ]},
  {id:'quarantine-house',name:'Casa de alvenaria aberta',source:'base',behavior:'solid',collision:'parts',parts:[
    part('box','#777471',0,.027,0,4.3,.05,4.1),
    part('box','#857467',0,1.45,-2.02,4.25,2.8,.22),
    ...[-1,1].flatMap(side=>[
      part('box','#8a766c',side*2.08,1.45,0,.23,2.8,4.2),
      part('box','#8a766c',side*1.41,1.45,2.02,1.4,2.8,.22)
    ]),
    part('box','#ad826a',0,2.58,2.02,1.55,.5,.25),
    part('box','#535265',0,2.94,0,4.6,.24,4.5)
  ]},
  {id:'quarantine-streetlight',name:'Poste de rua',source:'base',behavior:'decor',parts:[
    part('cylinder','#424a57',0,1.6,0,.09,3.2,.09),
    part('box','#555c69',0,3.15,.33,.11,.1,.74),
    part('box','#ffe2a3',0,3.1,.68,.31,.13,.32)
  ]}
);

import {dawnKit} from './public/examples/dawn-kit.js';
import {portKit} from './public/examples/porto-kit.js';
import {coastKit} from './public/examples/costa.js';
starter.push(...dawnKit,...portKit,...coastKit);
