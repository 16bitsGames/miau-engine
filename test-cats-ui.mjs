import assert from 'node:assert/strict';
import {z} from 'zod';
import {createVectorSceneSchema} from './vector-schema.js';
globalThis.localStorage={};globalThis.window={};globalThis.matchMedia=()=>({matches:false});
globalThis.Image=class{classList={remove(){}};remove(){}};
globalThis.document={body:{classList:{add(){},remove(){}}},addEventListener(){}};
const {template,createHud}=await import('./public/examples/cats-hud.js');
const {languages,i18n}=await import('./public/examples/cats/ui/i18n.js');
const schema=createVectorSceneSchema(z.object({event:z.string()}));
for(const {code} of languages){
 i18n.choose(code);
 const l=schema.parse(template());
 assert.equal(l.elements.length,new Set(l.elements.map(o=>o.id)).size);
 for(const o of l.elements)if(o.targetPage&&o.targetPage!=='@main')assert(l.pages.includes(o.targetPage));
}
const layout=template();
let restarted=0;
const hud=createHud({parentElement:{append(){}},addEventListener(){}},new Map(),{click(){},restart(){restarted++}},layout);
const click=id=>{const o=layout.elements.find(x=>x.id==='garden-'+id);hud.click(o.id,o.targetPage)};
hud.update({count:0,total:15,secrets:[]});click('skip0');click('menu');click('moreOptions');click('restart');assert.equal(restarted,0);click('cancelReset');assert.equal(hud.values.page,'');
hud.update({count:15,total:15,secrets:['lantern','baker']});
hud.win();await new Promise(r=>setTimeout(r,1050));assert.equal(hud.values.page,'Conclusão');click('winGift');assert(hud.variables.get('earned'));click('keepExploring');assert.equal(hud.values.page,'');click('box');assert.equal(hud.values.page,'Figurinha');click('langClose');assert.equal(restarted,0);hud.dispose();
console.log('OK',languages.length,layout.pages,layout.elements.length);

// Verify each localized scene and both navigation modes.
for(const {code} of languages){
 i18n.choose(code);
 for(let level=1;level<=15;level++){
  const scene=schema.parse(template(undefined,level));
  assert.equal(scene.elements.find(o=>o.id==='garden-level1').text,i18n.t('level'+level));
  assert.equal(scene.elements.some(o=>o.id==='garden-nextWorld'),level<15);
 }
}
const run={unlocked:1,test:false};
let dest=0;
const nav=createHud({parentElement:{append(){}},addEventListener(){}},new Map(),{click(){},level:1,run,go:n=>dest=n},layout);
nav.update({count:0,total:15,secrets:[]});
nav.click('garden-skip0','@main');nav.click('garden-menu','Menu');nav.click('garden-world1','@main');
assert.equal(dest,0);
run.unlocked=2;nav.click('garden-world1','@main');assert.equal(dest,2);
run.test=true;nav.click('garden-world14','@main');assert.equal(dest,15);
nav.dispose();
