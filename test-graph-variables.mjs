import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1650,height:960}});
 p.setDefaultTimeout(6500);
 p.on('pageerror',e=>console.log(e.message));
 const base='http://localhost:7777/';
 await p.goto(base);
 const draft={id:crypto.randomUUID(),title:'Variables',objects:[],sceneRules:[
  {event:'start',graph:{x:0,y:0}},
  {graph:{x:850,y:0},actions:[{action:'consoleLog',text:'fallback'}]},
  {graph:{x:850,y:350},actions:[{action:'consoleLog',text:'fallback'}]},
  {graph:{x:0,y:350,data:'random',min:.75,max:.75}}
 ].map((r,i)=>({eventId:i+1,event:'manual',interval:1,chance:100,actions:[],...r}))};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 const node=id=>p.locator('.graph-node[data-id="'+id+'"]');
 async function add(label){
   await p.click('#graph-add');await p.fill('#graph-menu input',label);
   await p.locator('#graph-menu button').filter({hasText:new RegExp('^'+label+'$','i')}).first().click();
 }
 await add('Create Variable');
 const name=node(5).locator('input[type=text]');
 await name.fill('opacityTest');await name.press('Enter');
 const value=node(5).locator('input[type=number]');
 await value.fill('0.125');await value.press('Tab');
 await add('Set Variable');
 await add('Read Variable');
 await add('Add to variable');
 for(const i of [6,7,8])assert.equal(await node(i).locator('input[type=text]').inputValue(),'opacityTest');
 await p.click('#graph-fit');
 for(const [from,to] of [[1,5],[5,2],[2,6],[6,8],[8,3]])await node(from).locator('.next').dragTo(node(to).locator('.in'));
 for(const [from,to] of [[7,2],[4,6],[7,3]])await node(from).locator('.value-out').dragTo(node(to).locator('.value-in'));
 assert.equal(await p.locator('#graph-lines path').count(),8);
 await p.click('#play');
 const logs=p.locator('#script-output .log');
 await logs.filter({hasText:'1.75'}).waitFor({state:'attached'});
 assert.equal(await logs.filter({hasText:'0.125'}).count(),1);
 await p.click('#play');
 await p.click('#publish');
 const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await response;
 assert.ok(zip.ok());
 const {scene}=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));

 assert.equal(scene.sceneRules[6].graph.variable,'opacityTest');
 assert.equal(scene.sceneRules[4].actions[0].action,'createVariable');
 console.log('OK Create, Set, Add, Read, float, HTML5');
}finally{await browser.close()}
