import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {sampleNumber} from './public/graph-numbers.js';

for(const a of [true,false])for(const b of [true,false]){
  for(const [data,expected] of [['and',a&&b],['or',a||b],['not',!a]]){
    const entries=new Map([[1,{rule:{graph:{data,boolA:a,boolB:b}}}]]);
    assert.equal(sampleNumber(entries,1),expected,data);
  }
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1650,height:960}});
 p.setDefaultTimeout(6000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const base='http://localhost:7777/';
 await p.goto(base);
 const draft={id:crypto.randomUUID(),title:'Comparison',objects:[],sceneRules:[
  {event:'start',graph:{x:0,y:0,next:2}},
  {graph:{x:720,y:0,next:3,no:4,test:{source:'variable',name:'old',comparison:'gte',value:12}}},
  {graph:{x:1020,y:0},actions:[{action:'consoleLog',text:'branchYES'}]},
  {graph:{x:1020,y:260},actions:[{action:'consoleLog',text:'branchNO'}]},
  {graph:{x:0,y:360,data:'gt',a:3,b:2}},
  {graph:{x:0,y:570,data:'lt',a:4,b:2}}
 ].map((r,i)=>({eventId:i+1,event:'manual',interval:1,chance:100,actions:[],...r}))};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 const node=id=>p.locator('.graph-node[data-id="'+id+'"]');
 for(const label of ['AND','NOT','OR']){
   await p.click('#graph-add');
   await p.fill('#graph-menu input','Logic');
   await p.locator('#graph-menu button').filter({hasText:new RegExp('^'+label+'$')}).click();
 }
 await p.click('#graph-fit');
 const condition=node(2).locator('.boolean.value-in');
 assert.equal(await node(8).locator('.boolean.value-in').count(),1);
 for(const [from,to,slot] of [[5,7,'a'],[6,8,'a'],[8,7,'b'],[7,9,'a'],[9,2,'predicate']]){
   await node(from).locator('.boolean.value-out').dragTo(node(to).locator('[data-field="'+slot+'"]'));
 }
 assert.equal(await p.locator('#graph-lines .boolean').count(),5);
 await node(9).locator('.value-out').dragTo(node(8).locator('.value-in'));
 assert.equal(await node(8).locator('select').inputValue(),'Less Than');
 await condition.click({button:'right'});
 assert.equal(await node(2).locator('.node-test input[type=number]').inputValue(),'12');
 await p.click('#graph-undo');
 for(const branch of ['YES','NO','YES']){
   if(branch==='NO'){
     const input=node(5).locator('input').first();
     await input.fill('1');await input.press('Tab');
   }else if(await node(5).locator('input').first().inputValue()==='1'){
     await node(9).locator('select').last().selectOption('true');
   }
   await p.click('#play');
   await p.locator('#script-output .log').filter({hasText:'branch'+branch}).waitFor({state:'attached'});
   await p.click('#play');
 }
 await p.click('#publish');
 const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await response;
 assert.ok(zip.ok());
 const {scene}=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));
 assert.equal(scene.sceneRules[1].graph.inputs.predicate,9);
 assert.equal(scene.sceneRules[8].graph.boolB,true);
 assert.equal(sampleNumber(new Map(scene.sceneRules.map(rule=>[rule.eventId,{rule}])),9),true);
 assert.deepEqual(errors,[]);
 console.log('OK AND, OR, NOT, cycle, undo, branches, export');
}finally{await browser.close()}
