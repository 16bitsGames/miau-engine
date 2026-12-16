import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {sampleNumber,resolveNumbers} from './public/graph-numbers.js';
const sources=new Map([[1,{rule:{graph:{data:'random',min:10,max:-5,inputs:{min:2}}}}],[2,{rule:{graph:{data:'health'}}}]]);
const effect={number:(id,cache)=>sampleNumber(sources,id,()=>12.5,cache)};
const test=resolveNumbers({event:'manual',chance:100,graph:{inputs:{'0.x':1,'0.y':2,'0.z':1}},actions:[{action:'teleportPlayer',x:0,y:0,z:0}]},effect);
assert.equal(test.actions[0].y,12.5);
assert.equal(test.actions[0].x,test.actions[0].z);
assert.ok(test.actions[0].x>=-5&&test.actions[0].x<=12.5);
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1600,height:960}});
 p.setDefaultTimeout(6500);
 p.on('pageerror',e=>console.error(e.message));
 const base='http://localhost:7777/';
 await p.goto(base);
 const target=crypto.randomUUID();
 const draft={id:crypto.randomUUID(),title:'Float',playerSettings:{enabled:false,weapon:null},objects:[
 {id:target,assetId:'primitive-cube',behavior:'solid',name:'Cam',x:0,y:2,z:8,rotation:0,scale:1,components:{camera:{color:'#ffffff',fov:48,alpha:0}}}],
 sceneRules:[
 {eventId:1,event:'start',graph:{x:0,y:0,next:2}},
 {eventId:2,graph:{x:380,y:0,delay:60,next:3}},
 {eventId:3,graph:{x:730,y:0,next:4},actions:[{action:'changeProperty',target,property:'components.camera.alpha',value:1}]},
 {eventId:4,graph:{x:730,y:350},actions:[{action:'consoleLog',text:'fallback'}]}
 ].map(r=>({event:'manual',actions:[],chance:100,interval:1,...r}))};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 await p.click('#graph-add');
 await p.fill('#graph-menu input','Random Float');
 await p.locator('#graph-menu button').filter({hasText:'Random Float'}).click();
 const node=i=>p.locator('.graph-node[data-id="'+i+'"]');
 for(const [i,v] of ['0.125','0.35'].entries()){
  const input=node(5).locator('input').nth(i);
  await input.fill(v);await input.press('Tab');
 }
 await p.click('#graph-fit');
 for(const n of [2,3,4])await node(5).locator('.value-out').dragTo(node(n).locator('.value-in'));
 assert.equal(await p.locator('#graph-lines .data').count(),3);
 await node(2).locator('.value-in').click({button:'right'});
 assert.equal(await node(2).locator('input').inputValue(),'60');
 await p.click('#graph-undo');
 assert.equal(await p.locator('#graph-lines .data').count(),3);
 await p.click('#play');
 await p.waitForFunction(()=>Number(document.querySelector('#scene-camera-overlay').style.opacity)>0);
 const alpha=Number(await p.locator('#scene-camera-overlay').evaluate(el=>el.style.opacity));
 assert.ok(alpha>=.125&&alpha<=.35);
 const text=await p.locator('#script-output .log').first().textContent();
 const logged=Number(text.match(/0\.\d+/)?.[0]);
 assert.ok(logged>=.125&&logged<=.35,text);
 await p.click('#play');
 await p.click('#publish');
 const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await response;
 assert.ok(zip.ok());
 const {scene}=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));
 assert.equal(scene.sceneRules[1].graph.inputs.delay,5);
 assert.equal(scene.sceneRules[4].graph.min,.125);
 console.log('OK random float',alpha,logged);
}finally{await b.close()}
