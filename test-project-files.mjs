// Integration test with two disposable databases on the running local embedded PostgreSQL.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {once} from 'node:events';
import pg from 'pg';
import {chromium} from 'playwright-core';
import {graphExample} from './public/examples/graph.js';
const user='mundo_lab',port=process.env.PGPORT||55477;
const password=await readFile(join(process.env.LOCALAPPDATA,'MundoLab','postgres','password'),'utf8');
const db=new pg.Client({user,port,host:'127.0.0.1',password,database:'postgres'});
await db.connect();
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const created=[],children=[];
async function instance(n){
  const name='miau_test_'+crypto.randomUUID().replaceAll('-','');
  await db.query('CREATE DATABASE '+name);created.push(name);
  const child=spawn(process.execPath,['server.js'],{windowsHide:true,env:{...process.env,PORT:String(n),PUBLIC_ORIGIN:'',DATABASE_URL:'postgres://'+user+':'+encodeURIComponent(password)+'@127.0.0.1:'+port+'/'+name}});
  children.push(child);
  child.stderr.on('data',d=>console.error(String(d).slice(-320)));
  await new Promise((resolve,reject)=>{
    child.once('exit',()=>reject(Error('Could not start test instance')));
    child.stdout.on('data',d=>{if(String(d).includes('Miau Engine:'))resolve()});
  });
  const origin='http://127.0.0.1:'+n,p=await browser.newPage({baseURL:origin});
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>console.error(e.message));
  async function post(url,data,type='application/json'){
    const r=await p.request.post('/api/'+url,{data,headers:{Origin:origin,'Content-Type':type}});
    if(!r.ok())throw Error(url+' '+r.status()+' '+(await r.text()).slice(0,200));
    return r.json();
  }
  await post('account/register',{name:'Teste',email:'test@example.org',password:crypto.randomUUID()});
  return {p,post};
}
try{
  const a=await instance(17771),b=await instance(17772);
  const model=await a.post('models?name=Test&color=%230000ff',Buffer.from('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'),'application/octet-stream');
  const wave=Buffer.from('524946462600000057415645666d74201000000001000100401f0000401f00000100080064617461020000008080','hex');
  const sound=await a.post('sounds?name=Som',wave,'audio/wav');
  const scene=graphExample(()=>crypto.randomUUID());
  const second=crypto.randomUUID();
  scene.scenes=[{name:'Teste',id:second,objects:[{id:crypto.randomUUID(),assetId:model.id,behavior:'solid',x:1,y:0,z:1,rotation:0,scale:1}],
    sceneRules:[{event:'start',chance:100,interval:1,actions:[{action:'playSound',sound:sound.id}]}]}];
  scene.startScene=second;
  scene.scripts=[{name:'Teste.js',code:'export default class Teste extends Component {}',bindings:[]}];
  const file=await a.post('project-files/export',{...scene,publication:{key:'secret'}});
  assert(!JSON.stringify(file).includes('secret'));
  assert.equal(file.models.length,1);assert.equal(file.sounds.length,1);
  const invalid=await b.p.request.post('/api/project-files/import',{data:{...file,models:[]}});
  assert.equal(invalid.status(),400);
  await b.p.goto('/');
  await b.p.click('#open-projects');
  b.p.on('dialog',d=>d.accept());
  await b.p.setInputFiles('#project-file',{name:'Teste.miau.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});
  await b.p.click('#transfer-open');
  await b.p.waitForSelector('#open-graph:enabled');
  assert.equal(await b.p.inputValue('#title'),scene.title);
  assert.equal((await b.p.request.get('/api/account/drafts').then(r=>r.json())).drafts.length,1);
  await b.p.click('#open-main-menu');
  const download=b.p.waitForEvent('download');
  await b.p.click('#export-project');
  const result=await download;
  assert.ok(result.suggestedFilename().endsWith('.miau.json'));
  const copy=JSON.parse(await readFile(await result.path(),'utf8'));
  assert.equal(copy.scene.startScene,second);
  assert.equal(copy.scene.scripts[0].code,scene.scripts[0].code);
  assert.equal(copy.scene.playerRules[0].graph.next,2);
  for(const key of ['models','sounds']){
    assert.equal(copy[key][0].data,file[key][0].data);
    assert.notEqual(copy[key][0].id,file[key][0].id);
  }
  console.log('OK: two instances, invalid file rejected, new draft, scenes, Graph, scripts, OBJ, WAV and browser download');
}finally{
  await browser.close();
  for(const child of children)if(child.exitCode===null){const done=once(child,'exit');child.kill();await done}
  for(const name of created)await db.query('DROP DATABASE '+name+' WITH (FORCE)');
  await db.end();
}
