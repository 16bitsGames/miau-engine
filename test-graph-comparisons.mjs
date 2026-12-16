import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {sampleNumber} from './public/graph-numbers.js';

for(const [data,expected] of Object.entries({eq:'010',ne:'101',gt:'001',lt:'100',gte:'011',lte:'110'})){
  for(const [i,a] of [-2.5,-1.5,.25].entries()){
    const entries=new Map([[1,{rule:{graph:{data,a,b:-1.5}}}]]);
    assert.equal(sampleNumber(entries,1),expected[i]==='1',data);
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
  {graph:{x:0,y:360,data:'add',a:1.25,b:2}},
  {graph:{x:0,y:570,data:'subtract',a:4,b:.75}}
 ].map((r,i)=>({eventId:i+1,event:'manual',interval:1,chance:100,actions:[],...r}))};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 const node=id=>p.locator('.graph-node[data-id="'+id+'"]');
 await p.click('#graph-add');
 await p.fill('#graph-menu input','Comparisons');
 assert.equal(await p.locator('#graph-menu button').count(),6);
 await p.locator('#graph-menu button').filter({hasText:'Greater Than or Equal'}).click();
 await p.click('#graph-fit');
 const condition=node(2).locator('.boolean.value-in');
 await node(5).locator('.value-out').dragTo(condition);
 assert.equal(await p.locator('#graph-lines .boolean').count(),0);
 for(const [id,key] of [[5,'a'],[6,'b']])await node(id).locator('.value-out').dragTo(node(7).locator('[data-field="'+key+'"]'));
 await node(7).locator('.boolean.value-out').dragTo(condition);
 assert.equal(await p.locator('#graph-lines .boolean').count(),1);
 assert.ok(await node(2).locator('.node-test').isHidden());
 await condition.click({button:'right'});
 assert.equal(await node(2).locator('.node-test input[type=number]').inputValue(),'12');
 await p.click('#graph-undo');
 for(const branch of ['YES','NO']){
   if(branch==='NO'){
     const input=node(5).locator('input').first();
     await input.fill('1');await input.press('Tab');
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
 assert.equal(scene.sceneRules[1].graph.inputs.predicate,7);
 assert.equal(scene.sceneRules[6].graph.data,'gte');
 assert.deepEqual(errors,[]);
 console.log('OK 18 comparisons, typed ports, restore, undo, both branches and HTML5');
}finally{await browser.close()}
