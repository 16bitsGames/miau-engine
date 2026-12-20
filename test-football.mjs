import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {footballExample} from './public/football.js';
const base=process.env.TEST_URL||'http://localhost:7777';
const res=await fetch(base+'/api/project-files/export',{method:'POST',headers:{'content-type':'application/json',Origin:base},body:JSON.stringify(footballExample(()=>crypto.randomUUID()))});
if(!res.ok)console.log((await res.text()).slice(0,300));
assert.ok(res.ok);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[];
async function open(url){
  const p=await browser.newPage({viewport:{width:1000,height:564}});
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>{if(!errors.length)console.log(e.stack.slice(0,400));errors.push(e)});
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const t=JSON.parse(payload).self?.football;
    if(t){p.match=t}
  }));
  await p.goto(url);
  await p.locator('#horizon').waitFor();
  return p;
}
try{
  const solo=await open(base+'/?exemplo=futebol&jogar=1');
  await solo.waitForTimeout(600);
  if(process.env.COVER){


    await solo.exposeFunction('capture',async()=>(await solo.screenshot()).toString('base64'));
    const css=await solo.addStyleTag({content:'#horizon,#open-game-exit{visibility:hidden!important}'});
    const data=await solo.evaluate(async()=>{
      const img=new Image();img.src='data:image/png;base64,'+await window.capture();
      await img.decode();const c=document.createElement('canvas');c.width=760;c.height=430;c.getContext('2d').drawImage(img,0,0,760,430);return c.toDataURL('image/webp',.95);
    });
    fs.writeFileSync('public/examples/futebol.webp',Buffer.from(data.split(',')[1],'base64'));
    await css.evaluate(el=>el.remove());
  }

  await solo.locator('#horizon .banner').waitFor({state:'hidden'});
  await solo.keyboard.press('e');
  await solo.waitForTimeout(650);
  console.log('CPU',await solo.locator('#horizon').innerText());
  await solo.close();
  const a=await open(base+'/?exemplo=futebol&jogar=1&arena=1');
  const link=await a.inputValue('#room-url');
  await a.keyboard.press('Escape');
  await a.locator('#horizon .banner').getByText(/Aguardando/).waitFor();
  const b=await open(link);
  async function waitFor(p,test){
    for(let i=0;i<180;i++){if(p.match&&test(p.match.state))return;await p.waitForTimeout(50)}
    throw new Error(JSON.stringify(p.match).slice(0,400));
  }
  await waitFor(b,s=>s.phase==='play');
  assert.equal(a.match.seat,0);assert.equal(b.match.seat,1);
  assert.equal(a.match.state.players.length,10);
  await a.keyboard.press('e');
  await waitFor(b,s=>s.serial>0&&s.owner>=0&&s.owner<4);
  console.log('Passe recebido',b.match.state.owner);
  await b.keyboard.press('q');
  await waitFor(a,s=>s.active[1]!==9);
  await a.keyboard.down('d');
  await waitFor(b,s=>s.players[s.active[0]].dx>.9);
  await a.keyboard.up('d');await a.keyboard.press('Space');
  await waitFor(b,s=>s.serial>=2);
  console.log('Chute, controle, troca OK');
  const third=await open(link);
  await third.locator('#horizon .banner').getByText(/Sala cheia/).waitFor();
  await third.close();await b.close();
  await a.locator('#horizon .banner').getByText(/Aguardando/).waitFor();
  const time=a.match.state.left;
  await a.waitForTimeout(450);
  const c=await open(link);
  await waitFor(c,s=>s.serial>=2);
  assert.equal(c.match.seat,1);assert.ok(time-c.match.state.left<1);
  await a.close();await c.close();
  const learn=await browser.newPage();
  learn.setDefaultTimeout(11000);
  learn.on('pageerror',e=>errors.push(e));
  await learn.goto(base+'/?aprender=1');await learn.click('[data-filter="sports"]');
  const card=learn.locator('a[href="/?exemplo=futebol"]');
  await card.locator('img').evaluate(img=>img.decode());
  await card.click();await learn.click('#play:enabled');
  await learn.locator('#horizon').waitFor();await learn.click('#play');
  await learn.locator('#horizon').waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('Limite, reconexão e editor OK');
}finally{await browser.close()}
