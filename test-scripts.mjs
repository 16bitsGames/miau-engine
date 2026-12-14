// Run with the local server on port 7777 and Chrome installed.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1550,height:900}});
page.setDefaultTimeout(12000);
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const origin='http://127.0.0.1:7777';
async function code(text){
  await page.evaluate(value=>window.monaco.editor.getModels()[0].setValue(value),text);
}
try{
  await page.goto(origin+'/?exemplo=estacao');
  await page.click('#open-scripts');
  await page.waitForFunction(()=>window.monaco?.editor.getModels().length);
  for(const n of [1,2]){
    if(n===2)await page.click('#script-new');
    assert.equal(await page.inputValue('#script-name'),'Script'+n+'.js');
    assert.equal((await page.inputValue('#script-plain')).replace(/\s/g,''),'exportdefaultclassScript'+n+'extendsComponent{start(){}update(dt){}}');
    if(n===1)await code('export default class Original extends Component {}');
  }
  await page.selectOption('#script-list','0');
  assert.equal(await page.inputValue('#script-plain'),'export default class Original extends Component {}');
  await code('export default class Teste extends Component { ? }');
  await page.click('#script-check');
  await page.waitForFunction(()=>document.querySelector('#script-status').textContent.includes('Análise ·'));
  await code(`export default class Teste extends Component {
    static properties={amplitude:1};
    start(){console.log("Iniciou",this.gameObject.name,this.amplitude,typeof fetch,typeof document)}
    update(dt){if(Input.getKeyDown("q"))this.ativar()}
    ativar(){console.log("Ativado!");Events.emit("ativar")}
  }`);
  await page.selectOption('#script-target',{index:1});
  await page.check('#script-attach');
  await page.fill('#script-fields input[data-key="amplitude"]','2');
  await page.click('#script-save');
  await page.click('#play');
  await page.locator('#script-output').getByText(/Iniciou .* 2 undefined undefined/).waitFor();
  await page.keyboard.down('q');
  await page.waitForFunction(()=>document.querySelector('#script-output').textContent.includes('Ativado!'));
  await page.keyboard.up('q');
  await page.click('#play');
  await page.click('#publish');
  const response=page.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
  await page.click('#export-html5');
  const zip=await response;
  assert.equal(zip.status(),200);
  const files=unzipSync(await zip.body());
  assert(files['game-worker.js']);
  const game=JSON.parse(new TextDecoder().decode(files['game.json']));
  assert.equal(game.scene.scripts[0].bindings[1].values.amplitude,2);
  await page.click('#close-publish-page');
  await page.click('#open-scripts');
  await code('export default class Teste extends Component { update(){while(true){}} }');
  await page.click('#script-save');
  await page.click('#play');
  await page.waitForSelector('#script-output .error');
  await page.click('#play');
  assert.match(await page.locator('#script-output .error').last().textContent(),/interrupted|excedido/i);
  const floor=game.scene.objects.find(o=>o.x===0&&o.z===8&&o.behavior==='solid');
  game.scene.scripts.push({name:'Escala.js',bindings:[{target:floor.id,values:{}}],code:`
    export default class Escala extends Component {
      onCollisionEnter(player){
        if(this.collided)return;
        this.transform.scale.set(0.1,0.1,0.1);
        this.collided=true;
        console.log("Colidiu com Player");
      }
      update(){
        if(!this.collided||this.checked)return;
        if(!this.wait){this.wait=true;return}
        const {x,y,z}=this.transform.scale;
        console.log("Escala final",x,y,z);
        if(this.step===1){this.step=2;this.transform.scale.set(1,1,1)}
        else if(this.step===2)this.checked=true;
        else {this.step=1;this.transform.scale.set(0,0,0)}
      }
    }`});
  game.scene.sceneRules=[
    {event:'start',chance:100,interval:1,actions:[{action:'callScript',target:'player',method:'ativar'}]},
    {event:'scriptSignal',signal:'ativar',chance:100,interval:1,actions:[{action:'showMessage',text:'Conectado'}]}
  ];
  const exported=await page.request.post(origin+'/api/exports/html5',{headers:{Origin:origin},data:game.scene});
  assert.equal(exported.status(),200);
  const content=unzipSync(await exported.body());
  await page.route('**/offline/**',route=>{
    const name=new URL(route.request().url()).pathname.slice('/offline/'.length);
    const type={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json'}[name.split('.').pop()];
    return content[name]?route.fulfill({body:Buffer.from(content[name]),contentType:type}):route.abort();
  });
  await page.goto(origin+'/offline/index.html');
  await page.locator('#event-message').getByText('Conectado').waitFor();
  await page.waitForFunction(()=>document.querySelector('#script-output').textContent.split('Escala final').length>=4);
  assert.match(await page.textContent('#script-output'),/Colidiu com Player.*Escala final 0\.1 0\.1 0\.1.*Escala final 0 0 0.*Escala final 1 1 1/s);
  await page.goto(origin+'/?exemplo=farol-2d');
  await page.click('#open-scripts');
  await page.waitForFunction(()=>window.monaco?.editor.getModels().length);
  await page.selectOption('#script-target',{index:1});
  await page.check('#script-attach');
  await code(`export default class Tinta extends Component {
    start(){if(this.id!=='player')this.gameObject.set("fill","#ab1234")}
    update(){if(this.gameObject.fill==="#ab1234"&&!this.checked){console.log("Tinta aplicada");this.checked=true}}
  }`);
  await page.click('#script-save');
  await page.click('#play');
  await page.locator('#script-output').getByText('Tinta aplicada',{exact:false}).waitFor();
  await page.click('#play');
  assert.deepEqual(errors,[]);
  console.log('Scripts OK: syntax, bindings, isolated globals, input, console, HTML5 and interrupted loop.');
}finally{await browser.close()}
