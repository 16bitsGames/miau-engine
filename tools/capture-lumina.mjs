import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
for(const lang of process.argv.slice(2)){
 const dir='public/tutorial/lumina/'+lang;
 await mkdir(dir,{recursive:true});
 const p=await browser.newPage({viewport:{width:1440,height:920}});
 p.setDefaultTimeout(5500);
 await p.addInitScript(l=>localStorage.setItem('miau-engine.language',l),lang);
 await p.goto((process.env.TEST_URL||'http://localhost:7785')+'/?exemplo=lumina');
 await p.waitForSelector('.player-entry');
 const click=sel=>p.locator(sel).first().click();
 const snap=async (name,sel)=>{
   await p.waitForTimeout(340);
   await p.locator(sel).first().screenshot({path:dir+'/'+name+'.jpg',quality:86,animations:'disabled'});
   console.log(lang,name);
 };
 const modal=async(button,name)=>{
   await click(button);
   await snap(name,'dialog[open]');
   await p.keyboard.press('Escape');
 };
 await modal('#open-scenes','scenes');
 await modal('.player-entry button','player');
 await modal('#open-lighting','light');
 await modal('#open-game-settings','goals');
 await modal('.player-entry button:nth-of-type(2)','collect');
 await click('#terrain-tool');
 await snap('terrain','#viewport');
 await click('#terrain-tool');
 if(lang==='pt-BR')console.log(await p.locator('.object-entry>button:first-child').allTextContents().then(a=>a.slice(39,43)));
 const row=n=>p.locator('.object-entry:not(.player-entry)').nth(n+21);
 const select=async n=>row(n).locator('button').first().click();
 await select(4);
 await modal('#open-dialogue-editor','lua');
 await click('#close-object-inspector');
 await select(5);
 await p.locator('#inventory-pickup-settings').scrollIntoViewIfNeeded();
 await snap('item','#object-inspector');
 await click('#close-object-inspector');
 for(const [n,name] of [[8,'altar'],[2,'portal'],[19,'mill']]){
   await row(n).locator('button.object-events').first().evaluate(b=>b.click());
   await snap(name,'#events-dialog');
   await click('#close-events');
 }
 await click('#open-vector-editor');
 await snap('hud','#vector-editor');
 await click('#show-editor-3d');
 const scene=async i=>{
   await click('#open-scenes');
   await p.selectOption('#project-scenes',{index:i});
   await p.waitForTimeout(360);
 };
 await scene(1);
 await modal('.player-entry button','combat');
 await scene(16);
 await click('#open-vector-editor');
 await snap('menu','#vector-editor');
 await p.close();
}
}finally{await browser.close()}
