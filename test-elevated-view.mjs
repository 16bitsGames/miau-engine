import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
for(const mobile of [false,true]){
const p=await b.newPage({isMobile:mobile,hasTouch:mobile,viewport:{width:900,height:520}});
p.on('pageerror',e=>console.log(e.message));
await p.route('**/main.js*',async r=>{const res=await r.fetch();
await r.fulfill({response:res,body:(await res.text()).replace('demo=dawnVillage(makeId);','demo=dawnVillage(makeId);demo.startScene="initial";const spawn=demo.objects.find(o=>o.behavior==="spawn");spawn.x=-7;spawn.z=-.65;')+`
const samples=[],crossing=[];
const orig=renderer.render.bind(renderer);
renderer.render=(...args)=>{
 if(!playing)return orig(...args);
 const house=meshes.get(objects.find(o=>o.assetId==='dawn-rose')?.id);
 const bridge=meshes.get(objects.find(o=>o.assetId==='dawn-bridge')?.id);
 if(bridge && avatar.position.z<-1.8 && avatar.position.z>-10.2){
   crossing.push(bridge.children.slice(0,18).filter(c=>c.visible&&!c.material.transparent).length);
 }
 orig(...args);
 samples.push([house.children.filter(c=>c.visible&&c.material?.transparent&&c.material.opacity===.19).length,house.children.filter(c=>!c.visible).length]);
};
window.measure=()=>({samples,crossing,restored:meshes.get(objects.find(o=>o.assetId==='dawn-rose')?.id)?.children.every(c=>c.visible&&!c.material?.transparent),pos:avatar.position.toArray()});
window.stepAside=()=>avatar.position.x=0;
`})});
await p.goto('http://localhost:7777/?exemplo=lumina&jogar=1');
await p.waitForFunction(()=>window.measure?.().samples.length>=24,null,{timeout:45000});
const {samples,restored}=await p.evaluate(()=>window.measure());
assert.ok(restored);
assert.ok(samples.slice(-10).every(([faded,hidden])=>mobile ? faded===0&&hidden>0 : faded>0&&hidden===0));
await p.evaluate(()=>window.stepAside());
await p.waitForFunction(()=>window.measure().samples.at(-1).every(n=>n===0));
assert.ok(await p.evaluate(()=>window.measure().restored));
await p.keyboard.down('w');
await p.waitForFunction(()=>window.measure().pos[2]<-10.3,null,{timeout:20000});
await p.keyboard.up('w');
const crossing=await p.evaluate(()=>window.measure().crossing);
assert.ok(crossing.length>10 && crossing.every(n=>n===18),JSON.stringify(crossing));
console.log(mobile?'Mobile OK':'Desktop OK');
await p.close();
}
}finally{await b.close()}
