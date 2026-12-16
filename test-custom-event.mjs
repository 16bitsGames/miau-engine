import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {createEventFlow} from './public/event-flow.js';
const rules=[{eventId:1,graph:{custom:true,next:2},actions:[]},{eventId:2,graph:{delay:0,next:1},actions:[]}];
const seen=[];
const flow=createEventFlow(rules.map(rule=>({rule})),({rule})=>flow.complete(rule),name=>seen.push(name));
flow.run(1);flow.tick(0);flow.tick(1);
assert.equal(seen.length,2);
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1550,height:900}});
 p.setDefaultTimeout(6500);
 p.on('pageerror',e=>console.error(e.message));
 const base='http://localhost:7777/';
 await p.goto(base);
 const draft={id:crypto.randomUUID(),title:'Custom',objects:[],sceneRules:[
  {eventId:1,event:'start',graph:{x:0,y:0}},
  {eventId:2,event:'manual',graph:{x:0,y:400,next:3},actions:[{action:'consoleLog',text:'LuzTeste'}]},
  {eventId:3,event:'manual',graph:{x:360,y:400,delay:.15}}
 ].map(r=>({actions:[],chance:100,interval:1,...r}))};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 await p.click('#graph-event');
 await p.fill('#graph-menu input','Custom Event');
 await p.locator('#graph-menu button').filter({hasText:'Custom Event'}).first().click();
 const node=i=>p.locator('.graph-node[data-id="'+i+'"]');
 const input=node(4).locator('input[type=text],input:not([type])').first();
 await input.fill('Piscar');
 await input.press('Enter');
 await p.click('#graph-add');
 await p.fill('#graph-menu input','Call Event');
 await p.locator('#graph-menu button').filter({hasText:/^Call Event$/}).click();
 const select=node(5).locator('select');
 assert.equal(await select.locator('option').count(),1);
 assert.equal(await select.inputValue(),'4');
 assert.equal(await select.locator('option').innerText(),'Piscar');
 await p.click('#graph-fit');
 for(const [from,to] of [[1,4],[4,2],[3,5]]){
   await node(from).locator('.next').dragTo(node(to).locator('.in'));
 }
 assert.equal(await p.locator('#graph-lines path').count(),4);
 await p.click('#play');
 const logs=p.locator('#script-output .log').filter({hasText:'LuzTeste'});
 await logs.nth(3).waitFor({state:'attached'});
 await p.click('#play');
 const count=await logs.count();
 await p.waitForTimeout(450);
 assert.equal(await logs.count(),count);
 await p.click('#publish');
 const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await response;
 assert.ok(zip.ok());
 const {scene}=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));
 assert.ok(scene.sceneRules.find(r=>r.eventName==='Piscar').graph.custom);
 assert.equal(scene.sceneRules.find(r=>r.eventId===5).actions[0].customOnly,true);
 console.log('OK custom loop, stop and export');
}finally{await b.close()}
