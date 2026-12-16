import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1650,height:960}});
 p.setDefaultTimeout(6500);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const base='http://localhost:7777/';
 await p.goto(base);
 const draft={id:crypto.randomUUID(),title:'Boolean',objects:[],sceneRules:[
  {event:'start',graph:{x:0,y:0},actions:[{action:'setVariable',name:'flag',value:37}]},
  {graph:{x:950,y:0,next:3,no:4,test:{source:'variable',name:'old',comparison:'gte',value:12}}},
  {graph:{x:1300,y:0,input:5},actions:[{action:'consoleLog',text:'fallback'}]},
  {graph:{x:1300,y:260},actions:[{action:'consoleLog',text:'branchNO'}]},
  {graph:{x:950,y:570,data:'variable',variable:'flag'}},
  {graph:{x:0,y:350,data:'not'}},
  {graph:{x:950,y:300,data:'and',boolB:true}},
  {graph:{x:0,y:610,data:'or',boolB:false}}
 ].map((r,i)=>({eventId:i+1,event:'manual',interval:1,chance:100,actions:[],...r}))};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 const node=id=>p.locator('.graph-node[data-id="'+id+'"]');
 for(const action of ['Create','Read','Set']){
   await p.click('#graph-add');
   await p.fill('#graph-menu input',action+' Boolean Variable');
   await p.locator('#graph-menu button').filter({hasText:action+' Boolean Variable'}).click();
   if(action==='Create'){
     const name=node(9).locator('input[type=text]');
     await name.fill('flag');await name.press('Enter');
   }
 }
 for(const i of [9,10,11])assert.equal(await node(i).locator('input[type=text]').inputValue(),'flag');
 await p.click('#graph-fit');
 for(const [from,to] of [[1,9],[9,11],[11,2]])await node(from).locator('.next').dragTo(node(to).locator('.in'));
 for(const [from,to,slot] of [[10,6,'a'],[6,11,'0.value'],[10,7,'a'],[7,8,'a'],[8,2,'predicate']]){
   await node(from).locator('.boolean.value-out').dragTo(node(to).locator('[data-field="'+slot+'"]'));
 }
 assert.equal(await p.locator('#graph-lines .boolean').count(),5);
 await node(5).locator('.value-out').dragTo(node(9).locator('.value-in'));
 assert.equal(await node(9).locator('select').isEnabled(),true);
 for(const result of ['37','branchNO']){
   if(result==='branchNO')await node(9).locator('select').selectOption('true');
   await p.click('#play');
   await p.locator('#script-output .log').filter({hasText:new RegExp(result+'$')}).waitFor({state:'attached'});
   await p.click('#play');
 }
 await p.click('#publish');
 const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await response;
 assert.ok(zip.ok());
 const {scene}=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));
 assert.equal(scene.sceneRules[8].actions[0].value,true);
 assert.equal(scene.sceneRules[9].graph.variable,'flag');
 assert.equal(scene.sceneRules[10].graph.inputs['0.value'],6);
 assert.deepEqual(errors,[]);
 console.log('OK boolean variables, NOT, AND, OR, If, separate numeric variable and HTML5');
}finally{await browser.close()}
