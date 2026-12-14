import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {vaultId} from './public/examples/cofre.js';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage();
const origin='http://127.0.0.1:7777/';
page.setDefaultTimeout(10000);
const leaks=[];
page.on('console',message=>{if(message.text()==='EDITOR_VISIBLE')leaks.push(page.url())});
try{
  await page.addInitScript(()=>{
    function watch(){
      for(const selector of ['#publish','#show-editor-3d','#open-scripts','#objects']){
        if(document.querySelector(selector)?.checkVisibility({visibilityProperty:true}))console.warn('EDITOR_VISIBLE');
      }
      requestAnimationFrame(watch);
    }
    requestAnimationFrame(watch);
  });
  await page.route('**/main.js*',async route=>{await new Promise(r=>setTimeout(r,550));await route.continue()});
  await page.route('**/api/publications/*',route=>route.fulfill({json:{id:vaultId}}));
  await page.route('**/api/worlds/'+vaultId,async route=>{await new Promise(r=>setTimeout(r,600));await route.continue()});
  await page.goto(origin+'?projeto='+vaultId,{waitUntil:'commit'});
  await page.waitForSelector('#game-loading');
  await page.waitForURL('**/?jogo=*',{waitUntil:'commit'});
  await page.waitForSelector('#game-loading');
  await page.waitForSelector('body.published-play #viewport canvas');
  await page.waitForSelector('#game-loading',{state:'hidden'});
  await page.waitForTimeout(250);
  await page.goto(origin+'?jogo=invalid');
  await page.waitForSelector('#game-loading a');
  assert.deepEqual(leaks,[]);
  console.log('Loading, redirect, first game frame and invalid link OK');
}finally{await browser.close()}
