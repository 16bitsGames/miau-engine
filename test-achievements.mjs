import {chromium} from 'playwright-core';
import {Pool} from 'pg';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {games,achievements} from './public/achievement-list.js';
const html=readFileSync('public/index.html','utf8');
assert.deepEqual([...html.matchAll(/href="\/\?exemplo=([a-z]+)"/g)].slice(0,10).map(m=>m[1]),Object.keys(games));
assert.equal(achievements.length,20);
const base='http://localhost:7777';
const db=new Pool({host:'127.0.0.1',port:Number(process.env.PGPORT||55477),database:'postgres',user:'mundo_lab',password:readFileSync(process.env.LOCALAPPDATA+'/MundoLab/postgres/password','utf8')});
const world=crypto.randomUUID();
const email=crypto.randomUUID()+'@example.invalid';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>console.error(e.message));
  const request=page.request;
  const post=(id)=>request.post(base+'/api/achievements',{data:{id,points:9999}});
  assert.equal((await post('graph.1')).status(),401);
  assert.ok((await request.post(base+'/api/account/register',{data:{email,password:crypto.randomUUID(),name:'Test Player'}})).ok());
  assert.equal((await post('bad')).status(),400);
  await page.goto(base+'/?exemplo=graph&jogar=1');
  await page.locator('#open-game-exit').waitFor();
  await page.waitForTimeout(1000);
  await page.keyboard.press('g');
  await page.getByText('Power On  ·  +25 G').waitFor({timeout:5000});
  assert.equal((await (await post('graph.1')).json()).unlocked,false);
  await page.goto(base+'/ranking.html');
  await page.locator('.mine').waitFor();
  assert.equal(await page.locator('.mine strong').textContent(),'25 G');
  assert.equal(await page.locator('.row').count(),10);
  assert.equal(await page.locator('.badge.got').count(),1);
  assert.ok(await page.locator('img').evaluateAll(imgs=>imgs.every(img=>img.naturalWidth)));
  await page.click('#next');
  await page.waitForFunction(()=>document.querySelector('#page').textContent.startsWith('2 /'));
  console.log('Unlock, ranking, duplicate, pagination OK');
  for(const a of achievements)assert.ok((await post(a.id)).ok());
  assert.equal((await (await request.get(base+'/api/ranking')).json()).me.points,1000);
  const scene={title:'Achievements',objects:[],sceneRules:[
    {event:'start',graph:{x:0,y:0,next:2}},
    {graph:{x:300,y:0},actions:[{action:'unlockAchievement',text:'Graph Star',amount:35}]},
    {event:'start',actions:[{action:'unlockAchievement',text:'Event Star',amount:40}]}
  ].map((r,i)=>({eventId:i+1,event:'manual',interval:1,chance:100,actions:[],...r})),
  scripts:[{name:'Test.js',bindings:[{target:'player',values:{}}],code:'export default class Test extends Component {start(){Game.unlockAchievement("Script Star",50)}}'}]};
  const validated=await request.post(base+'/api/project-files/export',{data:scene});
  if(!validated.ok())console.log(await validated.text());
  assert.ok(validated.ok());
  await db.query('INSERT INTO worlds(id,data) VALUES ($1,$2)',[world,scene]);
  assert.equal((await request.post(base+'/api/achievements',{data:{world,name:'Unknown',points:999}})).status(),400);
  page.on('pageerror',e=>console.error(e.stack));
  page.on('response',r=>{if(r.url().endsWith('/achievements'))console.log(r.status(),r.request().postData())});
  await page.goto(base+'/?jogo='+world);
  await page.waitForTimeout(3500);
  const points=(await (await request.get(base+'/api/ranking')).json()).me.points;
  assert.equal(points,1125);
  await page.evaluate(d=>localStorage.setItem('mundo-lab.project.'+d.id,JSON.stringify(d)),{id:world,...scene});
  await page.goto(base+'/?rascunho='+world);
  await page.click('#open-graph');
  await page.click('#graph-add');
  await page.fill('#graph-menu input','Unlock achievement');
  await page.locator('#graph-menu button').filter({hasText:/Unlock achievement/i}).first().click({timeout:4000});
  await page.locator('.graph-node input[value="First Win"]').count();
  assert.ok(await page.locator('.graph-node input').evaluateAll(inputs=>inputs.some(i=>i.value==='First Win')));
  console.log('Graph, event, script OK');
  scene.achievements=['Graph Star','Event Star','Script Star','Secret'].map((id,i)=>({id,name:'Badge '+i,description:'Play',points:20}));
  assert.ok((await request.post(base+'/api/project-files/export',{data:scene})).ok());
  await db.query('UPDATE worlds SET data=$2 WHERE id=$1',[world,scene]);
  await page.goto(base+'/?jogo='+world);
  await page.click('#open-game-exit');
  await page.click('#view-badges');
  await page.waitForFunction(()=>document.querySelectorAll('#badge-list .earned').length===3);
  assert.equal(await page.locator('#badge-list article').count(),4);
  assert.ok((await page.locator('#badge-list').textContent()).includes('Badge 3'));
  assert.equal((await (await request.post(base+'/api/achievements',{data:{world,name:'Secret',points:999}})).json()).points,20);
  console.log('Published catalog and saved progress OK');
}finally{
  await db.query('DELETE FROM worlds WHERE id=$1',[world]);
  await browser.close();
  await db.query('DELETE FROM accounts WHERE email=$1',[email]);
  await db.end();
}
