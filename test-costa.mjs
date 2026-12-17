import {chromium} from 'playwright-core';
import {coastExample} from './public/examples/costa.js';
import assert from 'node:assert/strict';
const base=process.env.TEST_URL||'http://localhost:7785';
const demo=coastExample(()=>crypto.randomUUID());
const res=await fetch(base+'/api/project-files/export',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(demo)});
assert.equal(res.status,200);
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1024,height:576}});
 p.on('pageerror',e=>console.log(e.message));
 p.setDefaultTimeout(9000);
 // Only the test driver reads telemetry. All steering uses keyboard events.
 await p.route('**/circuit.js*',async route=>{
   const response=await route.fetch();
   const body=(await response.text()).replace('return {x,z,yaw,speed};', `
      const target=track.sample(track.nearest(x,z).s+9);
      const delta=Math.atan2(target.x-x,target.z-z)-yaw;
      window.pilot={angle:Math.atan2(Math.sin(delta),Math.cos(delta)),speed,yaw,z};
      return {x,z,yaw,speed};`);
   await route.fulfill({response,body});
 });
 await p.goto(base+'/?exemplo=costa&jogar=1');
 const show=async n=>{
   console.log(n,(await p.locator('body').innerText()).slice(-320));
   if(process.env.COVER)await p.screenshot({path:process.env.COVER+n+'.png'});
 };
 await p.waitForTimeout(2400);
 await show(0);
 await p.keyboard.press('e');
 await p.waitForTimeout(900);
 await show(1);
 await p.keyboard.press('k');
 await p.keyboard.down('w');
 await p.waitForTimeout(3050);
 let key='';
 async function drive(){
   const {angle:x,speed}=await p.evaluate(()=>window.pilot??{angle:0,speed:0});
   if(speed>20)await p.keyboard.up('w');else await p.keyboard.down('w');
   const next=x>.09?'a':x<-.09?'d':'';
   if(next!==key){
     if(key)await p.keyboard.up(key);
     key=next;
     if(key)await p.keyboard.down(key);
   }
   await p.waitForTimeout(25);
 }
 for(let j=0;j<32;j++)await drive();
 await show(2);
 if(!process.env.SHORT){
   const until=Date.now()+95000;
   while(!await p.locator('#race-ready').isVisible() && Date.now()<until)await drive();
   await show(3);
   assert.equal(await p.locator('#race-board-rows tr').count(),4);
   for(const time of await p.locator('#race-board-rows tr td:nth-child(3)').allTextContents())assert.match(time,/s$/);
   await p.keyboard.up('w');
   await p.keyboard.press('k');
   await p.locator('#interaction').waitFor({state:'visible'});
 }
}finally{await b.close()}
