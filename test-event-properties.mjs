import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {vectorElement} from './public/vector-graphics.js';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1500,height:900}});
 p.setDefaultTimeout(6000);
 p.on('pageerror',e=>console.error(e.message));
 const base='http://localhost:7777/';
 await p.goto(base);
 const id=()=>crypto.randomUUID(),target=id(),label=vectorElement(id(),'text',{text:'Original'});
 const start={event:'start',chance:100,interval:1};
 const draft={id:id(),title:'Properties',playerSettings:{enabled:false,weapon:null},objects:[
  {id:target,assetId:'primitive-cube',behavior:'solid',name:'CamTest',x:0,y:3,z:10,rotation:0,scale:1,
   components:{camera:{fov:48,color:'#ffffff',alpha:0}}}],
  vector:{mode:'hud',elements:[label]},sceneRules:[
   {...start,eventId:1,actions:[
    {action:'changeProperty',property:'components.camera.alpha',target,value:.35},
    {action:'readProperty',property:'components.camera.alpha',target,name:'opacidade'}]},
   {...start,eventId:2,variableCondition:{name:'opacidade',comparison:'eq',value:.35},actions:[
    {action:'changeProperty',property:'2d.text',target:label.id,value:'Funciona'}]}
  ]};
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','pt-BR');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-events');
 const picker=p.locator('#events-dialog details.event-timing').filter({hasText:/Alpha/}).first();
 await picker.locator('summary').click();
 await picker.locator('input').fill('camera alpha');
 assert.equal(await picker.locator('.event-timing-results button').count(),1);
 await p.click('#close-events');
 await p.click('#play');
 await p.waitForFunction(()=>document.querySelector('#scene-camera-overlay').style.opacity==='0.35');
 await p.locator('#vector-game-stage').getByText('Funciona').waitFor();
 await p.click('#play');
 await p.getByText('CamTest',{exact:true}).first().click();
 assert.equal(await p.inputValue('#scene-camera-alpha'),'0');
 await p.click('#publish');
 const result=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await result;
 if(!zip.ok())throw Error((await zip.text()).slice(0,240));
 const game=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));
 assert.equal(game.scene.vector.elements[0].text,'Original');
 assert.equal(game.scene.sceneRules[0].actions[1].action,'readProperty');
 const other=id();
 draft.id=id();
 draft.objects.push({...draft.objects[0],id:other,name:'BoxTest',components:{},x:2});
 draft.sceneRules=[{...start,eventId:1,actions:[{action:'changeProperty',target:other,property:'x',value:2}]}];
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','en');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-events');
 const fields=p.locator('#events-dialog .event-action').filter({hasText:'BoxTest'}).first();
 const properties=fields.locator('details.event-timing').last();
 await properties.locator('summary').click();
 await properties.locator('input').fill('camera alpha');
 await properties.locator('button').filter({hasText:'Alpha'}).click();
 assert.equal(await fields.locator('select').first().inputValue(),target);
 assert.match(await properties.locator('summary').innerText(),/Camera.*Alpha/);
 await properties.locator('summary').click();
 assert.match(await properties.locator('h4').first().innerText(),/Camera/i);
 await p.click('#close-events');
 await p.click('#open-graph');
 await p.selectOption('#graph-owner',target);
 await p.click('#graph-add');
 await p.fill('#graph-menu input','Came');
 const results=p.locator('#graph-menu button');
 await results.filter({hasText:/Read property.*Alpha/i}).first().waitFor();
 await p.fill('#graph-menu input','camera alpha');
 await results.filter({hasText:/Change property.*Alpha/i}).first().click();
 const alpha=p.locator('.graph-node.action').filter({hasText:/Camera.*Alpha/i}).locator('input[type=number]').last();
 await alpha.fill('0.45');
 await alpha.press('Tab');
 await p.waitForFunction(()=>Array.from(document.querySelectorAll('.graph-node.action input')).some(i=>i.value==='0.45'));
 draft.id=id();
 draft.sceneRules=['start','wait','log','1','wait','0'].map((step,i)=>({
  ...start,eventId:i+1,event:i?'manual':'start',
  graph:{x:i*250,y:0,...(i<5?{next:i+2}:{}),...(step==='wait'?{delay:i===1?3:.1}:{})},
  actions:step==='log'?[{action:'consoleLog',text:'Evento executado'}]:['0','1'].includes(step)?
   [{action:'readProperty',property:'components.camera.alpha',target,name:step}]:[]
 }));
 await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-graph');
 for(const [n,value] of [[4,'1'],[6,'0']]){
   const node=p.locator('.graph-node[data-id="'+n+'"]');
   await node.locator('select.camera-action-mode').selectOption('changeProperty');
   assert.equal(await node.locator('input[type=number]').inputValue(),value);
 }
 await p.evaluate(()=>{
   window.alphas=[];
   const el=document.querySelector('#scene-camera-overlay');
   new MutationObserver(()=>window.alphas.push(el.style.opacity)).observe(el,{attributes:true});
 });
 await p.click('#play');
 await p.waitForFunction(()=>window.alphas.includes('1')&&window.alphas.at(-1)==='0',null,{timeout:12000});
 console.log('OK event properties, Graph search, Read to Change and delayed alpha flash');
}finally{await b.close()}
