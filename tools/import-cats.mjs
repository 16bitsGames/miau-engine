import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile, mkdir, copyFile} from 'node:fs/promises';
import {ObjectLoader} from 'three';

// Run from the engine checkout: node tools/import-cats.mjs ../Cats3d
const source=resolve(process.argv[2]||'../Cats3d');
const {g,THREE}=await import(pathToFileURL(resolve(source,'tests/runtime.mjs')));
const root=g.levels[1].root;
const original=root.children.slice();
const house=original.find(o=>o.isGroup&&o.position.x===.6&&o.position.y===.1&&o.position.z===-.95);
if(!house||g.gardenCats.length!==15)throw Error('Layout do jardim desconhecido');
house.name='Casa';
for(const [i,name] of ['Telhado','Paredes'].entries()){
 const part=house.children[i];part.name=name;part.userData.cover=true;
}
for(const c of g.gardenCats){
 c.mark.removeFromParent();
 c.g.name='Gato · '+c.name;
 c.g.userData.resident=c.id;
 c.g.visible=true;
}
for(const s of g.secrets.items.filter(s=>s.level===1)){
 s.g.name=s.name;s.g.userData.bonus=s.id;s.g.visible=true;
}
const labels={leaf:'Folhagem',curtain:'Cortina',mailbox:'Caixa de correio'};
for(const item of g.gardenExperience.items)for(const {g:node,axis,from,to} of item.movers){
 node.userData.slide={id:item.id,axis,delta:to-from};
 node.name=labels[item.key];
}
function bundle(name,list){
 const group=new THREE.Group();group.name=name;
 const center=new THREE.Vector3();
 for(const o of list)center.add(o.position);
 group.position.copy(center.divideScalar(list.length));
 root.add(group);
 for(const o of list)group.attach(o);
}
bundle('Base do jardim',original.slice(0,44));
bundle('Caminho',original.slice(44,50));
for(const o of root.children){
 if(o.name)continue;
 if(o.userData.foliage)o.name=o.children.length>10?'Árvore':o.children.length===4?'Arbusto':'Flor';
 else if(o.isGroup&&o.children.length>10)o.name='Cerca';
 else o.name='Jardim';
}
// Keep transforms on the editable wrapper. Preserve nested pivots for animations.
const garden=new THREE.Group();
for(const o of [...root.children]){
 const wrapper=new THREE.Group();
 wrapper.position.copy(o.position);o.position.set(0,0,0);
 wrapper.name=o.name;
 wrapper.add(o);garden.add(wrapper);
}
garden.updateMatrixWorld(true);
const data=garden.toJSON();
if(data.textures?.length)throw Error('Texturas externas inesperadas');
const parsed=new ObjectLoader().parse(data);
if(parsed.children.length>240)throw Error('Cena acima do limite');
const dir=resolve('public/examples/cats');
await mkdir(dir,{recursive:true});
for(const file of ['kitten-celebrations.js','kitten-celebration-limits.js','kitten-celebration-clips.js'])
 await copyFile(resolve(source,'dist',file),resolve(dir,file));
await writeFile(resolve(dir,'garden-clues.js'),'export default '+JSON.stringify(g.gardenCats.map(c=>c.clue))+';\n');
await writeFile(resolve(dir,'garden.json'),JSON.stringify(data));
for(const file of ['bubble_solo_click.mp3','wood.wav','foliage_interact.mp3',...['prr_1','prr_2','prr_3','short','short_2'].map(s=>'cat_meow_'+s+'.mp3')])
 await copyFile(resolve(source,'dist/audio',file),resolve(dir,file));
console.log(parsed.children.length,'objetos',data.geometries.length,'geometrias');

// Keep interactive nodes at their original pivots. Batch only static scenery by area.
for(let level=2;level<=15;level++){
 const {root,cats}=g.levels[level],experience=g.experiences[level];
 const active=new Set();
 const retain=o=>{while(o.parent&&o.parent!==root)o=o.parent;active.add(o)};
 for(const cat of cats){
  cat.mark.removeFromParent();
  cat.g.name='Gato · '+cat.name;
  Object.assign(cat.g.userData,{resident:cat.id,clue:cat.clue,floating:!!cat.floating});
  cat.g.visible=true;retain(cat.g);
 }
 for(const s of g.secrets.items.filter(s=>s.level===level)){
  s.g.name=s.name;s.g.userData.bonus=s.id;s.g.visible=true;retain(s.g);
 }
 for(const item of experience.items)for(const {g:node,axis,from,to} of item.movers){
  node.userData.slide={id:item.id,axis,delta:to-from,key:item.key,prefix:experience.prefix};
  retain(node);
 }
 root.traverse(o=>{
  const d=o.userData;
  const trigger=d[experience.prefix+'Trigger']??d.experienceTrigger;
  if(trigger!==undefined){d.gardenTrigger=trigger;retain(o)}
  if(d.secretTrigger)retain(o);
 });
 const out=new THREE.Group(),cells=new Map();
 for(const o of [...root.children]){
  const pos=o.position;
  const cell=[Math.floor(pos.x/2),Math.floor(pos.z/2),Math.floor(pos.y/3)].join(',');
  const batch=!active.has(o)&&!o.isGroup;
  let wrapper=batch&&cells.get(cell);
  if(!wrapper){
   wrapper=new THREE.Group();wrapper.position.copy(pos);
   wrapper.name=o.name||(active.has(o)?'Esconderijo':'Cenário')+' · '+(out.children.length+1);
   if(batch)cells.set(cell,wrapper);
   out.add(wrapper);
  }
  pos.sub(wrapper.position);wrapper.add(o);
 }
 out.updateMatrixWorld(true);
 const json=out.toJSON();
 if(cats.length!==15||json.textures?.length||out.children.length>240)throw Error('Fase '+level+' objetos '+out.children.length);
 await writeFile(resolve(dir,'level-'+level+'.json'),JSON.stringify(json));
 console.log(level,out.children.length);
}
await import('./import-cats-ui.mjs');
