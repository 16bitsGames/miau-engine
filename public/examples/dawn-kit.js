// Ordinary catalog models. Each part can be changed in the modeler.
const kit=[];
const part=(shape,color,x,y,z,w,h,d,rz=0,ry=0,rx=0)=>({shape,color,x,y,z,w,h,d,rx,ry,rz});
const box=(...args)=>part('box',...args),stone=(...args)=>part('gem',...args);
const cyl=(...args)=>part('cylinder',...args),cone=(...args)=>part('cone',...args);
const wood='#77403c',dark='#492d41',gold='#ffb542',cream='#ffe0a0',aqua='#43f5e4';
function model(id,name,parts,collision='none',animations=[]){
  kit.push({id:'dawn-'+id,name,parts,collision,source:'model',behavior:collision==='none'?'decor':'solid',animations});
}
const sides=[-1,1];
for(const [id,name,tile,edge] of [['rose','Pousada das rosas','#da4754','#822946'],['blue','Ateliê das marés','#238597','#18456b'],['honey','Padaria do mel','#ef8538','#b8453c']]){
  const parts=[
    box('#ffe3ab',0,1.52,0,4.5,3,3.45),box(wood,0,.21,0,4.7,.42,3.57),
    part('triangle','#ffcc87',0,3.91,0,4.5,1.88,3.46),
    box(wood,0,2.92,0,4.75,.19,3.68),box(dark,0,.98,1.76,1.19,2,.17),
    box('#ad5340',0,.93,1.875,.94,1.85,.12),box(gold,.29,.9,1.98,.12,.12,.1),
    box(wood,0,3.79,1.76,.16,1.72,.14),cyl(dark,0,3.66,1.9,.89,.16,.89,0,0,90),
    cyl('#ffdd57',0,3.66,2,.65,.12,.65,0,0,90),
    box(wood,0,3.66,2.07,.08,.68,.07),box(wood,0,3.66,2.07,.68,.08,.07),
    box(edge,0,4.98,0,.35,.28,4.45),box('#b55e51',1.53,4.13,-.66,.58,1.89,.67),
    box(cream,1.53,5.1,-.66,.79,.22,.89)
  ];
  for(const s of sides){
    parts.push(box(wood,s*2.17,1.61,1.7,.19,2.84,.23),
      box(edge,s*1.3,3.85,0,3.57,.28,4.37,-s*40),
      box(cream,s*1.32,3.85,2.2,3.57,.13,.16,-s*40),
      box(dark,s*1.36,1.62,1.8,1.05,1.28,.16),
      box('#ffda58',s*1.36,1.62,1.92,.83,1.05,.12),
      box(wood,s*1.36,1.62,2,.08,1.1,.07),box(wood,s*1.36,1.62,2,.91,.09,.07),
      box(wood,s*1.36,.93,1.98,1.18,.23,.45),
      stone('#53a655',s*1.36,1.12,2.07,1.3,.42,.51));
    for(let j=0;j<3;j++)parts.push(box(tile,s*(.48+j*.88),4.79-j*.74,0,1.23,.22,4.28,-s*40));
  }
  model(id,name,parts,'bounds');
}
function crown(x,y,z,w,h,d,color,ry=0){
  // A bevelled, flat shaded crown made with the same editable polygons as the modeler.
  const vertices=[[0,.5,0],[0,-.5,0]],faces=[];
  for(const a of [0,1])for(let i=0;i<7;i++){
    const t=(i+a*.43)*Math.PI*2/7;
    vertices.push([.5*Math.cos(t),a?-.18:.17,.5*Math.sin(t)]);
  }
  for(let i=0;i<7;i++){
    const j=(i+1)%7;
    for(const indices of [[0,2+j,2+i],[2+i,2+j,9+i],[9+i,2+j,9+j],[1,9+i,9+j]])faces.push({indices});
  }
  return {...stone(color,x,y,z,w,h,d,0,ry),mesh:{vertices,faces}};
}
for(const [id,name,c1,c2,c3] of [['bloom','Cerejeira de primavera','#db527c','#ff86a0','#ffb49e'],['oak','Carvalho de verão','#168569','#60b847','#a8d842'],['amber','Bordo de outono','#e84c35','#ff9228','#ffcf43']]){
  model(id,name,[part('taper',wood,0,1.45,0,.62,2.92,.67),
    ...sides.map(s=>cyl(wood,s*.51,2.03,0,.23,1.8,.25,-s*43)),
    crown(0,2.96,0,4,2.47,3.72,c1),crown(-1.16,3.49,.29,2.55,2.25,2.53,c2,33),
    crown(1.03,3.45,.39,2.66,2.35,2.6,c2),crown(.28,4.24,-.27,3,2.44,2.86,c3,10),
    crown(-.49,3.74,1.17,1.87,1.62,1.67,c2),crown(.1,.12,0,1.34,.31,1.37,'#42854a')]);
}
model('pine','Abetos azuis',[-1,1,0].flatMap((x,i)=>[
  cyl(wood,x,.7,-i*.73,.33,1.4,.34),...[0,1,2].map(j=>cone(['#135d5d','#148373','#40a87c'][j],x,1.6+j*1.08+i*.47,-i*.73,2.9-j*.54,2.64+i*.43,2.9-j*.54))
]));
model('bed','Flores do campo',Array.from({length:12},(_,i)=>{
  const x=1.55*Math.cos(i*2.4)*Math.sqrt(i/12),z=Math.sin(i*2.4)*Math.sqrt(i/12);
  return [stone('#469948',x,.17,z,.27,.59,.24,26),stone('#8dc734',x+.16,.14,z,.18,.46,.24,-30),
    crown(x,.35+i%3*.05,z,.31,.24,.31,['#fff7c6','#ff6871','#ffbd29','#fff5da'][i%4])];
}).flat());
model('bank','Rochas com musgo',Array.from({length:7},(_,i)=>crown(i*.68-2,.07,Math.sin(i*5)*.32,1.2,.55+(i%3)*.19,.89,['#91a89c','#67858a','#457e68'][i%3],i*15)));
model('walk','Caminho de arenito',Array.from({length:7},(_,i)=>cyl(i%2?'#ffda97':'#eab476',Math.sin(i*9)*.45,.024,i*.7-2,1.39,.048,.79,0,Math.sin(i)*12)));
model('fence','Cerca de jardim',[
  ...[-2,0,2].flatMap(x=>[box(wood,x,.51,0,.2,1.02,.21),box('#ffc076',x,1,0,.25,.12,.25)]),
  ...[.35,.76].map(y=>box('#b96a42',0,y,.04,4.1,.16,.13))
]);
model('bridge','Ponte de cedro',[
  ...Array.from({length:18},(_,i)=>box(i%2?'#c87849':'#db9257',0,.04,(i-8.5)*.48,3.66,.19,.46)),
  ...sides.flatMap(s=>[box(wood,s*1.72,.89,0,.17,.18,8.6),box('#a25a3a',s*1.72,.48,0,.12,.12,8.6),
    ...[-4,-1.4,1.4,4].flatMap(z=>[box(wood,s*1.72,.37,z,.29,1.7,.3),box(gold,s*1.72,1.24,z,.34,.16,.35)])])
],'parts');
model('lamp','Lanterna solar',[cyl(dark,0,1,0,.16,2,.16),cyl(wood,0,.24,0,.36,.48,.36),
  cyl(gold,0,1.85,0,.41,.13,.41),box('#fff199',0,2.17,0,.47,.58,.47),cone('#166875',0,2.66,0,.95,.47,.95),
  stone(gold,0,2.94,0,.19,.32,.19),...sides.flatMap(x=>sides.map(z=>box(wood,x*.22,2.19,z*.22,.053,.62,.053)))]);
