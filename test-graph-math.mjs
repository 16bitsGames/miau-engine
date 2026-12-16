import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {sampleNumber} from './public/graph-numbers.js';

const sample=(data,a,b)=>sampleNumber(new Map([[1,{rule:{graph:{data,a,b}}}]]),1);
assert.equal(sample('divide',3,0),0);
assert.equal(sample('subtract',1.5,4),-2.5);
assert.equal(sample('divide',-4,2),-2);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1650,height:960}});
 p.setDefaultTimeout(7000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const base='http://localhost:7777/';
 await p.goto(base);
 const draft={id:crypto.randomUUID(),title:'Math',objects:[],sceneRules:[
  {event:'start',graph:{x:0,y:0,next:2}},
  {graph:{x:950,y:0},actions:[{action:'consoleLog',text:'fallback'}]}
 ].map((r,i)=>({eventId:i+1,event:'manual',interval:1,chance:100,actions:[],...r}))};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 const node=id=>p.locator('.graph-node[data-id="'+id+'"]');
 for(const [i,label] of ['Add','Subtract','Multiply','Divide'].entries()){
   await p.click('#graph-add');await p.fill('#graph-menu input',label);
   await p.locator('#graph-menu button').filter({hasText:label+' · A'}).first().click();
   assert.equal(await node(i+3).locator('.value-in').count(),2);
   assert.equal(await node(i+3).locator('.value-out').count(),1);
   for(const [j,value] of [[2.5,3],[6,4],[0,0],[0,2]][i].entries()){
     const input=node(i+3).locator('input').nth(j);
     await input.fill(String(value));await input.press('Tab');
   }
 }
 await p.click('#graph-fit');
 for(const [source,target,slot] of [[3,5,0],[4,5,1],[5,6,0],[6,2,0]]){
   await node(source).locator('.value-out').dragTo(node(target).locator('.value-in').nth(slot));
 }
 assert.equal(await p.locator('#graph-lines .data').count(),4);
 await p.click('#play');
 await p.locator('#script-output .log').filter({hasText:'5.5'}).waitFor({state:'attached'});
 await p.click('#play');
 await p.click('#publish');
 const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await response;
 assert.ok(zip.ok());
 const {scene}=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));
 const lookup=new Map(scene.sceneRules.map(rule=>[rule.eventId,{rule}]));
 assert.equal(sampleNumber(lookup,6),5.5);
 assert.deepEqual(errors,[]);
 console.log('OK (2.5 + 3) * (6 - 4) / 2 = 5.5, export and zero division');
}finally{await browser.close()}
