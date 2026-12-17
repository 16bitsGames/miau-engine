// Modular coastal architecture. Coordinates are local to each editable model.
export const portKit=[];
const part=(shape,color,x,y,z,w,h,d,rz=0,ry=0,rx=0)=>({shape,color,x,y,z,w,h,d,rz,ry,rx});
const b=(...a)=>part('box',...a),c=(...a)=>part('cylinder',...a),g=(...a)=>part('gem',...a);
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).flat();
const add=(id,name,parts,behavior='solid')=>portKit.push({id:'porto-'+id,name,parts,source:'model',collision:behavior==='solid'?'bounds':'none',behavior});
const ink='#18273c',iron='#465565',sand='#f7e2bc',blue='#126299',red='#d75131',gold='#ffb23b',snow='#fff6d9';
for(const [id,name,wall,trim] of [['azul','Casa de cal',sand,blue],['ocre','Pousada açafrão','#eeab5b','#204a56'],['rosa','Casa de coral','#e38a69','#863547']]){
  const parts=[b(wall,0,2.5,0,6,5,5),b(trim,0,.32,0,6.06,.64,5.06),
    b(snow,0,5,0,6.25,.23,5.22),b('#ce6740',0,5.18,0,6.16,.13,5.12),
    b(trim,0,1.18,2.53,1.32,2.36,.1),b(ink,0,1.86,2.59,.96,.55,.07),
    b(snow,0,2.5,2.6,1.73,.16,.36),b(gold,.45,1,2.62,.1,.1,.09)];
  for(const x of [-1.9,0,1.9])for(const y of (x?[1.55,3.76]:[3.76])){
    parts.push(b(snow,x,y,2.53,1.17,1.62,.08),b(ink,x,y,2.58,.95,1.42,.07),
      b('#7bb9c5',x,y+.26,2.62,.84,.66,.04),b(trim,x,y,2.66,.07,1.43,.06),
      b(trim,x,y-.72,2.69,1.33,.14,.36));
    for(const s of [-1,1])parts.push(b(trim,x+s*.69,y,2.58,.33,1.39,.12));
  }
  parts.push(...row(12,i=>b(i%2?snow:trim,-2.75+i*.5,2.85,2.95,.5,.08,1.05,0,0,13)));
  add(id,name,parts);
}
add('farol','Farol da enseada',[c(snow,0,3,0,3.5,6,3.5),c(red,0,6.95,0,3.5,1.9,3.5),
 c(snow,0,8.8,0,3.5,1.8,3.5),c(ink,0,9.8,0,4.4,.3,4.4),c('#ffe393',0,10.7,0,2.55,1.6,2.55),
 ...row(8,i=>b(ink,1.3*Math.cos(i*.785),10.7,1.3*Math.sin(i*.785),.13,1.72,.13)),
 part('cone',red,0,12,0,3.8,1.4,3.8),c(ink,0,13,0,.1,1.3,.1),b(red,.58,13.33,0,1.1,.48,.07),
 ...row(3,i=>b(ink,0,2+i*3,1.75,.5,.95,.09))]);
add('palma','Palmeira',[c('#966135',0,2.4,0,.35,4.8,.35),
 ...row(9,i=>c('#6c482d',0,i*.52,0,.38,.07,.38)),
 ...row(11,i=>{
 const a=i*2.4,y=4.76+(i%3)*.22;
 return [b(['#196955','#388452','#7caa44'][i%3],Math.sin(a)*.87,y,Math.cos(a)*.87,.59,.13,1.9,0,a*57.296,-10),
 b('#368752',Math.sin(a)*2.06,y-.23,Math.cos(a)*2.06,.42,.11,1,0,a*57.296,46)];
 })],'decor');
add('flores','Primavera',[b('#bd5734',0,.22,0,1.55,.44,.61),
 ...row(25,i=>g(['#447547','#28624c','#d72d6d','#ff748c','#ff4f88'][i%5],Math.sin(i*17)*.72,.5+Math.cos(i*14)*.17+i%3*.09,Math.cos(i*23)*.28,.42,.51,.46))],'decor');