model('mill','Moinho do nascente',[part('taper','#fff0be',0,2.59,0,4.6,5.2,4.6),cyl('#ad5242',0,.35,0,4.69,.7,4.69),
  cyl(wood,0,4.94,0,3.42,.39,3.42),cone('#bd3849',0,6.17,0,4.51,2.37,4.51),
  cone('#fc6346',0,6.65,0,3.45,1.97,3.45),stone(gold,0,7.68,0,.41,.89,.41),
  box(wood,0,1,2.13,1.2,2,.29),box(dark,0,1.15,2.3,.63,.64,.1),
  ...sides.map(s=>box('#ffc343',s*1.27,2.55,1.53,.5,.92,.22,0,s*39))
],'bounds');
function spin(duration){
  return [{name:'Giro',duration,loop:true,autoplay:true,tracks:[{part:-1,keys:[0,1].map(i=>({time:i*duration,x:0,y:0,z:0,rx:0,ry:0,rz:i*360,w:1,h:1,d:1}))}]}];
}
const blades=[cyl(wood,0,0,0,.88,.41,.88,0,0,90),cyl(gold,0,0,.24,.51,.23,.51,0,0,90)];
for(let i=0;i<4;i++){
  const a=i*Math.PI/2;
  for(const [x,y,w,h,c] of [[0,1.86,.14,3.74,wood],[.39,2.29,.72,2.48,cream],[.39,3.34,.73,.21,'#e8543c'],[.39,1.19,.73,.12,'#e8543c']])
    blades.push(box(c,x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),0,w,h,.1,i*90));
}
model('sails','Velas do moinho',blades,'none',spin(16000).map(clip=>({...clip,autoplay:false})));
model('altar','Altar da alvorada',[cyl('#546581',0,.15,0,4,.32,4),cyl('#faaf47',0,.33,0,3.43,.13,3.43),
  cyl('#427980',0,.48,0,3.34,.21,3.34),cyl('#74e8da',0,.6,0,2.89,.06,2.89),
  ...Array.from({length:8},(_,i)=>{const t=i*Math.PI/4;return stone(gold,1.58*Math.cos(t),.82,1.58*Math.sin(t),.27,.66,.27)}),
  ...sides.flatMap(s=>[box('#37496d',s*1.27,2,0,.52,3,.57,-s*17),box(gold,s*1.67,3.38,0,.61,.24,.64,-s*17),stone(aqua,s*1.78,3.92,0,.49,1,.47)])]);
model('spark','Sol de âmbar',[stone('#ffb017',0,0,0,.8,1.33,.8),stone('#fffba3',0,0,.14,.51,.92,.57),
  ...Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return box('#ffde38',Math.sin(a)*.78,Math.cos(a)*.78,0,.14,.43,.12,-i*45)})],'none',spin(9000));
model('ripple','Espuma do rio',Array.from({length:26},(_,i)=>box(i%3?'#83f2e4':'#edfff7',Math.sin(i*37)*5,0,Math.cos(i*17)*1.8,.4+i%5*.23,.035,.045)),'none',[{name:'Ondas',duration:6500,loop:true,autoplay:true,tracks:[{part:-1,keys:[0,1,2].map(i=>({time:i*3250,x:i===1 ? .63 : 0,y:0,z:0,rx:0,ry:0,rz:0,w:1,h:1,d:1}))}]}]);


const wearable=(shape,color,position,scale,rz=0)=>({shape,color,position,scale,rotation:[0,0,rz]});
function cat(id,name,fur,shirt){
  const appearance={skin:fur,hairColor:fur,hair:'none',shirt,pants:'#28345a',shoes:'#522d43',accessory:'none',head:1.32,height:1.12,
    customAccessories:{
      head:{name:'Orelhas e focinho',slot:'head',side:'both',parts:[
        ...sides.flatMap(s=>[wearable('cone',fur,[s*.136,.024,0],[.19,.26,.16],-s*15),
          wearable('cone','#fa8e86',[s*.14,.035,.039],[.115,.17,.1],-s*15),
          wearable('sphere',cream,[s*.043,-.257,.175],[.107,.074,.056])]),
        wearable('gem',dark,[0,-.231,.212],[.045,.035,.038])
      ]},
      back:{name:'Capa do guardião',slot:'back',side:'both',parts:[
        wearable('box',shirt,[0,-.13,-.059],[.51,.62,.1]),wearable('box',gold,[0,-.39,-.117],[.52,.051,.03]),
        wearable('gem',gold,[0,-.12,-.124],[.21,.31,.05]),wearable('gem',aqua,[0,-.12,-.15],[.12,.19,.04]),
        wearable('capsule',fur,[.16,-.29,-.22],[.105,.47,.099],-37)
      ]}
    }};
  kit.push({id:'dawn-'+id,source:'character',prefab:'character',name,appearance,behavior:'decor',color:shirt,
    parts:[box(shirt,0,.8,0,.73,1.6,.55)]});
  return appearance;
}
export const guardian=cat('sol','Sol · Guardião','#ffad4b','#d9294d');
cat('lua','Lua · Zeladora','#fff1d1','#236796');

model('banner','Bandeirolas de festa',[
  ...sides.flatMap(s=>[cyl(wood,2.6*s,1.58,0,.11,3.18,.11),stone(gold,2.6*s,3.22,0,.24,.42,.24)]),
  ...Array.from({length:9},(_,i)=>{
    const x=(i-4)*.57,y=2.54+.084*x*x,tilt=x*9;
    return [box(dark,x,y,0,.66,.05,.045,tilt),
      part('triangle',['#f85057','#ffc739','#fff4ce','#2fbbbb'][i%4],x,y-.32,0,.47,.62,.056,180+tilt)];
  }).flat()
]);
model('market','Feira de frutas',[
  box(wood,0,.56,0,3.14,1.12,1.27),box('#edac61',0,1.1,0,3.3,.14,1.44),
  ...sides.map(s=>box(wood,s*1.42,1.65,-.32,.13,3.27,.15)),
  ...Array.from({length:7},(_,i)=>{
    const color=i%2?'#fff3bb':'#e5474a';
    return [box(color,(i-3)*.53,2.96,0,.54,.12,2.27,0,0,18),box(color,(i-3)*.53,2.46,1.05,.54,.39,.12)];
  }).flat(),
  ...Array.from({length:18},(_,i)=>crown((i%6-2.5)*.48,1.31,Math.floor(i/6)*.39-.36,.46,.35,.44,['#df3339','#ffac26','#84af2c'][Math.floor(i%6/2)]))
],'bounds');
model('bush','Moita de hortênsias',Array.from({length:6},(_,i)=>{
  const x=i*.49-1.25,y=.29+Math.sin(i*12.9)*.28,z=Math.cos(i*5)*.19;
  return [crown(x,y,z,1.08,.93,.9,i%2?'#349657':'#58b749',i*14),crown(x,y+.42,z+.12,.46,.4,.51,i%2?'#ce75db':'#ffc3de')];
}).flat());
model('lever','Manivela do moinho',[cyl(wood,0,.54,0,.55,1.08,.55),cyl(gold,0,1.12,0,.7,.14,.7),
  box(dark,0,1.48,0,.13,.85,.14,-32),cyl('#ef4929',.23,1.85,0,.35,.64,.35,90),
  box(gold,0,.59,.28,.22,.35,.06)]);
