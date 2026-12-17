import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {dawnVillage} from './public/examples/lumina.js';
import {dawnKit} from './public/examples/dawn-kit.js';
import {addAttackClip} from './public/examples/lumina-attacks.js';
const enemies=dawnVillage(()=>crypto.randomUUID()).scenes.flatMap(s=>s.objects.filter(o=>o.components?.pursue));
for(const o of enemies){
  const item=dawnKit.find(i=>i.id===o.assetId);
  addAttackClip(item);
  const clip=item.animations.find(a=>a.name==='Ataque');
  assert(clip && clip.duration<o.components.damageOnTouch.interval*1000,item.id);
  for(const track of clip.tracks)assert(track.part<item.parts.length);
}
console.log(enemies.length,'attackers');
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:800,height:500}});
 await p.addInitScript(()=>{
   window.scores=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.loop)window.scores.push(Math.round(this.buffer.duration));
     return start.apply(this,args);
   };
 });
 p.on('pageerror',e=>console.log(e.message));
 await p.route('**/main.js*',async r=>{
  const res=await r.fetch();
  await r.fulfill({response:res,body:(await res.text()).replace('demo=dawnVillage(makeId);','demo=dawnVillage(makeId);demo.startScene=demo.scenes[0].id;')+`
 const frames=[],reactions=[];
 let dodge=true;
 const original=renderer.render.bind(renderer);
 renderer.render=(...args)=>{
   for(const mesh of hitReactions.keys()){
     const root=modelPlayback.rootFor(mesh);
     if(Math.abs(root.rotation.z)>.06)reactions.push(mesh===avatar?'player':'enemy');
   }
   const attack=contactAttacks.values().next().value;
   if(playing&&attack)frames.push([health,attack.struck,modelPlayback.rootFor(attack.mesh).scale.y]);
   if(attack && dodge){avatar.position.z=14;dodge=false;}
   return original(...args);
 };
 window.attackTest=()=>({bursts:scene.children.filter(c=>c.name==='particle-burst'&&c.visible).map(c=>c.geometry.drawRange.count),frames,health,z:avatar.position.z,reactions,count:hitReactions.size});
 `});
 });
 await p.goto('http://localhost:7777/?exemplo=lumina&jogar=1');
 await p.waitForFunction(()=>window.attackTest?.().z===14);
 await p.keyboard.press('Control');
 await p.waitForFunction(()=>window.scores.includes(53),null,{timeout:5000});
 await p.keyboard.down('w');
 await p.waitForFunction(()=>window.attackTest().z<10);
 await p.keyboard.up('w');
 await p.waitForFunction(()=>window.attackTest().frames.some(([hp,hit])=>hit&&hp===100),null,{timeout:8000});
 console.log('Dodge OK');
 await p.waitForFunction(()=>window.attackTest().health<100,null,{timeout:10000});
 const {frames}=await p.evaluate(()=>window.attackTest());
 assert(frames.some(([hp,hit,y])=>hp===100&&!hit&&y<.95));
 assert(frames.some(([hp,hit])=>hit&&hp<100));
 await p.waitForFunction(()=>window.attackTest().reactions.includes('player'),null,{timeout:2000});
 await p.keyboard.press('f');
 await p.waitForFunction(()=>window.attackTest().reactions.includes('enemy'),null,{timeout:2500});
 await p.waitForFunction(()=>!window.attackTest().count,null,{timeout:2000});
 for(let i=0;i<6;i++){
   await p.keyboard.press('f');
   try{await p.waitForFunction(()=>window.attackTest().bursts.length>0,null,{timeout:750});break}
   catch(e){if(i===5)throw e}
 }
 assert.deepEqual(await p.evaluate(()=>window.attackTest().bursts),[24,18]);
 await p.waitForFunction(()=>!window.attackTest().bursts.length,null,{timeout:4000});
 console.log('Death burst OK');
 const tracks=await p.evaluate(()=>window.scores);
 assert.deepEqual(tracks.slice(0,2),[53,34]);
 console.log('Forest and battle music OK');
 console.log('Forest OK, player and enemy recoil',frames.at(-1));
}finally{await browser.close()}
