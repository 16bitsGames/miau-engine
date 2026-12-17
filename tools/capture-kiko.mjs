import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
for(const lang of process.argv.slice(2)){
 const dir='public/tutorial/kiko/'+lang;
 await mkdir(dir,{recursive:true});
 const p=await browser.newPage({viewport:{width:1440,height:1330}});
 p.setDefaultTimeout(14000);
 await p.addInitScript(l=>localStorage.setItem('miau-engine.language',l),lang);
 await p.goto((process.env.TEST_URL||'http://localhost:7785')+'/?exemplo=kiko');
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

 const select=async(name)=>{
   await p.locator('.vector-object-list button.row[title="'+name+'"]').last().evaluate(b=>b.click());
   await p.waitForSelector('#vector-inspect:visible');
 };
 const field=async(name,key,prop)=>{
   await select(name);
   await p.locator('#vector-inspect [data-field="'+prop+'"]').evaluate(el=>el.scrollIntoView({block:'center'}));
   await snap(key,'#object-inspector');
   await click('#close-object-inspector');
 };
 const timeline=async(name,key)=>{
   await select(name);
   await click('#close-object-inspector');
   await click('#vector-animation-mode');
   await snap(key,'#vector-editor');
   await click('#vector-animation-mode');
 };
 const events=async(name,key)=>{
   await select(name);
   await click('#vector-object-events');
   await p.setViewportSize({width:1440,height:2200});
   await snap(key,'#events-dialog');
   await p.setViewportSize({width:1440,height:1330});
   await click('#close-events');
 };
 await p.selectOption('#vector-layer','world');
 await snap('world','#vector-editor');
 await modal('#open-scenes','scenes');
 await field('Lua','moon','fill');
 await field('Piso','floor','collision');
 await field('Partida','spawn','spawn');
 await field('Rio dos sonhos','water','touchDamage');
 await modal('.player-entry button','player');
 await select('Orelhas');
 await click('#close-object-inspector');
 await snap('fox','#vector-editor');
 await timeline('Cauda','run');
 await field('Recolher chama','flame','channel');
 await timeline('Chama 1','wind');
 await events('Recolher chama','collect');
 await field('Progresso','hud','text');
 await events('Atravessar','portal');
 for(const [i,key] of [[1,'lake'],[2,'summit']]){
   await p.goto((process.env.TEST_URL||'http://localhost:7785')+'/?exemplo=kiko&capitulo='+i);
   await p.waitForSelector('#open-events:enabled');
   await p.selectOption('#vector-layer','world');
   await snap(key,'#vector-editor');
 }
 await events('Atravessar','end');
 await p.close();
}
}finally{await browser.close()}