model('dock','Cais dos pescadores',[
  ...Array.from({length:9},(_,i)=>box(i%3?wood:'#bd8052',0,0,i*.41-1.64,3,.18,.39)),
  ...sides.flatMap(x=>sides.map(z=>cyl(wood,1.37*x,-.25,z*1.67,.28,1.55,.28)))
],'parts');
model('lilies','Vitórias-régias',Array.from({length:7},(_,i)=>{
  const x=Math.cos(i*4)*1.18,z=Math.sin(i*4)*.76;
  return [cyl('#4bad6e',x,.014*i,z,.66,.045,.66),stone('#ff93c3',x,.13+.014*i,z,.24,.24,.24)];
}).flat());

const violet='#a479ff',ink='#302450',lilac='#ff9ade',mint='#6dfadb';
model('gate','Arco das raízes',[
  ...sides.flatMap(s=>[
    box('#384561',s*1.72,1.7,0,.74,3.4,.87),box('#7387a0',s*1.72,.29,0,1.13,.58,1.1),
    box(gold,s*1.72,.64,0,1,.17,1),box('#59738b',s*1.72,3.11,0,1.06,.38,1.04),
    box('#425274',s*.93,3.79,0,2.47,.66,.89,-s*26),
    box(gold,s*.93,3.73,.48,2.04,.09,.06,-s*26),
    ...[1.24,1.93,2.62].map(y=>stone(mint,s*1.72,y,.46,.36,.51,.18)),
    crown(s*1.68,3.58,0,1.4,.88,1.45,'#339179'),
    crown(s*2.23,.55,.21,1.03,1.21,1.42,'#247e71')
  ]),
  stone(gold,0,4.22,0,1.35,1.83,1.31),stone(aqua,0,4.22,.47,.93,1.32,.79)
],'parts');
model('seal','Cipós do portal',[-1,1].flatMap(s=>[
  cyl('#502948',0,1.55,0,.42,4.05,.42,s*47),
  ...[.42,.96,1.56,2.19,2.74].map(y=>stone('#c34389',s*(y-1.55),y,.21,.35,.82,.38,s*27))
]),'bounds');
model('portal','Véu da floresta',[
  ...sides.flatMap(s=>[box('#1cd4cc',s*1.28,1.62,0,.11,3.23,.1),box('#4afaf1',s*.66,3.39,0,1.48,.13,.11,-s*24)]),
  stone('#3be3de',0,1.92,0,1.04,1.92,.5),stone('#eaffbf',0,1.92,.23,.62,1.11,.19)
]);
model('elder','Cedro dos sussurros',[
  part('taper','#453350',0,3.6,0,1.76,7.2,1.66),
  ...Array.from({length:6},(_,i)=>{
    const a=i*Math.PI/3,x=Math.sin(a),z=Math.cos(a);
    return [part('taper','#533b5c',.84*x,.68,z*.84,.73,2.39,.81,0,i*60,-39),
      crown(1.76*x,5.9+(i%2),1.76*z,3.99,3.77,3.87,i%2?'#146564':'#155968',i*21),
      cyl('#198775',x*2.22,4.28+i%3*.37,z*2.22,.069,2.6,.069),
      stone(mint,x*2.22,3+i%3*.37,z*2.22,.21,.49,.22)];
  }).flat(),crown(0,7.78,0,6.1,4.49,5.81,'#298775')
]);
model('cap','Cogumelos da lua',[-1,1,0].flatMap((x,i)=>{
  const k=[.59,.83,1.29][i],z=i===2?-.61:.1;
  return [cyl('#c2a1fb',x,k*.51,z,.36*k,1.16*k,.38*k),
    cyl('#fc9add',x,k,z,1.41*k,.18*k,1.41*k),crown(x,k*1.24,z,1.68*k,.72*k,1.69*k,['#6e4eca','#de397d','#974be8'][i]),
    ...Array.from({length:5},(_,j)=>cyl('#ffe1c9',x+Math.sin(j*1.26)*k*.48,1.49*k,z+Math.cos(j*1.26)*k*.48,.18*k,.076*k,.18*k))];
}));
model('shards','Ametistas do luar',[-1,0,1].flatMap(x=>[
  stone('#443d7b',x*.54,.27,0,.94,.93,1.15),stone(violet,x*.54,.88,0,.73,x===0?2.96:1.89,.79,-x*18),
  stone('#9ff9ff',x*.61,.92,.22,.34,x===0?1.84:1.12,.53,-x*18)]));
model('fern','Samambaias azuis',Array.from({length:11},(_,i)=>{
  const a=i*Math.PI*2/11;
  return stone(i%2?'#22bc9d':'#28868c',Math.sin(a)*.43,.34,Math.cos(a)*.43,.36,1.18,.19,0,i*360/11,54);
}));
model('bloomheart','Flor curativa',[
  ...Array.from({length:7},(_,i)=>stone('#29b788',Math.sin(i*.9)*.35,.19,Math.cos(i*.9)*.35,.44,.89,.44,0,i*51,56)),
  crown(0,.69,0,.94,.91,.91,'#ee497e'),
  box('#ffffef',0,.76,.45,.56,.16,.08),box('#ffffef',0,.76,.45,.16,.56,.08)
]);
function eyes(y,z,sep){
  return sides.flatMap(s=>[box('#201630',s*sep,y,z,.29,.22,.15,s*16),box('#ffed75',s*sep,y,z+.09,.18,.115,.065,s*16)]);
}
model('ooze','Gota de sombra',[
  crown(0,.62,0,1.48,1.33,1.26,'#9744bd'),crown(0,1,0,1.18,.76,1.08,'#cc5adf'),
  ...sides.flatMap(s=>[stone(lilac,s*.42,1.29,0,.33,.74,.4,-s*30),crown(s*.42,.21,.3,.65,.43,.86,'#673ab1')]),
  ...eyes(.78,.59,.26),stone('#ff91bd',0,.43,.6,.24,.12,.19)
]);
model('spore','Esporo espinhoso',[
  crown(0,.81,0,1.08,1.53,1.08,ink),crown(0,1.55,0,1.75,.98,1.64,'#f25277'),
  cyl('#ffb374',0,1.26,0,1.59,.16,1.52),...eyes(.91,.51,.22),
  ...sides.flatMap(s=>[stone('#ff6483',s*.61,.65,0,.35,.95,.35,-s*31),crown(s*.25,.16,0,.45,.34,.68,'#954880')]),
  ...[-1,0,1].map(x=>stone('#ffdeb2',x*.46,1.98-Math.abs(x)*.16,0,.24,.61,.24,-x*30))
]);
model('warden','Sentinela das raízes',[
  crown(0,1.33,0,2.19,2.12,1.51,ink),crown(0,2.58,0,1.64,1.58,1.43,'#645582'),
  stone('#ff507f',0,1.44,.81,.83,1.21,.43),stone('#ffe378',0,1.44,.99,.38,.68,.19),...eyes(2.61,.67,.34),
  ...sides.flatMap(s=>[crown(s*.52,.44,0,.89,.88,1.14,'#453663'),
    crown(s*1.14,1.82,0,1.09,1.19,1.17,'#24776a'),crown(s*1.33,1,.18,.85,1.29,.91,'#594463'),
    box('#fe9d44',s*1.32,1,.18,.87,.21,.94),stone('#ef5996',s*1.26,2.46,0,.43,1.37,.58,-s*15),
    box(wood,s*.81,3.37,0,.24,1.58,.25,-s*36),box(wood,s*1.22,3.7,0,.19,1.14,.19,s*9),
    stone(gold,s*1.14,4.26,0,.32,.67,.31),crown(s*1.57,3.72,0,.88,.71,.84,'#68b547')])
]);
export const dawnKit=kit;

