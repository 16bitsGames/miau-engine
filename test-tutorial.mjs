import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const game=['porto','kiko','costa'].find(id=>process.argv.includes('--'+id))||'lumina';
const {lessons,shots,scripts}=await import('./public/tutorial/'+game+'.js');
const size={porto:17,kiko:17,costa:14,lumina:29}[game];
const jump={porto:13,kiko:17,costa:12,lumina:15}[game];
const base=process.env.TEST_URL||'http://localhost:7785';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});
 p.setDefaultTimeout(8500);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/?aprender=1');
 await p.click('a.tutorial-link[href="/'+game+'.html"]');
 await p.waitForSelector('#shot');
 for(const [lang,rows] of Object.entries(lessons)){
   assert.equal(shots.length,size);
   assert.equal(rows.length,shots.length+1);
   await p.selectOption('[data-language]',lang);
   await p.waitForFunction(l=>document.documentElement.lang===l,lang);
   for(let i=1;i<=shots.length;i++){
     await p.evaluate(n=>location.hash='#'+n,i);
     await p.waitForFunction(([n,total])=>document.querySelector('#count').textContent===n+' / '+total,[i,shots.length]);
     assert.equal(await p.locator('h2').textContent(),rows[i][0]);
     await p.locator('#shot').evaluate(img=>img.decode());
   }
   console.log(lang,await p.locator('h1').textContent());
 }
 assert.equal(await p.locator('#next').getAttribute('href'),'/?exemplo='+game+'&jogar=1');
 await p.setViewportSize({width:390,height:844});
 await p.selectOption('#jump',String(jump));
 await p.waitForSelector('#count:text("'+jump+' / '+size+'")');
 await p.selectOption('[data-language]','pt-BR');
 await p.waitForFunction(title=>document.querySelector('h2').textContent===title,lessons['pt-BR'][jump][0]);
 await p.click('#zoom');await p.waitForSelector('dialog[open]');await p.keyboard.press('Escape');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const url=await p.locator('#events').getAttribute('href');
 await p.setViewportSize({width:1440,height:900});
 if(game==='porto'){
   for(const [step,{name,code}] of Object.entries(scripts)){
     await p.goto(base+'/porto.html#'+(Number(step)+1));
     await p.click('#source summary');
     assert.equal(await p.textContent('#source pre'),code);
     await p.goto(await p.locator('#events').getAttribute('href'));
     await p.waitForSelector('#script-dialog[open]');
     assert.equal(await p.inputValue('#script-name'),name);
     assert.ok(await p.isChecked('#script-attach'));
   }
 }else{
   await p.goto(url);await p.click('#close-events');
 }
 if(game==='kiko'){
   await p.click('#open-scenes');
   assert.equal(await p.locator('#project-scenes option:checked').textContent(),'Cume das Orquídeas');
   for(const [step,name] of [[12,'Recolher chama'],[14,'Atravessar']]){
     await p.goto(base+'/kiko.html#'+step);
     await p.waitForSelector('#events:visible');
     await p.goto(await p.locator('#events').getAttribute('href'));
     await p.waitForSelector('#events-dialog[open]');
     assert.ok((await p.locator('#events-dialog').innerText()).includes(name));
   }
 }else if(game==='costa'){
   assert.match(await p.inputValue('#title'),/Costa Veloz/);
 }else if(game==='lumina'){
   await p.click('#open-scenes');
   assert.equal(await p.locator('#project-scenes option:checked').textContent(),'Floresta dos Sussurros');
   assert.equal(await p.locator('#project-start-scene option:checked').textContent(),'Abertura');
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
