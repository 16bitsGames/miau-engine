import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base=process.env.TEST_URL||'http://localhost:7777';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[];
async function open(url){
  const p=await browser.newPage({viewport:{width:1000,height:564}});
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>{console.log(e.stack.slice(0,350));errors.push(e)});
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const state=JSON.parse(payload).self?.amber;
    if(state){p.latest=state;console.log(state.revision,state.changes)}
  }));
  await p.goto(url);
  await p.locator('#amber').waitFor();
  return p;
}
try{
  const a=await open(base+'/?exemplo=ambar&jogar=1&arena=1');
  const link=await a.inputValue('#room-url');
  await a.keyboard.press('Escape');
  await a.waitForTimeout(800);
  if(process.env.COVER){
    await a.keyboard.press('v');await a.waitForTimeout(450);
    await a.exposeFunction('capture',async()=>(await a.screenshot()).toString('base64'));
    const css=await a.addStyleTag({content:'body *:not(:has(canvas)):not(canvas){visibility:hidden!important}'});
    const data=await a.evaluate(async()=>{
      const img=new Image();img.src='data:image/png;base64,'+await window.capture();
      await img.decode();const c=document.createElement('canvas');c.width=760;c.height=430;c.getContext('2d').drawImage(img,0,0,760,430);return c.toDataURL('image/webp',.94);
    });
    fs.writeFileSync('public/examples/ambar.webp',Buffer.from(data.split(',')[1],'base64'));
    await css.evaluate(el=>el.remove());await a.keyboard.press('v');
  }
  const b=await open(link);
  await a.mouse.click(500,282);await a.waitForTimeout(500);
  console.log(await a.locator('#amber').innerText());
  await a.mouse.click(500,282);
  await b.waitForFunction(()=>document.querySelector('#amber button b').textContent==='1 · 1');
  assert.deepEqual(a.latest.stock,b.latest.stock);
  await b.mouse.click(500,282);await b.waitForTimeout(500);
  await b.mouse.click(500,282,{button:'right'});
  await a.waitForFunction(()=>document.querySelector('#amber button b').textContent==='1 · 0');
  assert.equal(a.latest.revision,2);
  const c=await open(link);
  await c.waitForFunction(()=>document.querySelector('#amber .amber-tip').textContent.includes('Clique'));
  assert.deepEqual(c.latest.stock,a.latest.stock);
  assert.equal(c.latest.revision,2);
  await a.close();await b.close();await c.close();
  const page=await browser.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e));
  await page.goto(base+'/?aprender=1');
  await page.click('[data-filter="explore"]');
  const card=page.locator('a[href="/?exemplo=ambar"]');
  await card.scrollIntoViewIfNeeded();
  await card.locator('img').evaluate(i=>i.decode());
  await card.click();
  await page.click('#play:enabled');
  await page.locator('#amber').waitFor();
  await page.keyboard.press('7');
  await page.keyboard.press('f');
  await page.keyboard.press('v');
  await page.locator('#amber .amber-tip').getByText(/Voltar/).waitFor();
  await page.keyboard.press('v');
  await page.click('#play');
  await page.locator('#amber').waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('Sala, mineração, construção e entrada tardia OK');
}finally{await browser.close()}