const basalt='#34304b',sand='#dd9861';
model('obelisk','Pilar de basalto',[
 box(basalt,0,1.65,0,1,3.3,1),box(sand,0,.3,0,1.46,.6,1.46),
 ...[.7,2.89,3.25].map(y=>box(gold,0,y,0,1.18,.13,1.18)),
 box('#986058',0,3.56,0,1.55,.49,1.55),stone(aqua,0,1.87,.51,.47,1.39,.15)
],'bounds');
for(const n of [1,2,3])model('glyph'+n,'Selo '+n,[
 cyl(basalt,0,.23,0,1.69,.46,1.69),cyl(gold,0,.49,0,1.38,.1,1.38),
 box('#653d53',0,1,0,1.24,.99,.72),
 ...Array.from({length:n},(_,i)=>stone(cream,.38*(i-(n-1)/2),1.85,0,.34,.83,.42))
]);
model('grate','Espinhos de brasa',[
 box('#ae2d42',0,.05,0,3,.1,1),
 ...Array.from({length:7},(_,i)=>cone('#ff743c',(i-3)*.43,.41,0,.4,.8,.4))
]);
model('eclipse','Kairós, o Rei do Eclipse',[
 box(basalt,0,1.49,0,1.8,1.99,1.31),box(sand,0,2.85,0,1.44,1.09,1.21),
 box(ink,0,2.87,.59,1.46,.4,.21),...eyes(2.86,.69,.32),
 stone(gold,0,1.53,.72,1.32,1.72,.45),stone('#fa315c',0,1.53,.94,.71,1.04,.29),
 ...sides.flatMap(s=>[box(basalt,s*.54,.4,0,.82,.8,1.2),box(gold,s*1.23,2.13,0,.84,.94,1.47,s*15),
 box('#813b55',s*1.47,1.24,.22,.79,1.13,.93),box(gold,s*1.47,.91,.22,.86,.2,1),
 stone(gold,s*.67,3.55,0,.4,1.35,.46,-s*21)]),
 ...Array.from({length:12},(_,i)=>stone(i%2?gold:'#ff6a34',Math.sin(i*Math.PI/6)*1.76,2.72+Math.cos(i*Math.PI/6)*1.76,-.84,.35,.86,.34,-30*i))
]);

const ice='#78ffff',amethyst='#9554ea',night='#242051';
model('prismdeck','Jangada prismática',[
 box(night,0,.18,0,4,.36,4),box('#397698',0,.39,0,3.88,.06,3.88),
 ...sides.flatMap(s=>[box(ice,1.92*s,.43,0,.12,.06,4),box(ice,0,.43,1.92*s,4,.06,.12),
 box(ice,s*.41,.43,0,.15,.05,1.3,0,s*43)]),
 box(amethyst,0,.43,0,.59,.05,.59,0,45)
],'bounds');
model('bat','Morcego de opala',[
 stone('#642d98',0,1,0,.96,1.43,.8),...eyes(1.08,.32,.21),
 ...sides.flatMap(s=>[stone(ice,.27*s,1.57,0,.2,.63,.26,-25*s),
 stone(amethyst,.78*s,1.18,0,.62,1.49,.3,-54*s),stone('#ef66d0',1.2*s,1.14,0,.32,1.07,.2,-23*s)])
]);
model('crawler','Caranguejo de quartzo',[
 crown(0,.57,0,1.55,1,.99,'#156e96'),...eyes(.63,.47,.25),
 ...sides.flatMap(s=>[stone(ice,.94*s,.77,.28,.56,1.12,.68,-22*s),
 ...[-.3,0,.3].map(z=>box(night,s*.76,.27,z,.23,.78,.2,s*48)),
 stone('#69dbea',s*.29,1,0,.39,.84,.47,-s*22)])
]);
model('hydra','Véspera, a Hidra de Vidro',[
 crown(0,.73,0,2.26,1.51,1.63,night),stone(ice,0,.92,.78,.71,1.44,.39),
 ...[-1,0,1].flatMap(s=>{
   const y=s?2.16:3.1;
   return [stone(amethyst,.68*s,1.57,0,.89,s?2.35:3.34,.9,-s*39),
    crown(1.23*s,y,0,1.35,1.21,1.19,s?'#7344be':'#ba47a5'),
    box(night,1.23*s,y-.18,.49,1,.38,.56),
    ...sides.flatMap(t=>[stone(ice,1.23*s+t*.4,y+.59,0,.3,1.12,.38,-t*24),
    box('#ffdf64',1.23*s+t*.24,y+.14,.56,.31,.14,.14,t*23),
    cone(cream,1.23*s+t*.32,y-.42,.64,.15,.42,.16,180)])];
 })
]);

model('skyland','Ilha de jade',[
 box('#79c767',0,2.88,0,6,.24,6),box('#409772',0,2.6,0,5.97,.32,5.97),
 box('#99615a',0,2.16,0,5.85,.58,5.85),
 ...[-1,0,1].flatMap(i=>[-1,0,1].map(j=>stone(i===j?'#69516b':'#825266',2*i,1.1,2*j,2.66,3.22-Math.abs(i+j)*.38,2.66))),
 ...sides.flatMap(s=>[-1,0,1].map(i=>stone('#2baf89',s*2.87,2.31,1.91*i,.56,1.17,.68)))
],'bounds');
model('cloud','Nuvem de algodão',[
 crown(0,0,0,5,1.35,3,'#ffebec'),crown(-.4,.65,0,2.74,2.08,2.45,'#fffaf2'),
 ...sides.map(s=>crown(1.76*s,.33,0,1.98,1.47,2,'#fff5ea'))
]);
model('winddeck','Veleiro do céu',[
 box('#764850',0,.15,0,4,.3,4),
 ...Array.from({length:8},(_,i)=>box(i%2?'#e58548':'#ffae58',i*.49-1.72,.34,0,.47,.1,4)),
 ...sides.flatMap(s=>[box(gold,s*1.95,.39,0,.1,.1,4),box(cream,s*.45,.41,0,.21,.05,1.52,0,s*39),
 ...[0,1,2].map(i=>stone('#fff7cf',2.25*s,.14,.72*i-.7,.43,1.82-i*.32,.52,-s*79))])
],'bounds');
function skyBird(id,name,body,tip,boss){
 const parts=[crown(0,1,0,1.12,1.12,1.16,body),crown(0,1.45,.22,1.06,.92,.92,body),
   ...eyes(1.48,.62,.23),stone(gold,0,1.24,.79,.38,.33,.52),
   ...sides.map(s=>stone(tip,s*.29,1.87,.1,.21,.76,.29,-s*28)),
   stone(tip,0,.91,-.87,.46,.47,1.53,0,0,-24)];
 if(boss)for(let i=-2;i<=2;i++)parts.push(stone(gold,i*.21,1.99,.29,.21,.86-Math.abs(i)*.14,.22,-i*18));
 const tracks=[];
 for(const s of sides)for(let i=0;i<4;i++){
   const feather=stone(i%2?tip:cream,s*(1.24-i*.14),1.52-i*.22,0,.39,1.8-i*.15,.48,-s*(53+i*12));
   const {shape,color,...pose}=feather;
   tracks.push({part:parts.push(feather)-1,keys:[0,1,2].map(n=>({...pose,time:n*420,y:pose.y-n%2*.64,rz:pose.rz-n%2*s*45}))});
 }
 model(id,name,parts,'none',[{name:'Voo',autoplay:true,loop:true,duration:840,tracks}]);
}
skyBird('swift','Andorinha do vento','#2565ae','#4fffe4',false);
skyBird('kite','Milhafre de fogo','#bf3365','#ff8734',false);
skyBird('phoenix','Aureon, Fênix da Aurora','#b22251','#ff9c25',true);

