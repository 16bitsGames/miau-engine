import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const base=process.env.TEST_URL||'http://localhost:7777';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[];
async function open(url){
  const p=await browser.newPage({viewport:{width:960,height:540}});
  p.on('pageerror',e=>{errors.push(e);console.log(e.stack.slice(0,400))});
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const pool=JSON.parse(payload).self?.pool;
    if(pool)p.last=pool;
  }));
  p.setDefaultTimeout(16000);
  await p.goto(url);
  p.panel=p.locator('#pool');
  await p.panel.waitFor();
  return p;
}
try{
  const a=await open(base+'/?exemplo=sinuca&jogar=1');
  await a.click('#open-game-exit');await a.click('#open-room');
  const link=await a.inputValue('#room-url');
  await a.keyboard.press('Escape');
  await a.panel.getByText(/Aguardando/).waitFor();
  const b=await open(link);
  await b.panel.getByText(/Vez do jogador/).waitFor();
  assert.equal(a.last.seat,0);assert.equal(b.last.seat,1);
  const third=await open(link);
  await third.panel.getByText(/Sala cheia/).waitFor();
  await third.close();
  await b.keyboard.press('e');assert.equal(await b.panel.locator('input').count(),0);
  await a.keyboard.press('e');await a.panel.locator('input').waitFor();
  await a.keyboard.press('Space');
  for(const p of [a,b])await p.panel.getByText(/movimento/).waitFor();
  for(const p of [a,b])await p.panel.getByText(/movimento/).waitFor({state:'hidden',timeout:30000});
  assert.deepEqual(a.last.balls,b.last.balls);
  console.log('Saída OK',a.last.message);
  await a.keyboard.down('w');
  await a.panel.getByText(/Mirar na branca/).waitFor();
  await a.keyboard.up('w');await a.keyboard.press('e');
  await a.panel.locator('select').first().selectOption('1');
  await a.panel.locator('input').fill('1');await a.panel.getByText(/Tacada/).click();
  await b.panel.getByText(/Confirmar/).waitFor();
  assert.equal(b.last.turn,1);
  await b.keyboard.press('e');await b.panel.locator('input').waitFor();
  await b.panel.locator('select').first().selectOption('1');
  await b.panel.locator('input').fill('1');await b.panel.getByText(/Tacada/).click();
  await a.panel.getByText(/Confirmar/).waitFor();
  const saved=a.last.balls;
  await b.close();await a.panel.getByText(/Aguardando/).waitFor();
  const c=await open(link);
  await c.panel.getByText(/Vez do jogador/).waitFor();
  assert.deepEqual(c.last.balls,saved);
  await c.close();await a.close();
  const host=await open(base+'/?exemplo=sinuca&jogar=1&arena=1');
  await host.locator('#room-url').waitFor();
  assert.match(await host.inputValue('#room-url'),/sala=/);
  await host.click('#leave-room');
  await host.panel.getByText(/Caminhar/).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Turnos, faltas e reentrada OK');
} catch(e){
  for(const p of browser.contexts().flatMap(c=>c.pages()))console.log(await p.locator('#pool').allInnerTexts(),await p.locator('#room-status').allInnerTexts());
  throw e;
} finally{await browser.close()}
