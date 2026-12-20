import {terrainHeight} from '../../../public/terrain.js'
import fs from 'node:fs'
export const url='http://127.0.0.1:17853'
const uid=()=>crypto.randomUUID(),objects=[]
const radius=(x,z)=>Math.hypot(x,z*.92)+1.55*Math.sin(x*.4+z*.25)+Math.cos(z*.54)
const terrain={color:'#54bb88',heights:Array.from({length:1089},(_,i)=>{
let x=i%33*2-32,z=Math.floor(i/33)*2-32,r=radius(x,z)
return Math.max(-4,Math.min(0,(17-r)*1.3))+Math.max(0,1-Math.hypot(x+10,z+7)/7)*6+Math.max(0,1-Math.hypot(x-11,z+6)/6)*4
}),materials:Array.from({length:4225},(_,i)=>{
let x=i%65-32,z=Math.floor(i/65)-32,r=radius(x,z)
return r>19?'#35adb0':r>14?'#ffda91':Math.abs(x)<2.2&&z>-12||Math.abs(z-5)<1.6&&x>0?'#f4b872':Math.sin(x*.6)+Math.cos(z*.5)>.5?'#68c678':'#3eaf79'
})}
function add(assetId,name,x,z,o={}){let a={assetId,id:uid(),name,x,z,y:terrainHeight(terrain,x,z),scale:1,rotation:0,behavior:'decor',...o};objects.push(a);return a}
add('water-surface','Lagoon',0,0,{y:-.55,scale:16,scaleY:1,scaleZ:8,color:'#16bacc',components:{water:{depth:3,speed:3,direction:0,strength:0}}})
add('spawn','Landing',0,9,{behavior:'spawn'})
const stages=[objects.length]
for(let i=0;i<72;i++){
let x=Math.sin(i*36.47)*14,z=Math.cos(i*7.12)*14
if(Math.abs(x)<3.5||radius(x,z)>16||x>0&&Math.abs(z-5)<3)continue
add(i%4===0?'porto-palma':i%3?'dawn-bush':'porto-flores','Coastal grove',x,z,{scale:.7+(i%6)*.11,rotation:i*23%360})}
stages.push(objects.length)
add('porto-farol','Beacon',-10,-7,{scale:1.4})
for(let x of [-1,1]){
for(let z of [6,1,-5])add('dawn-lamp','Trail light',x*2.6,z,{components:{light:{color:'#ffbd73',intensity:8,height:2,range:5,startsOff:false}}})
add('dawn-column','Sun pillar',x*3,-8,{scale:1.5})
add('house-wall','Sandstone',x*4,-3,{color:'#427181'})
}
add('house-frame','Gateway',0,-3)
let door=add('house-door','Sun gate',0,-3,{behavior:'door',color:'#cc6941'})
let portal=add('dawn-portal','Tide portal',0,-9,{components:{light:{color:'#48ecff',intensity:30,height:2,range:7,startsOff:true}}})
const core=add('gem','Sun crystal',.65,7.8,{scale:1.45})
const node=(eventId,eventName,event,x,y,next,actions=[],extra={})=>({eventId,eventName,event,chance:100,interval:1,actions,graph:{x,y,next,...extra}})
const say=text=>({action:'showMessage',text})
core.eventRules=[node(1,'Take crystal','interact',0,0,2),node(2,'Power beacon','manual',280,0,undefined,[{action:'setVariable',name:'power',value:1},{action:'lightOn',target:portal.id},{action:'playSound',sound:'pickup'},say('Beacon online! Press E at the gate.')])]
door.eventRules=[node(3,'Check gate','interact',0,190,4),node(4,'Powered','manual',280,190,5,[],{test:{source:'variable',name:'power',comparison:'eq',value:1},no:6}),node(5,'Open gate','manual',560,190,undefined,[{action:'openDoor'},{action:'playSound',sound:'chime'},say('Press E at the portal.')]),node(6,'No power','manual',560,370,undefined,[say('Find the crystal near the landing.')])]
portal.eventRules=[node(7,'Enter portal','interact',0,550,8),node(8,'Check power','manual',280,550,9,[],{test:{source:'variable',name:'power',comparison:'eq',value:1},no:6}),node(9,'Escape','manual',560,550,undefined,[{action:'addScore',amount:100},{action:'completeMission'}])]
add('utility-van','Island rover',5,5,{behavior:'solid',rotation:90,components:{vehicle:{maxSpeed:12,acceleration:8,steering:2,seatHeight:1.2}}})
const scene={title:'Beacon Isle',category:'aventura',hud:{collectibles:false,points:true},firstSceneName:'Sunrise Bay',terrain,objects,lighting:{sky:'#86dafa',sunColor:'#ffe0ac',ambient:1.85,sun:2.3,shadows:true,fog:true,visibility:65},objectives:[{id:uid(),title:'Press E at the crystal, gate and portal.'}],scripts:[{name:'Crystal.js',code:'export default class Crystal extends Component {\n  update(dt) {\n    const spin = this.transform.rotation;\n    spin.y = (spin.y + 90 * dt) % 360;\n  }\n}',bindings:[{target:core.id,values:{}}]}]}
const r=await fetch(url+'/api/project-files/export',{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify(scene)})
console.log(r.status,objects.length)
if(!r.ok)throw Error(await r.text())
fs.writeFileSync(new URL('../Beacon-Isle.miau.json',import.meta.url),await r.text())
fs.writeFileSync(new URL('stages.json',import.meta.url),JSON.stringify(stages))