const slate='#484266',brass='#ee9d55',ruby='#cc275c';
model('rampart','Muralha de obsidiana',[
 box(ink,0,1.55,0,6,3.1,1),box(slate,0,.32,0,6,.64,1.3),
 box(slate,0,3.09,0,6,.42,1.28),box(brass,0,2.83,0,6,.11,1.15),
 ...[-2.45,-.82,.82,2.45].map(x=>box(slate,x,3.61,0,.97,.7,1.16)),
 ...sides.flatMap(s=>[box(ruby,s*1.64,1.97,.55,1.04,1.77,.14),
 stone(brass,s*1.64,1.94,.66,.54,.98,.13),box('#762049',s*1.64,1.07,.54,.74,.74,.12,45)])
],'bounds');
model('portcullis','Grade da noite',[
 ...[-2,-1,0,1,2].map(i=>box(slate,i*.65,1.66,0,.18,3.32,.32)),
 ...[.52,2.68].map(y=>box(ink,0,y,0,3.45,.28,.48)),
 stone(brass,0,1.65,.21,1.34,1.84,.47),stone(ruby,0,1.65,.41,.88,1.34,.32)
],'bounds');
for(const [key,name,emblem] of [
 ['sun','Sol',[stone(gold,0,1.63,0,1,1,.58),...Array.from({length:8},(_,i)=>box(gold,.6*Math.sin(i*Math.PI/4),1.63+.6*Math.cos(i*Math.PI/4),0,.12,.34,.12,-i*45))]],
 ['moon','Lua',[crown(0,1.65,0,1.42,1.42,.38,ice),crown(.27,1.79,.19,1.21,1.21,.24,ink)]],
 ['star','Estrela',[stone('#ff8ee2',0,1.65,0,.62,1.69,.33),stone('#ff8ee2',0,1.65,0,1.55,.57,.31)]]
])model('sigil-'+key,'Selo da noite · '+name,[cyl(slate,0,.39,0,1.34,.78,1.34),cyl(brass,0,.77,0,1.43,.15,1.43),...emblem]);
for(const [key,name,tint] of [['shade','Espectro de névoa',ice],['knight','Cavaleiro do ocaso',ruby],['noctis','Nox, o Tecelão da Noite',gold]]){
 const lord=key==='noctis';
 model(key,name,[
  cone(ink,0,.85,0,1.27,1.62,1.13),crown(0,1.53,0,1.33,1.23,1.16,slate),
  box('#180f30',0,1.48,.49,.93,.42,.24),...eyes(1.54,.59,.22),
  stone(tint,0,.81,.5,.48,.73,.27),
  ...sides.flatMap(s=>[stone(tint,s*.53,1.95,0,.24,.79,.33,-s*26),
    crown(s*.68,1,.03,.61,.63,.65,lord?brass:slate),stone(tint,s*.76,.62,.21,.33,.65,.39)]),
  ...(key==='knight'?[cyl(ruby,0,2.16,0,.29,.62,.32),box(brass,0,1.85,.48,1.05,.13,.28)]:[]),
  ...(lord?[box(ruby,0,1,-.43,1.88,1.96,.25),
    ...[-2,-1,0,1,2].map(i=>stone(gold,i*.24,2.15,.18,.26,1-Math.abs(i)*.14,.37,-i*12)),
    ...sides.flatMap(s=>[stone('#ae4fe3',s*1.05,1.45,-.4,.58,1.92,.48,-s*32),stone('#ff67ae',s*1.55,1,-.42,.43,1.34,.34,-s*54)])]:[])
 ]);
}

const marble='#fff2d3',lagoon='#139995';
model('column','Coluna de alabastro',[
 cyl(marble,0,2,0,1.07,4,1.07),... [0,3.57].flatMap(y=>[
 box(marble,0,y+.2,0,1.6,.4,1.6),cyl(gold,0,y+.44,0,1.49,.14,1.49)]),
 ...[.76,3.26].map(y=>cyl(lagoon,0,y,0,1.15,.22,1.15)),
 stone(gold,0,2,.55,.39,1.53,.16)
],'bounds');
model('radiance','Barreira radiante',[
 ...[-2,-1,0,1,2].map(i=>box('#fff699',i*.66,1.6,0,.14,3.2,.18)),
 box(gold,0,3.18,0,3.5,.22,.42),stone(lagoon,0,1.6,.2,1.4,1.84,.34),stone(cream,0,1.6,.37,.78,1.19,.26)
],'bounds');
model('ray','Raio escarlate',[
 box('#ff294f',0,.42,0,3.6,.24,.25),box('#fff890',0,.43,.14,3.6,.1,.05),
 ...sides.map(s=>stone('#b71c55',1.8*s,.48,0,.56,1.02,.55))
]);
for(const [id,name,color] of [['aqua','Azul','#1e62ff'],['amber','Amarelo','#ffda19'],['scarlet','Vermelho','#ec2453'],['jade','Verde','#39de68']]){
 model('lens-'+id,'Prisma '+name,[cyl(marble,0,.41,0,1.21,.82,1.21),cyl(gold,0,.83,0,1.42,.16,1.42),
 stone(color,0,1.68,0,1.14,1.47,1.14),stone('#ffffff',-.16,1.92,.38,.15,.32,.18)]);
}
for(const [key,name,color] of [['mote','Olho de âmbar','#fb7535'],['oracle','Oráculo de vidro',lagoon],['helios','Hélion, Guardião do Meio-Dia',gold]]){
 const lord=key==='helios';
 model(key,name,[
 stone(color,0,.76,0,1.36,1.54,1.06),crown(0,1.25,0,1.38,1.09,1.16,marble),
 cyl(color,0,1.63,0,1.33,.18,1.29),stone(ink,0,1.23,.53,.89,.65,.32),stone(aqua,0,1.23,.71,.28,.46,.13),
 ...sides.map(s=>stone(color,s*.8,.91,0,.43,1.28,.58,-s*21)),
 ...(key==='mote'?[]:sides.flatMap(s=>[0,1,2].map(i=>stone(i===1?color:marble,s*(1.06-i*.17),1.72-i*.23,-.42,.38,1.8-i*.21,.42,-s*(39+i*17))))),
 ...(lord?Array.from({length:16},(_,i)=>stone(i%2?'#ff8027':gold,Math.sin(i*Math.PI/8)*1.37,1.57+Math.cos(i*Math.PI/8)*1.37,-.73,.31,i%2?.57:1.02,.29,-22.5*i)):[])
 ]);
}

