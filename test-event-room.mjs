import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import assert from 'node:assert/strict';
import {attachRooms} from './rooms.js';
const rule=(event,eventId,action)=>({event,eventId,interval:1,chance:100,actions:[action]});
const chain=eventId=>({action:'chainEvent',eventId,delay:.15});
const world={objects:[],sceneRules:[
  rule('manual',1,chain(2)),rule('manual',2,{action:'showMessage',text:'global'}),
  rule('manual',4,{action:'showMessage',text:'individual'})],
  playerRules:[rule('jump',3,chain(4)),{...rule('statusEnter',5,{action:'showMessage',text:'air'}),statusWatch:{target:'player',status:'jumping'}}],
  scripts:[{name:'Teste.js',bindings:[{target:'player',values:{}}],code:`export default class Teste extends Component {
    static sync={fim:false}
    start(){if(Network.isServer && CharacterStatus.BeingChased==="beingChased")Events.run(1)}
    OnEventComplete(nome){if(nome==='Evento 2')this.fim=true}
  }`}]};
const server=createServer();
const rooms=attachRooms(server,async()=>world);
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url='ws://127.0.0.1:'+server.address().port+'/api/rooms?world='+crypto.randomUUID()+'&room='+crypto.randomUUID();
const clients=[new WebSocket(url),new WebSocket(url)];
const state={position:[0,1,0],yaw:0,pose:{stride:0,crouch:0,airborne:false,rise:0,death:0,halfHeight:.62,lift:0,lean:0},
  appearance:{skin:'#ffffff',hairColor:'#ffffff',shirt:'#ffffff',pants:'#ffffff',shoes:'#ffffff',hair:'none',accessory:'none'}};
try{
  await Promise.all(clients.map(async c=>{
    c.messages=[];
    c.on('message',raw=>{
      const packet=JSON.parse(raw);
      if(packet.type==='eventEffect')c.messages.push(packet.action.text??packet.action.name);
      if(packet.sync?.length&&JSON.stringify(packet.sync).includes('true'))c.synced=true;
    });
    await once(c,'open');
  }));
  for(const c of clients)c.send(JSON.stringify(state));
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  for(let i=0;i<50&&!clients.every(c=>c.synced);i++)await wait(100);
  for(const c of clients){
    assert.deepEqual(c.messages,['Evento 1','global','Evento 2']);
    assert.ok(c.synced);
  }
  clients[0].send(JSON.stringify({...state,pose:{...state.pose,airborne:true,rise:1}}));
  await wait(500);
  assert.deepEqual(clients[0].messages.slice(3).sort(),['Evento 3','individual','Evento 4','air','Evento 5'].sort());
  assert.equal(clients[1].messages.length,3);
  console.log('OK: script da sala, callback, dois jogadores e atraso individual');
}finally{rooms.stop();server.close()}
