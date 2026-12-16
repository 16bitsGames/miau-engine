import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {vectorElement} from './public/vector-graphics.js';
import {tweenBounds} from './public/vector-collision.js';
import {createTweens} from './public/tween.js';
const faded=vectorElement('label','text',{alpha:0,tween:{type:'fade',alpha:1,delay:0,duration:1}});
const fade=createTweens(new Map(),new Map(),()=>{},()=>faded);
fade.play(faded.id);
for(const expected of [0,.5,1]){
  if(expected)fade.update(.5);
  assert.equal(fade.poses.get(faded.id).opacity,expected);
}
const platform=vectorElement('floor','rect',{layer:'world',collision:true,x:80,y:350,w:64,h:32,tween:{type:'position',x:144,y:318,delay:0,duration:1}});
const tracks=createTweens(new Map(),new Map(),()=>{},()=>platform);
tracks.play(platform.id);
tracks.update(.5);
tracks.stop(platform.id);
tracks.update(1);
const bounds=tweenBounds(platform,tracks.poses.get(platform.id));
assert.deepEqual(bounds.min.toArray(),[1,-.5,-1]);
assert.deepEqual(bounds.max.toArray(),[3,.5,1]);
tracks.clear();
assert.equal(tracks.poses.size,0);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1550,height:900}});
p.setDefaultTimeout(8000);
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
const base='http://localhost:7777/';
const id=crypto.randomUUID(), uid=()=>crypto.randomUUID();
const title=vectorElement(uid(),'text',{name:'16Bits',text:'16bits Games',x:120,y:100,w:300,h:80,fontSize:40});
const drawing=(name,type,extra)=>vectorElement(uid(),'rect',{name,layer:'world',x:350,y:180,tween:{type,delay:0,duration:.1,autoPlay:false,x:2,y:3,z:45,alpha:0,...extra}});
const a=drawing('Rotate','rotation'),b=drawing('Move','position',{x:410,y:200}),c=drawing('Scale','scale');
c.layer='hud';
const play=target=>({action:'playTween',target});
title.eventRules=[{event:'uiClick',eventId:3,chance:100,interval:1,actions:[play(b.id)]}];
const draft={id,title:'Tween',objects:[],vector:{mode:'2d',elements:[title,a,b,c]},
sceneRules:[{event:'start',eventId:1,graph:{x:0,y:0,next:2},chance:100,interval:1,actions:[]},{event:'manual',eventId:2,graph:{x:300,y:0},chance:100,interval:1,actions:[play(a.id)]}],
scripts:[{name:'Teste.js',bindings:[{target:c.id,values:{}}],code:'export default class Teste extends Component {start(){this.getComponent("Tween").play()}}'}]};
const sel=o=>'#vector-game-stage [data-vector-id="'+o.id+'"]';
try{
 await p.goto(base);
 await p.evaluate(d=>{localStorage.setItem('miau-engine.language','pt-BR');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
 await p.goto(base+'?rascunho='+id);
 await p.click('#open-vector-editor');
 if(!await p.locator('.vector-object-list[open]').count())await p.click('.vector-object-list summary');
 await p.locator('.vector-object-list .row').filter({hasText:'16Bits'}).click();
 const row=p.locator('.vector-object-list .object-entry').filter({hasText:'16Bits'});
 const layout=await row.evaluate(el=>[...el.children].map(b=>[b.offsetTop,b.offsetWidth]));
 assert.equal(new Set(layout.map(([top])=>top)).size,1,JSON.stringify(layout));
 assert.equal(await row.locator('svg').count(),3);
 for(const [field,value] of [['alpha','0'],['strokeWidth','2']]){
   const input=p.locator('[data-field="'+field+'"]');
   await input.fill(value);await input.press('Tab');
 }
 await p.check('#vector-tween-enabled');
 await p.selectOption('#vector-tween-type','fade');
 await p.check('#vector-tween-autoplay');await p.check('#vector-tween-tint');
 await p.locator('#vector-tween-color').evaluate(el=>{el.value='#ff0000';el.dispatchEvent(new Event('change',{bubbles:true}))});
 for(const [key,val] of [['alpha','1'],['delay','0'],['duration','1']]){
  await p.fill('#vector-tween-'+key,val);await p.press('#vector-tween-'+key,'Tab');
 }
 await row.locator('.object-events').first().click();
 await p.locator('#events-dialog').getByText(/Ao clicar/).first().waitFor();
 await p.click('#close-events');
 await p.click('#play');
 await p.waitForSelector(sel(title)+'[opacity="1"] text[fill="#ff0000"]');
 assert.equal(await p.getAttribute(sel(title)+' text','fill-opacity'),null);
 assert.equal(await p.getAttribute(sel(title)+' text','stroke-opacity'),null);
 await p.waitForSelector(sel(a)+'[transform*="rotate(45)"]',{state:'attached'});
 await p.waitForSelector(sel(c)+'[transform*="scale(2 3)"]',{state:'attached'});
 assert.equal(await p.getAttribute(sel(b),'opacity'),'1');
 await p.click(sel(title)+' text');
 await p.waitForSelector(sel(b)+'[transform*="translate(60 20)"]',{state:'attached'});
 await p.click('#play');
 await p.click('#publish');
 const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
 await p.click('#export-html5');
 const zip=await response;
 if(!zip.ok())throw Error((await zip.text()).slice(0,300));
 const {unzipSync}=await import('three/addons/libs/fflate.module.js');
 const files=unzipSync(await zip.body());
 const {scene}=JSON.parse(new TextDecoder().decode(files['game.json']));
 const item=scene.vector.elements.find(o=>o.id===title.id);
 assert.equal(item.alpha,0);
 assert.equal(item.tween.autoPlay,true);
 assert.equal(item.eventRules[0].event,'uiClick');
 assert.equal(item.tween.color,'#ff0000');
 const hud={id:uid(),title:'HUD',objects:[{id:uid(),assetId:'primitive-cube',behavior:'solid',x:4,y:0,z:2,rotation:0,scale:1}],vector:{mode:'hud',elements:[{...item,tween:{...item.tween,autoPlay:false},eventRules:[{event:'uiStart',eventId:1,chance:100,interval:1,actions:[play(item.id)]}]}]}};
 await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),hud);
 await p.goto(base+'?rascunho='+hud.id);
 await p.waitForSelector('#open-graph:enabled');
 await p.click('#play');
 await p.waitForSelector(sel(title)+'[opacity="1"] text[fill="#ff0000"]');
 assert.deepEqual(errors,[]);
 console.log('2D / UI Tween OK');
} catch(e){console.log(await p.locator("footer").innerText());console.log(await p.locator('#vector-game-stage [data-vector-id]').evaluateAll(ns=>ns.map(n=>[n.getAttribute('opacity'),n.getAttribute('transform')])));throw e}
finally{await browser.close()}
