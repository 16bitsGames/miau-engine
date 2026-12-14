import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {vaultId} from './public/examples/cofre.js';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
const url='http://127.0.0.1:7777/?jogo='+vaultId+'&sala='+crypto.randomUUID();
const errors=[];
async function client(){
  const p=await browser.newPage({viewport:{width:900,height:620}});
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('websocket',socket=>{
    socket.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='snapshot')p.state=m;
      if(m.type==='welcome')p.player=m.id;
    });
  });
  await p.goto(url);
  return p;
}
const waitText=(p,id,text)=>p.waitForFunction(([id,text])=>document.getElementById(id).textContent.includes(text),[id,text]);
const players=await Promise.all([client(),client()]);
const [a,b]=players;
try{
  for(const p of players)await waitText(p,'room-status','2 jogadores');
  await waitText(a,'script-output','aberta false');
  await a.keyboard.press('e');
  for(const p of players)await waitText(p,'event-message','Porta aberta');
  console.log('Door opened for both players');
  await b.keyboard.down('w');
  try{await waitText(b,'interaction','Baú')}finally{await b.keyboard.up('w')}
  await b.keyboard.press('e');
  await waitText(b,'event-message','Você encontrou');
  await waitText(a,'event-message','Outro jogador');
  for(const p of players)await waitText(p,'script-output','vencedor '+b.player);
  await b.keyboard.press('e');
  await waitText(b,'event-message','já foi aberto');
  await a.reload();
  await waitText(a,'script-output','vencedor '+b.player);
  await waitText(a,'script-output','aberta true');
  const raceUrl=url.replace(/sala=.*/,'sala='+crypto.randomUUID());
  await Promise.all(players.map(p=>p.goto(raceUrl)));
  for(const p of players)await waitText(p,'script-output','aberta false');
  await a.keyboard.press('e');
  for(const p of players)await waitText(p,'event-message','Porta aberta');
  await Promise.all(players.map(async p=>{
    await p.keyboard.down('w');
    try{await waitText(p,'interaction','Baú')}finally{await p.keyboard.up('w')}
  }));
  await Promise.all(players.map(p=>p.keyboard.press('e')));
  for(const p of players)await waitText(p,'script-output','vencedor ');
  for(const p of players)await p.waitForFunction(()=>document.querySelector('#script-output').textContent.match(/vencedor [0-9a-f]{8}-/));
  for(let attempt=0;attempt<100&&players.some(p=>!p.state.sync.find(([,key,v])=>key==='vencedor'&&v));attempt++){
    await new Promise(resolve=>setTimeout(resolve,25));
  }
  const winners=players.map(p=>p.state.sync.find(([,key])=>key==='vencedor')[2]);
  assert.ok(winners[0]&&winners.every(id=>id===winners[0]));
  assert.ok(players.some(p=>p.player===winners[0]));
  for(const p of players){
    const changes=p.state.world.properties;
    assert.ok(changes.some(c=>c.property==='y'&&c.value===2.35));
    assert.ok(changes.some(c=>c.property==='y'&&c.value===1));
  }
  assert.deepEqual(errors,[]);
  console.log('Chest, ownership, replay, reconnect, concurrent claims and room isolation OK');
}finally{
  if(errors.length)console.error(errors);
  await browser.close();
}