add('carga','Carga marítima',[b('#b67b43',0,.78,0,1.6,1.56,1.6),
 ...row(5,i=>b(i%2?'#cf9454':'#ddaa67',0,.17+i*.304,0,1.63,.28,1.63)),
 ...[-.64,.64].flatMap(x=>[b(iron,x,.8,0,.12,1.63,1.68),b(iron,0,.8,x,1.68,1.63,.12)]),
 b(snow,.03,1.05,.83,.55,.27,.03),b(ink,.03,1.05,.85,.38,.09,.03)]);
for(const [id,color] of [['mar',blue],['fogo',red]]){
 add(id,'Contêiner '+id,[b(color,0,1.28,0,5.6,2.56,2.55),
 ...row(19,i=>b(color,-2.61+.29*i,1.28,0,.14,2.46,2.74)),
 ...[.08,2.49].map(y=>b(iron,0,y,0,5.72,.15,2.8)),
 ...[-2.74,2.74].flatMap(x=>[-.92,-.15,.15,.92].map(z=>b(iron,x,1.28,z,.24,2.55,.08))),
 b(snow,-1.8,1.87,1.38,1.3,.38,.04),...row(4,i=>b(ink,-2.24+.29*i,1.87,1.41,.13,.22,.03,18))]);
}
add('piso','Laje calcária',[b('#ddc7a8',0,-.15,0,8,.3,8),...row(16,i=>b(['#e5cdb0','#e2c9a8','#ecd6b7','#e3ccad'][(i*7+Math.floor(i/4))%4],i%4*2-3,-.026,Math.floor(i/4)*2-3,1.97,.06,1.97))],'decor');
add('fios','Varal do cais',[...row(16,i=>b(ink,i*.5-3.75,-Math.sin(i*.21)*.57,0,.52,.035,.04,-14*Math.cos(i*.21))),
 ...row(15,i=>part('cone',[gold,blue,snow,red][i%4],i*.5-3.5,-.23-Math.sin(i*.22)*.57,0,.35,.5,.05,180))],'decor');
add('posto','Terminal de bloqueio',[b(ink,0,.57,0,1.34,1.14,.86),b(iron,0,1.15,0,1.42,.14,.96),
 b('#161e29',0,1.48,0,1.24,.65,.16),b('#ff4834',0,1.48,.1,.99,.44,.05),
 ...row(6,i=>b(gold,-.51+i*.2,.77,.45,.105,.28,.045,-24)),b(red,0,.34,.45,1.12,.24,.04)]);
add('zona','Alvo A',[...row(24,i=>b(gold,Math.sin(i*Math.PI/12)*2,.025,Math.cos(i*Math.PI/12)*2,.46,.035,.13,0,i*15)),
 b(snow,-.27,.03,.6,.14,.04,1.22,0,-19),b(snow,.27,.03,.6,.14,.04,1.22,0,19),b(snow,0,.03,.75,.5,.04,.14)],'decor');
add('guarda','Guarda do cais',[...[-1,1].flatMap(s=>[
 b(ink,s*.17,.42,0,.28,.84,.32,s*6),b('#161d28',s*.21,.1,.051,.31,.2,.45),
 b(red,s*.37,1.26,.05,.22,.43,.3,s*12),b(iron,s*.29,1.15,.26,.2,.22,.5,0,-s*22)]),
 b('#253449',0,1.04,0,.61,.68,.4),b(red,0,1.31,0,.64,.22,.43),b(ink,0,1.56,0,.42,.42,.43),
 b('#bf4031',0,1.77,0,.51,.23,.52),b(gold,0,1.61,.231,.38,.1,.05),
 b(ink,0,1.2,.52,.15,.17,.85),b(gold,0,1.2,.95,.12,.12,.07),
 ...row(3,i=>b(iron,i*.19-.19,.89,.23,.15,.22,.1))],'decor');

