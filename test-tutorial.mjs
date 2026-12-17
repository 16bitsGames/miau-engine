import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {lessons} from './public/tutorial/lumina.js';
const base=process.env.TEST_URL||'http://localhost:7785';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});
 p.setDefaultTimeout(8500);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/?aprender=1');
 await p.click('.featured-example .tutorial-link');
 await p.waitForSelector('#shot');
 for(const [lang,rows] of Object.entries(lessons)){
   assert.equal(rows.length,30);
   await p.selectOption('[data-language]',lang);
   await p.waitForFunction(l=>document.documentElement.lang===l,lang);
   for(let i=1;i<=29;i++){
     await p.evaluate(n=>location.hash='#'+n,i);
     await p.waitForFunction(n=>document.querySelector('#count').textContent===n+' / 29',i);
     assert.equal(await p.locator('h2').textContent(),rows[i][0]);
     await p.locator('#shot').evaluate(img=>img.decode());
   }
   console.log(lang,await p.locator('h1').textContent());
 }
 await p.setViewportSize({width:390,height:844});
 await p.selectOption('#jump','15');
 await p.waitForSelector('#count:text("15 / 29")');
 await p.selectOption('[data-language]','pt-BR');
 await p.waitForSelector('h2:text("Floresta dos Sussurros")');
 await p.click('#zoom');await p.waitForSelector('dialog[open]');await p.keyboard.press('Escape');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const url=await p.locator('#events').getAttribute('href');
 await p.setViewportSize({width:1440,height:900});
 await p.goto(url);await p.click('#close-events');await p.click('#open-scenes');
 assert.equal(await p.locator('#project-scenes option:checked').textContent(),'Floresta dos Sussurros');
 assert.equal(await p.locator('#project-start-scene option:checked').textContent(),'Abertura');
 assert.deepEqual(errors,[]);
}finally{await b.close()}
