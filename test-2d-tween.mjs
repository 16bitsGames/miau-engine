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
const fadeIn={type:'fade',alpha:1,delay:0,duration:3,autoPlay:true,x:0,y:0,z:0};
const fadeOut={...fadeIn,alpha:0,delay:5};
faded.tween=fadeIn;
faded.tween2=fadeOut;
fade.clear();
fade.play(faded.id);
fade.play(faded.id,'tween2');
for(const [dt,expected] of [[0,0],[1.5,.5],[1.5,1],[1,1],[1,1],[1.5,.5],[1.5,0]]){
  fade.update(dt);
  assert.equal(fade.poses.get(faded.id).opacity,expected);
}
fade.clear();
fade.play(faded.id,'tween2');
fade.play(faded.id);
fade.update(6.5);
assert.equal(fade.poses.get(faded.id).opacity,.5);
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
c.tween2=c.tween;
delete c.tween;
a.tween2=a.tween;
delete a.tween;
const play=target=>({action:'playTween',target});
title.eventRules=[{event:'uiClick',eventId:3,chance:100,interval:1,actions:[play(b.id)]}];
const draft={id,title:'Tween',objects:[],vector:{mode:'2d',elements:[title,a,b,c]},
sceneRules:[{event:'start',eventId:1,graph:{x:0,y:0,next:2},chance:100,interval:1,actions:[]},{event:'manual',eventId:2,graph:{x:300,y:0},chance:100,interval:1,actions:[{...play(a.id),slot:'tween2'}]}],
scripts:[{name:'Teste.js',bindings:[{target:c.id,values:{}}],code:'export default class Teste extends Component {start(){this.getComponent("Tween2").play()}}'}]};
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
 await p.click('#vector-properties .component-add');
 assert.deepEqual(await p.locator('#component-options button').allTextContents(),['Tween']);
 await p.click('[data-component="vector-tween-enabled"]');
 await p.selectOption('#vector-tween-type','fade');
 await p.check('#vector-tween-autoplay');await p.check('#vector-tween-tint');
 await p.locator('#vector-tween-color').evaluate(el=>{el.value='#ff0000';el.dispatchEvent(new Event('change',{bubbles:true}))});
 for(const [key,val] of [['alpha','1'],['delay','0'],['duration','1']]){
  await p.fill('#vector-tween-'+key,val);await p.press('#vector-tween-'+key,'Tab');
 }
 await p.click('#vector-properties .component-add');
 await p.click('[data-component="vector-tween2-enabled"]');
 await p.selectOption('#vector-tween2-type','rotation');
 await p.fill('#vector-tween2-z','25');await p.press('#vector-tween2-z','Tab');
 await p.check('#vector-tween2-autoplay');
 assert.equal(await p.isDisabled('#vector-properties .component-add'),true);
 await row.locator('.object-events').first().click();
 await p.locator('#events-dialog').getByText(/Ao clicar/).first().waitFor();
 await p.click('#close-events');
 await p.click('#play');
 await p.waitForSelector(sel(title)+'[opacity="1"] text[fill="#ff0000"]');
 await p.waitForSelector(sel(title)+'[transform*="rotate(25)"]',{state:'attached'});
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
 const background=vectorElement(uid(),'rect',{x:1,y:2,w:957,h:538,fill:'#000000'});
 const hill=vectorElement(uid(),'path',{closed:true,points:[[0,360],[640,132],[960,345],[960,430],[0,430]],w:960,h:430});
 const water=vectorElement(uid(),'rect',{x:0,y:430,w:960,h:110});
 const intro={id:uid(),title:'Intro',objects:[],vector:{mode:'2d',elements:[background,hill,water,{...title,alpha:0,tween:fadeIn,tween2:fadeOut,eventRules:[]}]}};
 await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),intro);
 await p.goto(base+'?rascunho='+intro.id);
 await p.waitForSelector('#open-graph:enabled');
 await p.click('#play');
 for(const expected of ['1','0']){
   await p.waitForSelector(sel(title)+'[opacity="'+expected+'"]',{state:'attached',timeout:18000});
 }
 for(const [width,height] of [[1920,850],[800,1000],[1280,720]]){
   await p.setViewportSize({width,height});
   await p.waitForFunction(([bg,text,hill,water,width])=>{
     const stage=document.querySelector('#vector-game-stage').getBoundingClientRect();
     const rect=document.querySelector(bg+' rect').getBoundingClientRect();
     const matrix=document.querySelector(text+' text').getScreenCTM();
     const land=document.querySelector(hill+' path').getBoundingClientRect();
     const sea=document.querySelector(water+' rect').getBoundingClientRect();
     return window.innerWidth===width && Math.abs(land.right-stage.right)<1 && Math.abs(land.left-stage.left)<1
       && Math.abs(land.bottom-sea.top)<1 && Math.abs(sea.right-stage.right)<1 && Math.abs(sea.bottom-stage.bottom)<1
       && ['left','right','top','bottom'].every(k=>Math.abs(rect[k]-stage[k])<1)
       && Math.abs(matrix.a-matrix.d)<.001;
   },[sel(background),sel(title),sel(hill),sel(water),width]);
 }
 assert.deepEqual(errors,[]);
 console.log('2D / UI Tween OK');
} catch(e){console.log(await p.locator('#vector-game-stage [data-vector-id]').evaluateAll(ns=>ns.map(n=>[n.getAttribute('opacity'),n.getAttribute('transform')])));throw e}
finally{await browser.close()}
