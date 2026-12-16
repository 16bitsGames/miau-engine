import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {attachRooms} from './rooms.js';

const target=crypto.randomUUID();
const set=(property,value)=>({action:'changeProperty',target,property,value});
const hit={event:'receiveHit',interval:1,chance:100,eventId:1,actions:[
  ...['x','y','z','rotation'].map(property=>({action:'readProperty',target,property,name:property})),
  set('scale',1.1),set('component.pursue',false)
]};
const draft={id:crypto.randomUUID(),title:'Pursuit regression',
  playerSettings:{health:100,weapon:null,camera:'elevated',meleeAssist:true,punchRange:2},
  objects:[{id:target,name:'Chaser',assetId:'crate',behavior:'decor',x:6,y:0,z:0,rotation:0,scale:1,
    eventRules:[hit],components:{health:{health:100,damage:{},hide:true},pursue:{speed:4,stopDistance:1.5}}}],
  playerRules:[{event:'jump',interval:1,chance:100,eventId:2,actions:[set('component.pursue',true)]}]};

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const p=await browser.newPage();
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.route('**/main.js*',async route=>{
    const res=await route.fetch();
    await route.fulfill({response:res,body:await res.text()+`
      window.sample=()=>{
        const m=meshes.get('${target}');
        const pose=[...m.position.toArray(),T.MathUtils.radToDeg(m.rotation.y)];
        return {pose,active:activeChaserIds.has('${target}'),saved:[...encounters.variables.values()],
          authored:currentSceneData(true).objects[0].x,hp:objectHealthStates.get('${target}')};
      };`});
  });
  const base='http://localhost:7777/';
  await p.goto(base);
  await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),draft);
  await p.goto(base+'?rascunho='+draft.id);
  await p.waitForFunction(()=>document.querySelector('#title').value==='Pursuit regression');
  await p.click('#play');
  await p.waitForFunction(()=>window.sample().pose[0]<1.6);
  await p.keyboard.press('f');
  await p.waitForFunction(()=>!window.sample().active && window.sample().hp<100);
  const stopped=await p.evaluate(()=>window.sample());
  assert.deepEqual(stopped.pose,stopped.saved);
  assert.equal(stopped.authored,6);
  assert.ok(stopped.pose[0]<1.6 && Math.abs(stopped.pose[3])>5);
  await p.keyboard.press('Space');
  await p.waitForFunction(()=>window.sample().active);
  assert.ok((await p.evaluate(()=>window.sample())).pose[0]<1.7);
  await p.keyboard.press('r');
  await p.waitForFunction(()=>window.sample().pose[0]>5);
  await p.click('#play');
  assert.deepEqual((await p.evaluate(()=>window.sample())).pose,[6,0,0,0]);
  assert.deepEqual(errors,[]);
  console.log('Solo OK',stopped);
}finally{await browser.close()}

const server=createServer();
const rooms=attachRooms(server,async()=>draft);
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url='ws://127.0.0.1:'+server.address().port+'/api/rooms?world='+crypto.randomUUID()+'&room='+crypto.randomUUID();
const clients=[new WebSocket(url),new WebSocket(url)];
const state={position:[0,.62,0],yaw:0,pose:{stride:0,crouch:0,airborne:false,rise:0,death:0,halfHeight:.62,lift:0,lean:0},
  appearance:{skin:'#ffffff',hairColor:'#ffffff',shirt:'#ffffff',pants:'#ffffff',shoes:'#ffffff',hair:'none',accessory:'none'}};
async function waitBoth(check){
  for(let i=0;i<120;i++){
    if(clients.every(c=>c.last&&check(c.last)))return;
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  assert.fail(JSON.stringify(clients.map(c=>[c.last?.actors,c.last?.world.properties])));
}
try{
  await Promise.all(clients.map(async c=>{
    c.on('message',raw=>{
      const packet=JSON.parse(raw);
      if(packet.type==='snapshot')c.last=packet;
    });
    await once(c,'open');
    c.send(JSON.stringify(state));
  }));
  await waitBoth(s=>s.actors[0]?.position[0]<=1.51);
  clients[0].send(JSON.stringify({type:'playerPunch',direction:[1,0,0]}));
  await waitBoth(s=>!s.actors.length&&s.world.properties.some(a=>a.property==='component.pursue'&&!a.value));
  for(const c of clients){
    const values=Object.fromEntries(c.last.world.properties.map(a=>[a.property,a.value]));
    assert.ok(Math.abs(values.x-1.5)<.01);
    assert.equal(values.rotation,-90);
  }
  clients[0].send(JSON.stringify({...state,pose:{...state.pose,airborne:true,rise:1}}));
  await waitBoth(s=>s.actors[0]?.position[0]<=1.51);
  console.log('Multiplayer OK');
}finally{rooms.stop();server.close()}
