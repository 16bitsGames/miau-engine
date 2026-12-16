import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {objectProperty,validPropertyValue} from './public/object-properties.js';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage();p.setDefaultTimeout(6000);
 const base='http://localhost:7777/';
 await p.goto(base);
 const draft={id:crypto.randomUUID(),title:'Scale',objects:[{id:crypto.randomUUID(),assetId:'primitive-cube',behavior:'solid',name:'ScaleTest',x:0,y:0,z:0,rotation:0,scale:1}]};
 await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.getByText('ScaleTest',{exact:true}).first().click();
 const values={scale:6.75,scaleY:20,scaleZ:125};
 for(const [field,value] of Object.entries(values)){
   const input=p.locator('#'+field);
   assert.equal(await input.getAttribute('max'),null);
   assert.ok(validPropertyValue(objectProperty(field),value));
   assert.ok(validPropertyValue(objectProperty(field),0));
   await input.fill(String(value));await input.press('Tab');
   assert.equal(Number(await input.inputValue()),value);
 }
 await p.click('#publish');
 const result=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await result;
 if(!zip.ok())throw Error((await zip.text()).slice(0,200));
 const {scene}=JSON.parse(new TextDecoder().decode(unzipSync(await zip.body())['game.json']));
 for(const [field,value] of Object.entries(values))assert.equal(scene.objects[0][field],value);
 console.log('OK',values);
}finally{await browser.close()}
