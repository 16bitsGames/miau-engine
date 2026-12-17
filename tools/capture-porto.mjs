import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
for(const lang of process.argv.slice(2)){
 const dir='public/tutorial/porto/'+lang;
 await mkdir(dir,{recursive:true});
 const p=await browser.newPage({viewport:{width:1440,height:1060}});
 p.setDefaultTimeout(14000);
 await p.addInitScript(l=>localStorage.setItem('miau-engine.language',l),lang);
 await p.goto((process.env.TEST_URL||'http://localhost:7785')+'/?exemplo=porto');
 await p.waitForSelector('#open-events:enabled');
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

 const rows=p.locator('.object-entry:not(.player-entry):not(.vector-object-list *)>button:first-child');
 const inspect=async(i,name,field)=>{
   await rows.nth(i).click();
   if(field)await p.locator('#'+field+'-settings').evaluate(el=>el.scrollIntoView({block:'center'}));
   else await p.locator('#inspect').evaluate(el=>el.scrollTop=0);
   await snap(name,'#object-inspector');
   await click('#close-object-inspector');
 };
 const script=async(i,key,file)=>{
   if(i==='player')await click('.player-entry button:last-child');
   else {await rows.nth(i).click();await click('#attach-script')}
   await p.waitForFunction(f=>document.querySelector('#script-name').value===f+'.js',file);
   await p.waitForSelector('#script-code .view-line');
   await snap(key,'#script-dialog');
   await click('#script-close');
   if(i!=='player')await click('#close-object-inspector');
 };
 await snap('map','#viewport');
 await inspect(0,'spawn');
 await inspect(126,'cover');
 await modal('#open-lighting','light');
 await modal('.player-entry button','player');
 await inspect(50,'key');
 await inspect(50,'glow','point-light');
 await inspect(50,'spark','particle');
 await script(50,'beacon','Chave');
 await inspect(155,'health','object-health');
 await script(155,'guard','Vigia');
 await inspect(153,'terminal');
 await script('player','round','Operacao');
 await click('#open-vector-editor');
 await snap('hud','#vector-editor');
 await click('#show-editor-3d');
 await modal('#open-game-settings','goals');
 await p.goto((process.env.TEST_URL||'http://localhost:7785')+'/?exemplo=porto&jogar=1');
 await p.waitForSelector('#open-game-exit:visible');
 await p.waitForTimeout(850);
 await snap('solo','#viewport');
 await click('#open-game-exit');
 await snap('arena','#game-exit-menu');
 await p.close();
}
}finally{await browser.close()}
