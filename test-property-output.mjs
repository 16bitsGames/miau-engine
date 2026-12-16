import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1600,height:960}});
 p.setDefaultTimeout(6500);
 p.on('pageerror',e=>console.error(e.message));
 const base='http://localhost:7777/';
 await p.goto(base);
 const target=crypto.randomUUID();
 const draft={id:crypto.randomUUID(),title:'Float',playerSettings:{enabled:false,weapon:null},objects:[
 {id:target,assetId:'primitive-cube',behavior:'solid',name:'Cam',x:0,y:2,z:8,rotation:0,scale:1,components:{camera:{color:'#ffffff',fov:48,alpha:.125}}}],
 sceneRules:[
 {eventId:1,event:'start',graph:{x:0,y:0,next:6}},
 {eventId:2,graph:{x:380,y:0,delay:60,next:3}},
 {eventId:3,graph:{x:730,y:0,next:4},actions:[{action:'changeProperty',target,property:'components.camera.alpha',value:.75}]},
 {eventId:4,graph:{x:730,y:350},actions:[{action:'consoleLog',text:'fallback'}]},
 {eventId:5,graph:{x:0,y:350},actions:[{action:'readProperty',target,property:'components.camera.alpha'}]},
 {eventId:6,graph:{x:380,y:350,next:2},actions:[{action:'consoleLog',text:'before'}]}
 ].map(r=>({event:'manual',actions:[],chance:100,interval:1,...r}))};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 const node=i=>p.locator('.graph-node[data-id="'+i+'"]');
 await p.click('#graph-fit');
 assert.equal(await node(5).locator('input').inputValue(),'');
 for(const n of [2,4,6])await node(5).locator('.value-out').dragTo(node(n).locator('.value-in'));
 assert.equal(await p.locator('#graph-lines .data').count(),3);
 await p.click('#play');
 const logs=p.locator('#script-output .log');
 await logs.filter({hasText:'0.75'}).waitFor({state:'attached'});
 assert.equal(await logs.filter({hasText:'0.125'}).count(),1);
 await p.click('#play');
 await p.click('#publish');
 const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await response;
 assert.ok(zip.ok());
 const {scene}=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));
 assert.equal(scene.sceneRules[1].graph.inputs.delay,5);
 assert.equal(scene.sceneRules[4].actions[0].name,undefined);
 console.log('OK property output: 0.125 -> 0.75 without variable');
}finally{await b.close()}
