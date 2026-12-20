import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tennisExample} from './public/tennis.js';
const base=process.env.TEST_URL||'http://localhost:7777';
const res=await fetch(base+'/api/project-files/export',{method:'POST',headers:{'content-type':'application/json',Origin:base},body:JSON.stringify(tennisExample(()=>crypto.randomUUID()))});
if(!res.ok)console.log((await res.text()).slice(0,300));
assert.ok(res.ok);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[];
async function open(url){
  const p=await browser.newPage({viewport:{width:1000,height:564}});
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>{if(!errors.length)console.log(e.stack.slice(0,400));errors.push(e)});
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const t=JSON.parse(payload).self?.tennis;
    if(t){p.match=t;p.max=Math.max(p.max||0,t.state.rally)}
  }));
  await p.goto(url);
  await p.locator('#coral').waitFor();
  return p;
}
try{
  const solo=await open(base+'/?exemplo=tenis&jogar=1');
  await solo.waitForTimeout(600);
  if(process.env.COVER){

    await solo.exposeFunction('capture',async()=>(await solo.screenshot()).toString('base64'));
    const css=await solo.addStyleTag({content:'#coral,#open-game-exit{visibility:hidden!important}'});
    const data=await solo.evaluate(async()=>{
      const img=new Image();img.src='data:image/png;base64,'+await window.capture();
      await img.decode();const c=document.createElement('canvas');c.width=760;c.height=430;c.getContext('2d').drawImage(img,0,0,760,430);return c.toDataURL('image/webp',.95);
    });
    fs.writeFileSync('public/examples/tenis.webp',Buffer.from(data.split(',')[1],'base64'));
    await css.evaluate(el=>el.remove());
  }
  await solo.keyboard.press('Space');
  await solo.locator('#coral .info').getByText(/Aproxime/).waitFor();
  console.log('CPU devolveu o saque');
  await solo.close();
  const a=await open(base+'/?exemplo=tenis&jogar=1&arena=1');
  const link=await a.inputValue('#room-url');
  await a.keyboard.press('Escape');
  await a.locator('#coral .info').getByText(/Aguardando/).waitFor();
  const b=await open(link);
  await a.locator('#coral .info').getByText(/Seu saque/).waitFor();
  await b.locator('#coral .info').getByText(/vai sacar/).waitFor();
  assert.equal(a.match.seat,0);assert.equal(b.match.seat,1);
  await b.keyboard.down('Space');await a.keyboard.press('Space');
  await a.locator('#coral .info').getByText(/Aproxime/).waitFor();
  await b.keyboard.up('Space');
  await a.locator('#coral .info').getByText(/Segundo quique/).waitFor();
  assert.ok(a.max>=2&&b.max>=2);
  await b.locator('#coral .info').getByText(/Segundo quique/).waitFor();
  assert.deepEqual(a.match.state.points,b.match.state.points);
  console.log('Partida online',a.match.state.points);
  const third=await open(link);
  await third.locator('#coral .info').getByText(/Sala cheia/).waitFor();
  await third.close();await b.close();
  await a.locator('#coral .info').getByText(/Aguardando/).waitFor();
  const rejoin=await open(link);
  await rejoin.locator('#coral .info').getByText(/vai sacar/).waitFor();
  assert.equal(rejoin.match.seat,1);
  assert.deepEqual(rejoin.match.state.points,[0,1]);
  await rejoin.close();await a.close();
  const learn=await browser.newPage();
  learn.setDefaultTimeout(11000);
  learn.on('pageerror',e=>errors.push(e));
  await learn.goto(base+'/?aprender=1');await learn.click('[data-filter="sports"]');
  const card=learn.locator('a[href="/?exemplo=tenis"]');
  await card.locator('img').evaluate(img=>img.decode());
  await card.click();await learn.click('#play:enabled');
  await learn.locator('#coral').waitFor();await learn.click('#play');
  await learn.locator('#coral').waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('Limite, reconexão e editor OK');
}finally{await browser.close()}
