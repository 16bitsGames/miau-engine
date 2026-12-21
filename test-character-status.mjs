import {chromium} from 'playwright-core';
import {characterState} from './public/character-status.js';
import assert from 'node:assert/strict';
assert.deepEqual(characterState({player:true,hit:true,chasing:true,chased:true}).statuses,['hit','beingChased']);
assert.deepEqual(characterState({animation:'kick',chasing:true,chased:true}).statuses,['attacking','chasing']);
assert.equal(characterState({}).status,'idle');
assert.equal(characterState({dead:true,hit:true}).status,'dead');
const draft={id:crypto.randomUUID(),title:'Status',objects:[{id:crypto.randomUUID(),name:'Guard',assetId:'scene-character',behavior:'decor',x:8,y:0,z:0,rotation:0,scale:1,components:{pursue:{speed:2,stopDistance:1.5}}}]};
draft.scripts=[{name:'Status.js',bindings:[{target:'player',values:{}}],code:`export default class Status extends Component {
 update(){
   if(!this.done && this.gameObject.statuses.includes(CharacterStatus.Attacking) && Scene.find('Guard').hasStatus(CharacterStatus.Chasing) && Object.isFrozen(CharacterStatus)){
     this.done=true;
     Game.damagePlayer(10);
   }
 }
}`}];
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage();
 p.on('pageerror',e=>console.error(e.stack));
 p.setDefaultTimeout(5500);
 await p.goto('http://localhost:7777/');
 await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),draft);
 await p.goto('http://localhost:7777/?rascunho='+draft.id);
 await p.click('#play');
 await p.click('#character-status summary');
 const check=async(state,who='summary')=>{
   await p.locator('#character-status '+who+' [data-state="'+state+'"]').first().waitFor();
   console.log(state);
 };
 await check('beingChased');await check('chasing','section');
 await p.keyboard.down('w');await check('walking');
 await p.keyboard.down('Shift');await check('running');
 await p.keyboard.press('Space');await check('jumping');
 await p.keyboard.up('Shift');await p.keyboard.up('w');
 await p.keyboard.press('f');await check('hit');
}finally{await b.close()}