model('eclipse-floor','Observatório do eclipse',[
 box('#292445',0,1.4,0,8,1.2,8),box('#ac674c',0,2,0,8,.13,8),
 box('#464064',0,2.1,0,8,.1,8),
 ...[3.7,2.6,1.55].flatMap((r,i)=>[cyl(gold,0,2.165+i*.02,0,r*2,.03,r*2),cyl(i===1?'#684775':ink,0,2.175+i*.02,0,r*2-.14,.03,r*2-.14)]),
 ...Array.from({length:12},(_,i)=>box(cream,3.14*Math.sin(i*Math.PI/6),2.2,3.14*Math.cos(i*Math.PI/6),.09,.03,i%3?.32:.69,0,30*i))
],'bounds');
model('orrery','Astrolábio de cobre',[
 cyl('#ff9b39',0,0,0,3.51,.24,3.51,0,0,90),cyl('#211637',0,0,.14,3.1,.22,3.1,0,0,90),
 ...Array.from({length:16},(_,i)=>stone(i%2?gold:cream,2*Math.sin(i*Math.PI/8),2*Math.cos(i*Math.PI/8),0,.27,i%2?.46:.96,.32,-22.5*i))
],'none',spin(18000));
for(const [key,name,tone] of [['wisp','Fagulha lunar','#68fbff'],['beetle','Escaravelho solar','#fe782e'],['umbra','Umbra, Senhora do Eclipse','#fa51cc']]){
 const boss=key==='umbra';
 model(key,name,[
  crown(0,.65,0,1.43,1.26,1.16,ink),stone(tone,0,.62,.55,.53,.81,.31),
  crown(0,1.41,0,1.22,1.08,1.04,tone),box(ink,0,1.38,.46,1.12,.36,.19),...eyes(1.37,.52,.26),
  ...sides.flatMap(s=>[stone(brass,s*.46,1.91,0,.24,.93,.29,-s*22),
  ...[0,1,2].map(i=>stone(i===1?gold:tone,s*(.77+.11*i),.36+i*.31,-.1,.31,key==='beetle'?1.11:.64,.48,s*(key==='beetle'?47:-42)))]),
  ...(boss?[cone('#722966',0,.84,-.21,1.8,1.6,1.26),
   ...Array.from({length:13},(_,i)=>stone(i<6?ice:gold,1.54*Math.sin((i-6)*Math.PI/9),1.2+1.54*Math.cos((i-6)*Math.PI/9),-.64,.37,.73,.34,-20*i+120))]:[])
 ]);
}

model('astral-arch','Arco da Via Láctea',[
 ...sides.flatMap(s=>[box('#283267',s*1.83,1.68,0,.51,3.36,.64),
 box(gold,s*1.83,.44,0,.94,.88,.93),box(ice,s*1.83,1.97,.34,.12,2.13,.08)]),
 ...Array.from({length:11},(_,i)=>box(i%2?brass:gold,1.83*Math.cos(i*Math.PI/10),3.3+1.83*Math.sin(i*Math.PI/10),0,.63,.56,.65,18*i)),
 stone(ice,0,5.06,.38,.62,1.47,.36)
],'parts');
model('polaris','Estrela polar',[
 stone('#fff7be',0,0,0,.65,2.32,.47),stone('#fff7be',0,0,0,2.32,.65,.47),
 ...sides.map(s=>stone(gold,0,0,-.1,.35,1.93,.34,45*s)),stone(ice,0,0,.24,.54,.54,.33)
],'none',spin(12000));
model('comet','Cometa errante',[
 stone('#ff365c',0,.65,0,1.32,1.32,1.32),stone(cream,0,.65,.42,.81,.81,.81),
 ...sides.map(s=>stone('#ff9350',s*.89,.65,0,1.58,.33,.38))
]);
for(const [key,name,tone] of [['nebula','Medusa da nebulosa','#ce79ff'],['satellite','Vigia orbital','#41e3d2'],['astra','Astra, Devoradora de Estrelas','#f64b94']]){
 const boss=key==='astra';
 model(key,name,[
  crown(0,1.1,0,1.29,1.36,1.26,night),crown(0,1.58,0,1.72,.82,1.5,tone),
  ...eyes(1.06,.57,.27),stone(gold,0,1.68,.71,.38,.54,.21),
  ...[-2,-1,0,1,2].map(i=>stone(i%2?tone:amethyst,i*.31,.49,.02,.26,.84,.27,-i*10)),
  ...(key==='nebula'?[]:Array.from({length:12},(_,i)=>stone(i%2?ice:gold,1.24*Math.sin(i*Math.PI/6),1.32+.46*Math.sin(i*Math.PI/6),1.12*Math.cos(i*Math.PI/6),.25,.25,.25))),
  ...(boss?sides.flatMap(s=>[stone(gold,s*.56,2.04,0,.31,1.17,.32,-s*19),
   ...[0,1,2,3].map(i=>stone(i%2?tone:amethyst,s*(1.27-i*.13),1.87-.29*i,-.43,.46,1.96-i*.18,.37,-s*(45+i*16))) ]):[])
 ]);
}

model('dome','Pavilhão celeste',[
 cyl(marble,0,2,0,3.4,4,3.4),cyl(gold,0,4,0,3.91,.34,3.91),
 crown(0,4.46,0,3.84,3.25,3.84,'#237eb2'),cone(gold,0,6.33,0,.53,1.84,.53),
 stone(cream,0,7.17,0,.42,.69,.42),
 ...Array.from({length:8},(_,i)=>box('#45558c',1.68*Math.sin(i*Math.PI/4),2.45,1.68*Math.cos(i*Math.PI/4),.58,1.97,.14,0,i*45))
]);
model('palace-wall','Galeria real',[
 box(marble,0,1.8,0,6,3.6,1),box(gold,0,3.55,0,6,.23,1.26),
 box('#2c658e',0,.32,0,6,.64,1.2),
 ...[-2,0,2].flatMap(x=>[box('#286ca0',x,2,.51,1.06,2.28,.14),stone(gold,x,2,.63,.68,1.35,.18),stone(cream,x,2,.71,.31,.73,.15)])
],'bounds');
model('throne','Trono das nuvens',[
 box(marble,0,.45,0,2.76,.9,1.77),box('#aa295e',0,.99,0,2.19,.29,1.46),
 box(gold,0,2,-.72,2.66,3.86,.35),box('#913165',0,2.32,-.51,2.2,2.86,.21),
 stone(cream,0,3.11,-.32,.8,1.39,.33),
 ...sides.flatMap(s=>[box(gold,1.24*s,1.1,0,.31,.92,1.8),stone(ice,1.23*s,1.65,.69,.41,.68,.42)])
]);
for(const [key,name,tone] of [['rook','Torre de marfim',marble],['bishop','Bispo de safira','#3481f3'],['regent','Celeste, Rainha das Nuvens','#cd3473']]){
 const queen=key==='regent';
 model(key,name,[
  cyl(gold,0,.13,0,1.34,.26,1.34),cone(tone,0,.87,0,1.27,1.66,1.27),
  cyl(brass,0,1,0,.97,.19,.97),crown(0,1.45,0,1.31,1.18,1.31,tone),
  box(ink,0,1.45,.55,1.03,.34,.21),...eyes(1.47,.64,.23),
  ...sides.map(s=>stone(gold,s*.7,.88,0,.42,1,.49,-s*18)),
  ...(key==='rook'?[-1,0,1].map(i=>box(marble,i*.44,2,0,.29,.47,.7)):
    [stone(gold,0,2.17,0,.73,1.05,.73),stone(ice,0,2.17,.33,.37,.6,.22)]),
  ...(queen?sides.flatMap(s=>[stone(gold,s*.5,2.1,0,.31,1,.43,-s*22),
    ...[0,1,2,3].map(i=>stone(i%2?cream:marble,s*(1.09+i*.11),1.12+.31*i,-.51,.44,1.56,.52,-s*(76-i*9)))]):[])
 ]);
}

