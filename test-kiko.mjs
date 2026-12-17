import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {kikoExample} from './public/examples/kiko.js';
const base=process.env.TEST_URL||'http://localhost:7781';
const demo=kikoExample(()=>crypto.randomUUID());
const res=await fetch(base+'/api/project-files/export',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(demo)});
assert.equal(res.status,200);
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:960,height:540}});
 p.on('pageerror',e=>console.log(e.message));
 await p.goto(base+'/?exemplo=kiko&jogar=1');
 await p.waitForTimeout(2000);
 const state=()=>p.evaluate(()=>{const s=document.querySelector('#vector-game-stage');const w=s.firstElementChild.getCTM(),a=s.children[1].getCTM();const v=new DOMPoint(480,270).matrixTransform(a).matrixTransform(w.inverse());return [Math.round(v.x),Math.round(v.y),s.textContent]});
 console.log(await state());
 if(process.env.COVER) await p.locator('#vector-game-stage').screenshot({path:process.env.COVER});
 for(const [level,scene] of [demo,...demo.scenes].entries()){
   const floors=scene.vector.elements.filter(e=>e.collision);
   for(const [i,f] of floors.slice(1).entries()){
     const target=f.x+(i===3?71:f.w/2);
     await p.keyboard.down('d');
     const waitX=async x=>{for(let j=0;j<140;j++){if((await state())[0]>=x)return;await p.waitForTimeout(18)}throw Error('stuck '+await state())};
     await waitX(floors[i].x+floors[i].w-21);
     await p.keyboard.press('Space');
     if(target-floors[i].x-floors[i].w+21>139){
       await waitX(floors[i].x+floors[i].w+68);
       await p.keyboard.press('Space');
     }
     await waitX(target-4);
     await p.keyboard.up('d');
     await p.waitForTimeout(1050);
     const [x,y,hud]=await state();
     assert.ok(Math.abs(x-target)<20 && Math.abs(y-f.y+20)<4,hud);
     assert.ok(hud.includes('CHAMAS   '+Math.min(3,i+1)+' / 3'),hud);
   }
   await p.keyboard.press('e');
   await p.waitForTimeout(1200);
   console.log('exit',await state());
 }
 assert.match(await p.locator('body').innerText(),/Kiko encontrou/);
}finally{await b.close()}
