import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const base=process.env.TEST_URL||'http://localhost:7780';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[];
async function player(url){
 const p=await browser.newPage({viewport:{width:640,height:380}});
 p.setDefaultTimeout(15000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
   const packet=JSON.parse(payload);
   if(packet.self)p.last=packet;
 }));
 await p.goto(url);
 return p;
}
async function phase(p,expected,timeout=15000){
 try{await p.waitForFunction(value=>document.querySelector('#duel-status').dataset.phase===value,expected,{timeout});}
 catch(e){console.log(p.last?.self?.duel,await p.locator('#duel-status').textContent());throw e}
}
try{
 const a=await player(base+'/?exemplo=porto&jogar=1');
 await a.click('#open-game-exit');
 await a.click('#open-room');
 await a.waitForURL(/sala=/);
 await phase(a,'waiting');
 const link=await a.inputValue('#room-url');
 assert.equal(link,a.url());
 await a.click('#game-exit-menu form button');
 const [b,c]=await Promise.all([player(link),player(link)]);
 await phase(a,'active');
 const target=b.last.self.duel.number===1?b:c;
 const third=target===b?c:b;
 console.log('start',a.last.players.map(p=>p.position));
 assert.equal(a.last.self.duel.alive,3);
 assert.equal(new Set(a.last.players.map(p=>p.position.join())).size,3);
 await a.keyboard.down('f');
 try{await target.waitForFunction(()=>document.querySelector('#duel-status strong').textContent==='Eliminado',null,{timeout:8000});}
 finally{await a.keyboard.up('f');console.log('after shots',target.last.self.health,a.last.self.progress.ammo,a.last.players.map(p=>p.position))}
 await target.keyboard.press('r');
 await target.waitForTimeout(1800);
 assert.equal(target.last.self.health,0);
 assert.equal(a.last.self.duel.phase,'active');
 await third.close();
 await phase(a,'finished');
 assert.equal(a.last.self.duel.winner,a.last.self.duel.number);
 assert.equal(a.last.self.duel.victories,1);
 console.log('victory',a.last.self.duel);
 await phase(a,'countdown');
 await phase(target,'countdown');
 assert.equal(target.last.self.health,100);
 assert.equal(a.last.self.progress.ammo,30);
 assert.equal(a.last.self.duel.round,2);
 assert.deepEqual(errors,[]);
 console.log('next round OK');
 await phase(a,'active');
 const late=await player(link);
 await phase(late,'active');
 assert.equal(late.last.self.duel.late,true);
 assert.equal(late.last.self.duel.alive,2);
 await target.keyboard.down('f');
 try{await phase(a,'finished',8500);}
 finally{await target.keyboard.up('f');}
 assert.equal(a.last.self.health,0);
 assert.equal(a.last.self.duel.winner,target.last.self.duel.number);
 console.log('late join and last survivor OK');
}finally{await browser.close()}
