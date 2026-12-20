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
    const packet=JSON.parse(payload);
    if(packet.players)p.altitude=Math.max(...packet.players.map(player=>player.position[1]));
    const state=packet.self?.amber;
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
  async function revision(p,n){
    for(let i=0;i<100&&p.latest?.revision!==n;i++)await p.waitForTimeout(75);
    assert.equal(p.latest?.revision,n);
  }
  const b=await open(link);
  await a.mouse.click(500,282);await a.waitForTimeout(500);
  console.log(await a.locator('#amber').innerText());
  await a.mouse.click(500,282);
  await revision(b,1);
  assert.equal(b.latest.changes[0][1],0);
  await b.mouse.click(500,282);await b.waitForTimeout(500);
  await b.keyboard.press('9');
  await b.mouse.click(500,282,{button:'right'});
  await revision(a,2);
  assert.equal(a.latest.changes[0][1],9);
  const c=await open(link);
  await c.waitForFunction(()=>document.querySelector('#amber .amber-tip').textContent.includes('Clique'));
  assert.deepEqual(c.latest.changes,a.latest.changes);
  assert.equal(c.latest.revision,2);
  await a.mouse.click(500,282,{button:'right'});
  await revision(c,3);
  assert.equal(c.latest.changes[0][1],7);
  async function waitHeight(check){
    for(let i=0;i<100;i++){
      if(check(b.altitude))return;
      await b.waitForTimeout(40);
    }
    throw new Error('Altura recebida: '+b.altitude);
  }
  await a.keyboard.press('f');
  await a.keyboard.down('Space');
  await waitHeight(y=>y>7.25);
  await a.keyboard.up('Space');
  await a.waitForTimeout(400);
  const height=b.altitude;
  await a.waitForTimeout(450);
  assert.equal(b.altitude,height);
  console.log('Altitude e mira',height,await a.locator('.amber-tip').innerText());
  // Aim down at the pillar even if network latency extended the climb.
  const pitch=Math.atan2(height+.615*.73-7,3);
  await a.evaluate(dy=>document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{movementY:dy,bubbles:true})),Math.round((pitch-.32)/.006));
  await a.keyboard.press('8');
  await a.locator('.amber-tip').getByText(/Botão direito para colocar Lanterna/).waitFor();
  await a.mouse.click(500,282,{button:'right'});

  await revision(c,4);
  assert.equal(c.latest.changes[0][1],8);
  await a.keyboard.down('c');
  await waitHeight(y=>y<height-.2);
  await a.keyboard.up('c');
  await a.keyboard.press('f');
  await waitHeight(y=>y<6.63);
  console.log('Voo, altura remota, construção no ar e pouso OK');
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
  assert.equal(await page.locator('#amber button b').filter({hasText:'∞'}).count(),9);
  await page.keyboard.press('9');
  await page.keyboard.press('v');
  const tip=page.locator('#amber .amber-tip');
  await tip.getByText(/Voltar/).waitFor();
  const start=await tip.innerText();
  await page.keyboard.down('d');
  await page.waitForFunction(text=>document.querySelector('.amber-tip').textContent!==text,start);
  await page.keyboard.up('d');
  await page.mouse.move(640,360);await page.mouse.wheel(0,-120);
  await tip.getByText(/111%/).waitFor();
  await page.keyboard.press('v');
  await page.click('#play');
  await page.locator('#amber').waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('Sala, mineração, construção e entrada tardia OK');
}finally{await browser.close()}
