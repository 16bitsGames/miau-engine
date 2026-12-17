import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {portExample} from './public/examples/porto.js';
const base=process.env.TEST_URL||'http://localhost:7779';
const demo=portExample(()=>crypto.randomUUID());
const res=await fetch(base+'/api/project-files/export',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(demo)});
assert.equal(res.status,200);
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:960,height:540}});
 p.setDefaultTimeout(9000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/main.js*',async r=>{
   const response=await r.fetch();
   await r.fulfill({response,body:await response.text()+`
   window.runPort=()=>({x:avatar.position.x,z:avatar.position.z,health,won,...Object.fromEntries(scriptHud),guards:scriptObjects().filter(o=>o.name.startsWith("Vigia ")).map(o=>[o.x,o.health,o.canSeePlayer])});
`});
 });
 await p.goto(base+'/?exemplo=porto&jogar=1');
 const read=()=>p.evaluate(()=>window.runPort());
 await p.waitForFunction(()=>window.runPort?.().tempo);
 console.log(await read());
 await p.keyboard.down('f');
 await p.waitForFunction(()=>window.runPort().guardas==='4');
 await p.keyboard.up('f');
 console.log('shot',await read());
 const move=async (key,axis,n)=>{
   await p.keyboard.down(key);
   try{await p.waitForFunction(([axis,n,sign])=>sign*(window.runPort()[axis]-n)>=-.15,[axis,n,'ds'.includes(key)?1:-1],{timeout:6000});}
   finally{await p.keyboard.up(key);const state=await read();console.log(key,state.x,state.z,state.alvo,state.health);}
 };
 await move('w','z',5);
 await move('a','x',-7);
 await p.waitForFunction(()=>window.runPort().health<100);
 await move('w','z',0);
 await p.waitForFunction(()=>window.runPort().alvo.startsWith('TERMINAL'));
 await move('s','z',5);
 await move('d','x',-1);
 await move('w','z',1);
 const cover=await read();
 assert(!cover.guards[1][2]);
 assert(cover.health>0);
 await move('w','z',-6);
 await move('d','x',0);
 await move('w','z',-13.5);
 await p.keyboard.down('e');
 await p.waitForFunction(()=>window.runPort().won);
 await p.keyboard.up('e');
 console.log('win',await read());
 assert.deepEqual(errors,[]);
}finally{await b.close()}
