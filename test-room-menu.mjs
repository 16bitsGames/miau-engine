import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const base=process.env.TEST_URL||'http://localhost:7778';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const errors=[];
 async function player(url){
   const p=await b.newPage({viewport:{width:850,height:540},permissions:['clipboard-read','clipboard-write']});
   p.setDefaultTimeout(10000);
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
   await p.addInitScript(()=>{
     const send=WebSocket.prototype.send;
     WebSocket.prototype.send=function(...args){
       if(!this.tracked){
         this.tracked=true;
         this.addEventListener('message',e=>{
           const data=JSON.parse(e.data);
           if(data.type==='snapshot')window.positions=data.players.map(o=>o.position);
         });
       }
       return send.apply(this,args);
     };
   });
   await p.goto(url);
   await p.click('#open-game-exit');
   return p;
 }
 const a=await player(base+'/?exemplo=lumina&jogar=1');
 await a.click('#open-room');
 await a.waitForFunction(()=>document.querySelector('#room-status').textContent.startsWith('1'));
 await a.click('#copy-room');
 const url=await a.evaluate(()=>navigator.clipboard.readText());
 assert.equal(url,a.url());
 const c=await player(url);
 for(const p of [a,c]){
   await p.waitForFunction(()=>document.querySelector('#room-status').textContent.startsWith('2'));
   console.log(await p.locator('#room-status').textContent());
 }
 await a.click('#game-exit-menu form button');
 await a.keyboard.down('d');
 try{await c.waitForFunction(()=>window.positions?.length===2 && window.positions.some(([x])=>x>1.5));}
 finally{await a.keyboard.up('d');}
 console.log('movement OK');
 await a.click('#open-game-exit');
 await c.click('#leave-room');
 assert(!c.url().includes('sala='));
 await c.waitForSelector('#open-room');
 await a.waitForFunction(()=>document.querySelector('#room-status').textContent.startsWith('1'));
 const published=await player(base+'/?jogo=cc000000-7777-4000-8000-000000000001');
 await published.click('#open-room');
 await published.waitForFunction(()=>document.querySelector('#room-status').textContent.startsWith('1'));
 await published.click('#leave-room');
 await published.waitForSelector('#open-room');
 assert.deepEqual(errors,[]);
 console.log('OK');
}finally{await b.close()}
