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
const c=await p.context().newCDPSession(p),dir=fs.readFileSync('capture.txt','utf8')
let active='',frames=JSON.parse(fs.readFileSync('frames.json'))
c.on('Page.screencastFrame',({data,sessionId,metadata})=>{c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});if(active){let a=frames[active];fs.writeFileSync(dir+'/'+active+a.length+'.jpg',Buffer.from(data,'base64'));a.push(metadata.timestamp)}})
const start=async n=>{frames[n]=[];active=n;await c.send('Page.startScreencast',{format:'jpeg',quality:89,maxWidth:1280,maxHeight:720});await wait(450)}
async function end(){await wait(450);await c.send('Page.stopScreencast');console.log(active,frames[active].length);active='';fs.writeFileSync('frames.json',JSON.stringify(frames))}
async function drag(x,y,u,v){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:25});await p.mouse.up()}
const zoom=async(n=4)=>{await p.mouse.move(636,355);for(let i=0;i<n;i++){await p.mouse.wheel(0,-100);await wait(160)}}
const url='http://127.0.0.1:17853'
const exp=await fetch(url+'/api/exports/html5',{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify(scene)})
console.log(exp.status);if(exp.ok)fs.writeFileSync('../Beacon-Isle-Web.zip',Buffer.from(await exp.arrayBuffer()))
demo={title:'Beacon Isle',objects:[scene.objects[1]]}
await open();await start('blank');await click('terrain-tool');await wait(500);await drag(525,330,670,315);await drag(605,310,570,335);await wait(600);await end()
demo=scene;await open();await click('play');await wait(1700);await start('rover')
for(const [k,t] of [['d',850],['w',680]]){await p.keyboard.down(k);await wait(t);await p.keyboard.up(k)}
await snap('car');await key('e');await wait(500);await snap('drive');await p.keyboard.down('w');await wait(1500);await p.keyboard.up('w');await end()

}finally{await b.close()}
