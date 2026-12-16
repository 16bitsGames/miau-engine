import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const base='http://localhost:7777/';
const target=crypto.randomUUID();
const draft={id:crypto.randomUUID(),title:'Character swap',
  objects:[{id:target,name:'Provisional Killer',assetId:'scene-character',x:5,y:0,z:-3,
    behavior:'decor',rotation:30,scale:1.2,color:'#112233',
    components:{pursue:{speed:3},health:{health:100,damage:{},hide:true}},
    eventRules:[{event:'receiveHit',eventId:1,interval:1,chance:100,graph:{x:20,y:30,next:2},actions:[]},
      {event:'manual',eventId:2,interval:1,chance:100,graph:{x:320,y:30},actions:[{action:'alertPursuer',target}]}]}],
  scripts:[{name:'Teste.js',bindings:[{target,values:{}}],code:'export default class Teste extends Component {}'}]};
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.route('**/main.js*',async route=>{
    const res=await route.fetch();
    await route.fulfill({response:res,body:await res.text()+'\nwindow.inspectLook=()=>currentSceneData(true);'});
  });
  await p.goto(base);
  await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),draft);
  await p.goto(base+'?rascunho='+draft.id);
  await p.locator('.object-entry .row',{hasText:'Provisional Killer'}).click();
  const read=()=>p.evaluate(()=>window.inspectLook());
  const before=await read();
  const look=p.locator('#scene-look');
  const next=await look.evaluate(el=>[...el.options].find(o=>o.text.includes('Guardião'))?.value??'quarantine-zombie');
  await look.selectOption(next);
  const expected=structuredClone(before);
  expected.objects[0].assetId=next;
  delete expected.objects[0].color;
  assert.deepEqual(await read(),expected);
  await look.blur();
  await p.keyboard.press('Control+z');
  assert.deepEqual(await read(),before);
  await p.keyboard.press('Control+y');
  assert.deepEqual(await read(),expected);
  await p.click('#play');
  await p.waitForTimeout(800);
  await p.click('#play');
  assert.deepEqual(await read(),expected);
  assert.deepEqual(errors,[]);
  console.log('Troca de visual, histórico e preservação do Graph e scripts OK');
}finally{await browser.close()}
