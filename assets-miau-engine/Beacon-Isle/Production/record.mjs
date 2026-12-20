import {chromium} from 'playwright-core'
import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const scene=JSON.parse(fs.readFileSync('../Beacon-Isle.miau.json')).scene
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const p=await b.newPage({viewport:{width:1280,height:720},locale:'en-US'})
p.setDefaultTimeout(7000)
p.on('pageerror',e=>console.log(e.message))
await p.route('**/main.js*',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replaceAll('Interagir com ','Interact with ').replaceAll('Usar porta','Use door').replaceAll('Arraste as setas X, Y e Z para mover por eixo','Drag the arrows to move').replaceAll('Arraste o fundo para orbitar','Drag the background to orbit').replaceAll('Shift+clique para selecionar várias peças','Shift+click to select multiple objects')})})
let demo=scene
await p.route('**/examples/quickstarts.js*',r=>r.fulfill({contentType:'application/javascript',body:'export const arenaExample=()=>('+JSON.stringify(demo)+'), platformExample=arenaExample,sideScrollerExample=arenaExample'}))
const wait=n=>p.waitForTimeout(n),click=id=>p.locator('#'+id).click(),key=k=>p.keyboard.press(k)
async function open(){await p.goto('http://127.0.0.1:17853/?exemplo=arena');await p.waitForSelector('#play');await wait(1600)}
async function snap(n){console.log(n,(await p.locator('body').innerText()).slice(-340));await p.screenshot({path:n+'.jpg',quality:75})}
try{
const c=await p.context().newCDPSession(p),dir=fs.mkdtempSync(process.env.TEMP+'/Beacon-')
fs.writeFileSync('capture.txt',dir)
let active='',frames={}
c.on('Page.screencastFrame',({data,sessionId,metadata})=>{c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});if(active){let a=frames[active];fs.writeFileSync(dir+'/'+active+a.length+'.jpg',Buffer.from(data,'base64'));a.push(metadata.timestamp)}})
const start=async n=>{frames[n]=[];active=n;await c.send('Page.startScreencast',{format:'jpeg',quality:89,maxWidth:1280,maxHeight:720});await wait(450)}
async function end(){await wait(450);await c.send('Page.stopScreencast');console.log(active,frames[active].length);active='';fs.writeFileSync('frames.json',JSON.stringify(frames))}
async function drag(x,y,u,v){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:25});await p.mouse.up()}
const zoom=async(n=4)=>{await p.mouse.move(636,355);for(let i=0;i<n;i++){await p.mouse.wheel(0,-100);await wait(160)}}
const stages=JSON.parse(fs.readFileSync('stages.json'))
for(let [n,count] of [['land',2],['forest',stages[1]],['world',60]]){
demo=count===60?scene:{...scene,objects:scene.objects.slice(0,count),scripts:[]}
await open();await start(n);await zoom(4)
if(n==='land'){await click('terrain-tool');await wait(600);await drag(496,312,560,260);await wait(600);await click('terrain-tool')}
if(n==='forest'){await drag(355,225,470,250);await wait(500);await drag(100,210,680,355);await wait(600)}
if(n==='world'){await drag(365,220,530,250);await zoom(2);await wait(850)}
await end()}
for(const [n,id] of [['avatar','open-avatar'],['light','open-lighting'],['graph','open-graph'],['script','open-scripts'],['hud','open-game-settings']]){
try{await start(n);await click(id);await wait(800)
if(n==='avatar'){await p.locator('[data-avatar-animation="run"]').click({timeout:1800});await wait(1300);await p.locator('[data-avatar-animation="jump"]').click({timeout:1800});await wait(1000)}
if(n==='light'){await click('lighting-night');await wait(1700);await click('lighting-day')}
if(n==='graph'){await click('graph-fit');await wait(900)}
await wait(900)}catch(e){console.log(e.message.slice(0,100))}
await end();await key('Escape');await wait(400);if(n==='graph'||await p.locator('dialog[open]').count())await open()}
await open();await start('play');await click('play');await wait(1800);await key('e');await wait(600);const walk=async ms=>{await p.keyboard.down('w');await wait(ms);await p.keyboard.up('w');await wait(350)};await walk(2600);await key('e');await wait(800);await snap('gate');await walk(950);await snap('arrival');await key('e');await wait(1200);await snap('win');await wait(1300);await end()

}finally{await b.close()}
