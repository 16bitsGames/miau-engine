import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const base='http://localhost:7777/';
const id=crypto.randomUUID(),chasing={target:id,status:'chasing'},running={target:'player',status:'running'};
const log=text=>[{action:'consoleLog',text}];
const draft={id:crypto.randomUUID(),title:'Status',objects:[{id,name:'Guard',assetId:'scene-character',behavior:'decor',x:8,y:0,z:0,rotation:0,scale:1,components:{pursue:{speed:2,stopDistance:1.5}}}],
 scripts:[{name:'Watch.js',bindings:[{target:id,values:{}},{target:'player',values:{}}],code:`export default class Watch extends Component {
 onStatusEnter(s){if([CharacterStatus.Chasing,CharacterStatus.Running].includes(s)&&this.gameObject.hasStatus(s))console.log('enter-'+s)}
 onStatusExit(s){console.log('exit-'+s)}
 }`}],
 sceneRules:[
 {event:'statusEnter',statusWatch:running,statusCondition:chasing,graph:{x:0,y:0,next:2}},
 {graph:{x:400,y:0,inputs:{predicate:3},test:{source:'variable',name:'test',comparison:'eq',value:1},next:4}},
 {graph:{x:0,y:300,data:'status'},statusWatch:chasing},
 {graph:{x:700,y:0},actions:log('YES')},
 {event:'statusExit',statusWatch:running,actions:log('STOP')},
 {event:'statusWhile',statusWatch:running,actions:log('LOOP')},
 {event:'statusEnter',statusWatch:chasing,statusCondition:{...running,not:true},actions:log('PURSUIT')}
 ].map((r,i)=>({eventId:i+1,event:'manual',interval:.15,chance:100,actions:[],...r}))};
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1580,height:920}});
 p.on('pageerror',e=>console.error(e.stack));
 p.setDefaultTimeout(6000);
 const res=await p.request.post(base+'api/project-files/export',{data:draft});
 if(!res.ok())throw Error(await res.text());
 await p.goto(base);
 await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),draft);
 await p.goto(base+'?rascunho='+draft.id);
 await p.click('#open-events');
 await p.locator('#event-cards select option[value="chasing"]').first().waitFor({state:'attached'});
 await p.keyboard.press('Escape');
 await p.click('#open-graph');
 assert.equal(await p.locator('.graph-node[data-id="3"] .value-out.boolean').count(),1);
 await p.click('#graph-add');
 await p.fill('#graph-menu input','Is in state');
 await p.locator('#graph-menu button').filter({hasText:/Is in state/i}).first().click();
 assert.equal(await p.locator('.graph-node .value-out.boolean').count(),2);
 await p.click('#play');
 const check=async text=>{await p.locator('#script-output .log').filter({hasText:text}).first().waitFor({state:'attached'});console.log(text)};
 await check('PURSUIT');await check('enter-chasing');
 await p.keyboard.down('Shift');await p.keyboard.down('w');
 await check('YES');await check('enter-running');await p.waitForTimeout(500);
 await p.keyboard.up('w');await p.keyboard.up('Shift');
 await check('STOP');await check('exit-running');
 assert.ok(await p.locator('#script-output .log').filter({hasText:'LOOP'}).count()>=2);
}finally{await b.close()}
