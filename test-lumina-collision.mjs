import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {starter} from './catalog.js';
import {colliderBounds} from './room-pursuit.js';
import {overlapsCharacter} from './public/character-step.js';
import {dawnVillage} from './public/examples/lumina.js';

const game=dawnVillage(()=>crypto.randomUUID());
const catalog=new Map(starter.map(item=>[item.id,item]));
const levels=[game,...game.scenes.filter(s=>s.objects.some(o=>o.behavior==='spawn'))];
assert.equal(levels.length,15);
const bounds=o=>colliderBounds(o,catalog.get(o.assetId));
const issues=[];
for(const level of levels){
  const objects=level.objects;
  assert(objects.length<=240);
  const solids=objects.filter(o=>o.behavior==='solid'&&!o.activation).flatMap(o=>bounds(o).map(b=>({o,b})));
  const blocked=(x,y,z)=>solids.find(({b})=>overlapsCharacter(b,x,z,y+.035,1.23,.27));
  for(const o of objects){
    if(o.behavior==='spawn'||o.behavior==='collect'||o.components?.pursue){
      const hit=blocked(o.x,o.behavior==='collect'?0:o.y,o.z);
      if(hit)issues.push([level.name,o.assetId,o.x,o.z,hit.o.name??hit.o.assetId]);
    }
    if(!o.eventRules?.some(r=>r.event==='interact'))continue;
    const target=bounds(o);
    const floor=objects.find(a=>a.assetId==='dawn-altar'&&a.x===o.x&&a.z===o.z)?.y??(o.y<5?0:Math.floor(o.y));
    let reachable=false;
    for(let i=0;i<32&&!reachable;i++)for(let j=1;j<=16;j++){
      const x=o.x+Math.cos(i*Math.PI/16)*j/4,z=o.z+Math.sin(i*Math.PI/16)*j/4;
      if(!blocked(x,floor,z)&&target.some(b=>b.distanceToPoint(new Vector3(x,floor+.615,z))<2.1)){reachable=true;break}
    }
    if(!reachable)issues.push([level.name,o.assetId,o.x,o.z,'interaction']);
  }
  if(level===game){
    for(const [x,z] of [[0,2],[2.24,6.18],[5,12.2],[3.83,2.73]])assert(blocked(x,0,z));
    for(const [x,z] of [[0,12.2],[0,5],[2.7,2],[0,-.6]])assert(!blocked(x,0,z));
  }
}
assert.deepEqual(issues,[]);
console.log('Lumina: 15 cenas verificadas');
