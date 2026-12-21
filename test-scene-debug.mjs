import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1440,height:850}});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 p.setDefaultTimeout(10000);
 await p.route('**/main.js*',async route=>{
   const res=await route.fetch();
   await route.fulfill({response:res,body:await res.text()+'\nwindow.inspectGame=()=>[...avatar.position.toArray(),avatar.rotation.y,health,playerProgress.ammo];'});
 });
 for(const demo of ['estacao','farol-2d']){
   await p.goto('http://localhost:7777/?exemplo='+demo);
   if(demo==='estacao'){
     await p.waitForSelector('#release-news');
     await p.click('#release-news .primary');
     await p.reload();
     await p.waitForSelector('#play:enabled');
     await p.waitForTimeout(300);
     assert.ok(await p.locator('#release-news').isHidden());
   }
   await p.click('#play');
   await p.click('#debug-scene');
   const panel=p.locator('#debug-view canvas');
   await panel.waitFor();
   await p.waitForTimeout(600);
   const main=await p.locator('#viewport').boundingBox(),side=await panel.boundingBox();
   console.log(demo,main,side);
   assert.ok(side.x>=main.x+main.width && side.width>500 && side.height>300);
   const before=await p.evaluate(()=>window.inspectGame());
   const start=await p.locator('#debug-view').screenshot();
   await p.mouse.move(side.x+150,side.y+200);await p.mouse.down();await p.mouse.move(side.x+260,side.y+215);await p.mouse.up();
   await p.keyboard.down('w');await p.waitForTimeout(520);await p.keyboard.up('w');
   const after=await p.evaluate(()=>window.inspectGame());
   assert.deepEqual(after,before);
   assert.ok(!(await p.locator('#debug-view').screenshot()).equals(start));
   await p.keyboard.press('Escape');
   await p.keyboard.down('d');await p.waitForTimeout(400);await p.keyboard.up('d');
   assert.notDeepEqual((await p.evaluate(()=>window.inspectGame())).slice(0,3),after.slice(0,3));
   await p.click('#debug-view [data-close]');
   assert.ok((await p.locator('#viewport').boundingBox()).width>main.width*1.8);
   await p.click('#play');
   await p.click('#show-scene-preview');
   await p.click('#debug-scene');
   await panel.waitFor();
   await p.click('#debug-scene');
   assert.ok(await panel.isHidden());
   await p.keyboard.press('F8');await panel.waitFor();
   await p.keyboard.press('F8');assert.ok(await panel.isHidden());
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