for(const hour of [3,6,9]){
 const a=hour*Math.PI/6;
 model('clock'+hour,'Relógio das '+hour+' horas',[
  cyl(brass,0,.49,0,.43,.96,.43),cyl(gold,0,1.82,0,2.36,.36,2.36,0,0,90),
  cyl('#164252',0,1.82,.19,2.12,.12,2.12,0,0,90),
  ...Array.from({length:12},(_,i)=>box(cream,.91*Math.sin(i*Math.PI/6),1.82+.91*Math.cos(i*Math.PI/6),.28,.09,i%3?.14:.24,.07,-i*30)),
  box(cream,0,2.22,.34,.09,.8,.08),box('#ffaf39',.32*Math.sin(a),1.82+.32*Math.cos(a),.37,.16,.68,.08,-30*hour),
  stone(gold,0,1.82,.44,.3,.3,.2)
 ]);
}
model('cog','Engrenagem do tempo',[
 cyl(brass,0,0,0,1.44,.31,1.44,0,0,90),cyl('#694044',0,0,.17,.97,.18,.97,0,0,90),
 stone('#ffed99',0,0,.32,.49,.49,.24),
 ...Array.from({length:10},(_,i)=>box(gold,.81*Math.sin(i*Math.PI/5),.81*Math.cos(i*Math.PI/5),0,.27,.35,.29,-36*i))
],'none',spin(2300));
model('sandglass','Ampulheta das estações',[
 ...sides.flatMap(s=>[cyl(gold,0,1.54+1.27*s,0,2,.23,2),cone(s>0?ice:gold,0,1.54+.57*s,0,1.41,1.18,1.41,s>0?180:0),
 cyl(brass,.83*s,1.54,0,.14,2.48,.14)]),stone(cream,0,1.54,0,.31,.5,.31)
]);
for(const [key,name,tone] of [['bud','Broto de cobre','#f2882f'],['thorn','Espinho do inverno','#51cceb'],['horus','Aion, Guardião das Estações','#9f49ad']]){
 const lord=key==='horus';
 model(key,name,[
  crown(0,.69,0,1.33,1.32,1.19,'#225851'),crown(0,1.29,0,1.59,1.03,1.39,tone),...eyes(1.23,.61,.29),
  stone(gold,0,.61,.62,.58,.69,.31),
  ...sides.flatMap(s=>[stone('#4abb75',s*.38,1.88,0,.4,1,.43,-s*43),crown(.43*s,.21,.15,.55,.46,.72,ink),
    stone(tone,.81*s,.78,.08,.31,1.26,.49,-s*27)]),
  ...(lord?Array.from({length:14},(_,i)=>stone(['#ffd250','#ff7c51','#71f3ed','#95e961'][Math.floor(i/4)],1.26*Math.sin(i*Math.PI/7),1.52+1.26*Math.cos(i*Math.PI/7),-.56,.53,1,.42,-i*180/7)):[])
 ]);
}

model('veil','Espelho do esquecimento',[
 box('#352956',0,1.85,0,5.4,3.7,.68),box('#544587',0,1.83,.36,4.93,3.28,.12),
 ...sides.flatMap(s=>[box('#9971ce',2.55*s,1.85,.43,.18,3.7,.24),
 box('#bf8cca',0,1.84+s*1.7,.43,5.36,.14,.24),
 stone('#8874c1',1.6*s,1.85,.43,.61,2.78,.18)]),
 stone('#312451',0,1.85,.46,2.03,3.36,.2),stone('#9d92ee',0,1.85,.55,1.42,2.91,.15),
 stone('#413a73',0,1.85,.62,.93,2.42,.15)
],'bounds');
model('echo','Fragmento da memória',[
 stone(ice,0,.93,0,.66,1.86,.66),stone(cream,0,.93,.28,.25,.97,.18),
 ...sides.map(s=>stone('#87b9ff',s*.49,.56,0,.29,.99,.32,-s*27))
]);
model('eye','Olho do abismo',[
 crown(0,.72,0,1.86,1.17,1.13,ink),stone('#ff4468',0,.75,.55,1.42,.83,.34),
 stone(cream,0,.75,.74,.22,.69,.13),...sides.map(s=>stone('#ea63c8',s*.96,.8,0,.27,1,.31,-s*59))
]);
for(const [key,name,tone] of [['hush','Sussurro perdido',ice],['mask','Máscara vazia','#f382b5'],['lethe','Lete, Guardiã do Esquecimento','#ad81ff']]){
 const queen=key==='lethe';
 model(key,name,[
  cone('#25183f',0,.84,0,1.56,1.65,1.32),crown(0,1.43,0,1.37,1.36,1.32,'#49316c'),
  stone(tone,0,1.44,.56,1.19,1.36,.44),...eyes(1.52,.71,.22),stone(tone,0,.7,.45,.42,.69,.24),
  ...sides.flatMap(s=>[stone(tone,s*.78,1,.03,.36,1.2,.42,-s*27),
   ...(key==='hush'?[]:[stone(gold,s*.56,1.99,0,.27,1.12,.33,-s*32)]),
   ...(queen?[0,1,2,3].map(i=>stone(i%2?'#df65d7':tone,s*(1.1+i*.21),1.97-i*.36,-.61,.34,1.23,.33,-s*(18+i*29))):[])]),
  ...(queen?Array.from({length:11},(_,i)=>stone(gold,1.39*Math.sin((i-5)*.32),1.49+1.39*Math.cos((i-5)*.32),-.75,.23,.44,.21,(5-i)*18)):[])
 ]);
}

