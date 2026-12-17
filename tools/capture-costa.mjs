import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
for(const lang of process.argv.slice(2)){
 const dir='public/tutorial/costa/'+lang;
 await mkdir(dir,{recursive:true});
 const p=await browser.newPage({viewport:{width:1440,height:920}});
 p.setDefaultTimeout(14000);
 await p.addInitScript(l=>localStorage.setItem('miau-engine.language',l),lang);
 await p.goto((process.env.TEST_URL||'http://localhost:7785')+'/?exemplo=costa');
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

 await snap('map','#viewport');
 await modal('#open-lighting','light');
 await modal('.player-entry button','player');
 await modal('#open-game-settings','hud');
 await modal('#open-events','events');
 const rows=p.locator('.object-entry:not(.player-entry)>button:first-child');

 for(const [i,name,field] of [[0,'sea'],[1,'spawn'],[2,'manual','vehicle'],[3,'cpu','vehicle'],[6,'road'],[7,'sector','race-gate'],[128,'finish','race-gate']]){
   const button=rows.nth(i);
   await button.click();
   await p.locator(field?'#'+field+'-settings':'#inspect').evaluate(el=>{
     if(el.id==='inspect')el.scrollTop=0;
     else el.scrollIntoView({block:'center'});
   });
   await snap(name,'#object-inspector');
   await click('#close-object-inspector');
 }
 await click('#play');
 await p.waitForTimeout(900);
 await snap('start','#viewport');
 await p.keyboard.press('e');
 await p.waitForTimeout(500);
 await p.keyboard.press('k');
 await snap('race','#viewport');
 await p.close();
}
}finally{await browser.close()}
