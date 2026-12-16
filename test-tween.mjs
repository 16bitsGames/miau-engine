import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {Mesh,BoxGeometry,MeshBasicMaterial} from 'three';
import {createTweens,tweenDefaults,axes} from './public/tween.js';
import {graphExample} from './public/examples/graph.js';
const object={id:'cube',x:0,y:0,z:0,rotationX:0,rotation:0,rotationZ:0,scale:1,scaleY:1,scaleZ:1};
const material=new MeshBasicMaterial({color:'#000000'});
const mesh=new Mesh(new BoxGeometry(),material);
mesh.userData.object=object;
const originals=new Map();
const tween=createTweens(new Map([['cube',mesh]]),originals,()=>{});
for(const type of ['position','scale','rotation','fade']){
  const from=type==='scale'?1:0;
  object.components={tween:{...tweenDefaults(object,type),x:10,y:8,z:6,delay:.25,duration:1,color:'#ffffff'}};
  tween.play('cube');
  tween.update(.125);
  assert.equal(type==='fade'?mesh.material.opacity:object[axes[type][0]],type==='fade'?1:from);
  tween.update(.625);
  if(type==='fade'){
    assert.equal(mesh.material.opacity,.5);assert.equal(mesh.material.color.r,.5);
    assert.equal(material.opacity,1);
  }else assert.deepEqual(axes[type].map(k=>object[k]),[10,8,6].map(v=>(v+from)/2));
  tween.stop('cube');tween.update(1);
  assert.equal(type==='fade'?mesh.material.opacity:object[axes[type][0]],type==='fade'?.5:(10+from)/2);
  tween.play('cube');tween.update(2);
  if(type==='fade')assert.equal(mesh.material.opacity,0);
  else assert.deepEqual(axes[type].map(k=>object[k]),[10,8,6]);
  tween.clear();assert.equal(mesh.material,material);
}
object.components={tween:{type:'fade',delay:0,duration:3,alpha:0},tween2:{type:'fade',delay:5,duration:3,alpha:1}};
tween.play('cube');tween.play('cube','tween2');
tween.update(4);assert.equal(mesh.material.opacity,0);
tween.update(2.5);assert.equal(mesh.material.opacity,.5);
tween.update(1.5);assert.equal(mesh.material.opacity,1);
tween.clear();assert.equal(mesh.material,material);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1550,height:900}});
p.setDefaultTimeout(7500);
p.on('pageerror',e=>console.log(e.message));
const base='http://localhost:7777/';
try{
  const id=crypto.randomUUID(),target=crypto.randomUUID();
  const draft=graphExample(()=>crypto.randomUUID());
  draft.id=id;
  draft.objects.push({...object,id:target,assetId:'primitive-cube',name:'TesteTween',behavior:'solid',x:4,y:0,z:2,scale:1,scaleY:1,scaleZ:1,components:undefined});
  await p.goto(base);
  await p.evaluate(d=>{localStorage.setItem('miau-engine.language','pt-BR');localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d))},draft);
  await p.goto(base+'?rascunho='+id);
  await p.getByText('TesteTween',{exact:true}).first().click();
  await p.click('#object-components .component-add');
 await p.click('[data-component="tween-enabled"]');
  const auto=p.getByRole('checkbox',{name:'Executar ao iniciar',exact:true});
  assert.equal(await auto.isChecked(),false);
  await auto.check();
  assert.equal(await auto.isChecked(),true);
  for(const [key,val] of [['y','3'],['delay','0.1'],['duration','0.25']]){
    await p.fill('#tween-'+key,val);await p.press('#tween-'+key,'Tab');
  }
  const openPicker=()=>p.click('#object-components .component-add');
  await openPicker();
  assert.equal(await p.locator('[data-component="inventory-pickup-enabled"]').count(),0);
  await p.click('[data-component="checkpoint-enabled"]');
  await openPicker();
  assert.equal(await p.locator('[data-component="checkpoint-enabled"]').count(),0);
  await p.click('[data-component="tween2-enabled"]');
  await p.selectOption('#tween2-type','scale');
  await p.fill('#tween2-x','2');await p.press('#tween2-x','Tab');
  await p.check('#tween2-autoplay');
  await openPicker();
  assert.equal(await p.locator('[data-component^="tween"]').count(),0);
  await p.keyboard.press('Escape');
  const remove=key=>p.locator('#object-components .component-card').filter({hasText:key}).locator('.component-heading button').click();
  await remove('Tween 2');
  assert.equal(await p.inputValue('#tween-y'),'3');
  await openPicker();
  await p.fill('#component-search','Twe');
  assert.equal(await p.locator('#component-options button').count(),1);
  await p.click('[data-component="tween2-enabled"]');
  await p.selectOption('#tween2-type','scale');
  await p.fill('#tween2-x','2');await p.press('#tween2-x','Tab');
  await p.check('#tween2-autoplay');
  await remove('Checkpoint');
  await p.click('#open-graph');await p.click('#graph-add');
  await p.fill('#graph-menu input','Reproduzir Tween');
  await p.locator('#graph-menu button').filter({hasText:'Reproduzir Tween'}).click();
  await p.click('#publish');
  const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
  await p.click('#export-html5');
  const zip=await response;
  if(!zip.ok())throw Error((await zip.text()).slice(0,300));
  const {unzipSync}=await import('three/addons/libs/fflate.module.js');
  const files=unzipSync(await zip.body());
  assert.ok(files['tween.js']);assert.ok(files['component-picker.js']);
  const {scene}=JSON.parse(new TextDecoder().decode(files['game.json']));
  const config=scene.objects.find(o=>o.id===target).components.tween;
  const second=scene.objects.find(o=>o.id===target).components.tween2;
  assert.equal(second.x,2);assert.equal(second.autoPlay,true);
  assert.equal(config.autoPlay,true);config.autoPlay=false;
  assert.equal(config.y,3);assert.equal(config.delay,.1);assert.equal(config.duration,.25);
  const rules=[...scene.sceneRules??[],...scene.objects.flatMap(o=>o.eventRules??[])];
  const action=rules.find(r=>r.actions[0]?.action==='playTween');
  assert.equal(action.actions[0].target,target);
  scene.sceneRules=[{event:'start',interval:1,chance:100,eventId:32,graph:{x:0,y:0,next:33},actions:[]},{...action,eventId:33}];
  scene.objects=scene.objects.filter(o=>o.id===target);
  scene.objects[0].eventRules=[];
  scene.scripts=[{name:'Teste.js',bindings:[{target,values:{}}],code:`export default class Teste extends Component {
    update(){
      if(this.transform.position.y===3&&this.transform.scale.x===2&&!this.done){
        this.done=true;console.log("Tween final");
      }
    }
  }`}];
  for(const mode of ['graph','script','auto']){
    scene.id=crypto.randomUUID();
    if(mode!=='graph')scene.sceneRules=[];
    if(mode==='script')scene.scripts[0].code=scene.scripts[0].code.replace('update(){','start(){this.getComponent("Tween").play()} update(){');
    if(mode==='auto'){
      scene.objects[0].components.tween.autoPlay=true;
      scene.scripts[0].code=scene.scripts[0].code.replace('this.getComponent("Tween").play()','');
    }
    await p.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),scene);
    await p.goto(base+'?rascunho='+scene.id);
    await p.waitForSelector('#open-graph:enabled');
    await p.click('#play');
    await p.locator('#script-output').getByText(/Tween final/).waitFor();
    await p.click('#play');
    console.log('OK',mode);
  }
}finally{await browser.close()}
