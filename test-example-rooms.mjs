import WebSocket from 'ws';
import assert from 'node:assert/strict';
import {exampleWorld} from './public/example-rooms.js';
import {exampleProject} from './example-worlds.js';
const base=process.env.TEST_URL||'http://localhost:7778';
for(const key of ['lumina','graph','farol-2d','estacao','estacao-desarmado','quarentena','vale','corrida','cidade','arena','plataforma','travessia','cofre','sinuca','ambar','tenis','futebol','basquete']){
 const world=exampleWorld(key);
 const demo=await exampleProject(world);
 const url=base.replace('http','ws')+'/api/rooms?world='+world+'&room='+crypto.randomUUID();
 const message=await new Promise((resolve,reject)=>{
   const ws=new WebSocket(url,{origin:base,handshakeTimeout:4000});
   ws.on('message',raw=>{resolve(JSON.parse(raw));ws.close()});
   ws.on('error',reject);
 }).catch(e=>({error:e.message}));
 console.log(key,message.type??message.error);
 if(message.type!=='welcome')process.exitCode=1;
 else assert.equal(message.scene,key==='lumina'?'initial':demo.startScene??'initial');
}