const iron='#353347',ember='#ff5724',steel='#71677b';
model('kiln','Fornalha de basalto',[
 box(iron,0,1.46,0,3,2.92,2.3),box(ember,0,1.29,1.18,2.24,1.85,.14),
 box('#ffcb45',0,.87,1.26,2.16,.94,.09),cyl(steel,0,3.86,0,1.72,2.25,1.72),
 ...[3.1,4.64,5].map(y=>cyl(brass,0,y,0,1.97,.22,1.97)),
 ...[-2,-1,0,1,2].map(i=>box(iron,i*.44,1.34,1.35,.15,2.11,.15)),
 ...[.29,2.47].map(y=>box(steel,0,y,1.31,3.22,.33,.46))
]);
model('lift','Plataforma de fundição',[
 box(iron,0,.22,0,4,.44,4),
 ...[-1,0,1].map(i=>box(steel,1.21*i,.44,0,1.12,.04,3.64)),
 ...sides.flatMap(s=>[box(gold,s*1.9,.44,0,.2,.04,4),box(gold,0,.44,s*1.9,4,.04,.2),
 box(ice,s*.45,.47,0,.21,.04,1.47,0,s*40)])
],'bounds');
for(const [id,name,color] of [['cold','Válvula de água','#2ddaff'],['hot','Válvula de vapor','#ff5533']]){
 model(id,name,[cyl(iron,0,.49,0,1.18,.98,1.18),cyl(brass,0,1,0,1.36,.18,1.36),
 cyl(color,0,1.7,0,1.55,.2,1.55,0,0,90),cyl(iron,0,1.7,.16,1.19,.16,1.19,0,0,90),
 ...[0,60,120].map(a=>box(color,0,1.7,.27,.16,1.38,.11,a)),stone(cream,0,1.7,.35,.39,.39,.21)]);
}
model('anvil','Bigorna dos titãs',[
 box(iron,0,.27,0,2,.54,1.32),box(steel,0,.86,0,1.15,.81,.93),
 box(iron,0,1.36,0,2.23,.51,1.22),cone(steel,-1.54,1.34,0,.79,1.1,.79,90),
 box(gold,0,1.64,0,2.27,.09,1.23),stone(ember,0,.8,.49,.56,.72,.16)
]);
for(const [key,name,tone] of [['cinder','Brasa errante',ember],['ironclad','Autômato de ferro',steel],['titan','Vulcar, Titã da Forja',brass]]){
 const titan=key==='titan';
 model(key,name,[
  box(iron,0,.89,0,1.23,1.15,.87),box(tone,0,1.65,0,1.16,.91,.94),
  box('#291c32',0,1.65,.5,1.18,.31,.12),...eyes(1.66,.54,.27),
  stone(ember,0,.92,.48,.92,.99,.29),stone(gold,0,.92,.64,.45,.67,.16),
  ...sides.flatMap(s=>[box(steel,s*.37,.26,0,.58,.52,.97),box(tone,s*.88,1.21,0,.62,.73,.97),
   box(iron,s*.98,.66,.17,.54,.59,.72),box(ember,s*.98,.69,.18,.58,.15,.75),
   ...(titan?[cyl(iron,s*.86,1.93,-.24,.46,1.54,.46),cyl(ember,s*.86,2.63,-.24,.55,.19,.55),
     stone(gold,s*.46,2.31,0,.25,.92,.32,-s*25),crown(s*1.16,1.52,0,.79,.74,1.13,steel)]:[])])
 ]);
}

model('void-spire','Torre de ônix',[
 box('#241933',0,2,0,2.8,4,2.8),box('#724077',0,3.89,0,3.2,.46,3.2),
 cone('#442858',0,5.59,0,3.66,3.2,3.66),stone('#ed67ff',0,7.12,0,.44,1.18,.44),
 ...[-1,0,1].map(x=>stone('#ff46a1',x*.76,2.26,1.42,.26,1.81,.15)),
 ...sides.flatMap(s=>[box(brass,s*1.34,2,1.4,.16,4,.12),stone('#bd69ff',s*1.3,4.45,1.31,.48,1.48,.5)])
]);
model('void-key','Chave do Vazio',[
 ...Array.from({length:10},(_,i)=>box(gold,.52*Math.sin(i*Math.PI/5),2+.52*Math.cos(i*Math.PI/5),0,.22,.41,.22,-i*36)),
 box(gold,0,.95,0,.21,1.27,.24),box(gold,.21,.39,0,.57,.2,.22),box(gold,.16,.82,0,.43,.19,.22),
 stone('#fd6df1',0,2,0,.47,.69,.39)
]);
for(const [key,name,tint] of [['rift','Rastejante da Fenda','#5aebf1'],['watcher','Vigia do Silêncio','#fa469b'],['nullking','Vórtex, Soberano do Vazio','#c765ff']]){
 const boss=key==='nullking';
 model(key,name,[
  crown(0,.81,0,1.41,1.52,1.13,'#211631'),stone(tint,0,.87,.56,.67,.97,.35),
  crown(0,1.61,0,1.44,1.16,1.24,'#493363'),box('#180d28',0,1.59,.52,1.22,.42,.21),
  ...eyes(1.59,.63,.26),stone(tint,0,1.98,.45,.31,.55,.33),
  ...sides.flatMap(s=>[stone(tint,s*.59,2.12,0,.28,1.05,.38,-s*34),
    ...[0,1,2].map(i=>stone(i===1?tint:slate,s*(.72+i*.14),.46+i*.38,-.15,.47,1.16,.56,-s*(key==='rift'?-47:33))),
    ...(boss?[box(brass,s*.82,1.44,.09,.91,.28,.98),
      ...[0,1,2,3].map(i=>stone(i%2?amethyst:tint,s*(1.34+i*.17),2.17-i*.37,-.76,.37,1.79,.44,-s*(33+14*i)))]:[])]),
  ...(boss?[-1,0,1].map(i=>stone(gold,i*.3,2.33,.12,.26,1.32-Math.abs(i)*.42,.41,-i*12)):[])
 ]);
}

model('heart','Coração de Lumina',[
 stone('#ff476f',0,0,0,1.96,2.5,1.6),stone('#ffe993',0,0,.69,1.16,1.7,.63),
 ...sides.map(s=>crown(.48*s,.64,0,1.21,1.06,1.39,'#ff6580')),
 ...Array.from({length:16},(_,i)=>stone(i%2?gold:cream,1.86*Math.sin(i*Math.PI/8),1.86*Math.cos(i*Math.PI/8),0,.28,i%2?.52:.97,.35,-i*22.5))
],'none',[{name:'Pulsar',duration:1400,loop:true,autoplay:true,tracks:[{part:-1,keys:[0,1,2,3,4].map((i)=>{
 const k=[1,1.12,1,1.07,1][i];
 return {time:[0,210,425,640,1400][i],x:0,y:0,z:0,rx:0,ry:0,rz:0,w:k,h:k,d:k};
})}]}]);
for(const [phase,name,tone] of [[1,'Couraça de ônix',gold],[2,'Espelho da noite',ice],[3,'Último eclipse','#ff3b78']]){
 const rays=phase===1?[]:Array.from({length:12},(_,i)=>stone(i%2?tone:amethyst,1.56*Math.sin(i*Math.PI/6),1.44+1.56*Math.cos(i*Math.PI/6),-.84,.35,.78,.42,-i*30));
 model('umbriel'+phase,'Umbriel · '+name,[
  crown(0,1,0,1.63,1.89,1.45,'#211831'),crown(0,2.04,0,1.43,1.42,1.26,'#514576'),
  box('#170f2b',0,2,.55,1.28,.42,.23),...eyes(2,.66,.29),
  stone(tone,0,1,.7,.85,1.42,.42),stone(cream,0,1,.92,.38,.81,.21),
  ...sides.flatMap(s=>[stone(tone,s*.61,2.73,0,.36,1.52,.33,-s*26),
   crown(.48*s,.29,.1,.8,.61,.93,ink),
   ...[0,1,2].map(i=>stone(i===1?tone:slate,s*(1+i*.16),.82+i*.39,-.13,.62,1.39,.72,-s*34)),
   ...(phase===3?[0,1,2].map(i=>stone(i===1?brass:tone,s*(1.91-i*.18),2.18-i*.39,-.7,.46,2.18,.51,-s*(43+i*21))):[])]),
  ...rays
 ]);
}
