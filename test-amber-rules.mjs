import {Islands,key,trace} from './public/amber.js';
import assert from 'node:assert/strict';
const game=new Islands();
const peer={};
assert.equal(game.snapshot(peer).full,true);
function attempt(p,dir,operation='mine',item=1){
  const origin=[p[0],p[1]+.615*.73,p[2]];
  const target=trace(game.cells,origin,dir)?.hit;
  assert.ok(target);
  const command={operation,item,dir,target};
  assert.ok(game.apply(command,p,[p]));
  if(operation==='mine')assert.equal(game.apply(command,p,[p]),false);
}
for(const dy of [0,-.32,.64]){
  attempt([-1,6.615,4],[-Math.sqrt(1-dy*dy),dy,0]);
}
for(const [x,z] of [[0,4],[0,4],[3,6],[1,5],[1,5],[1,5],[1,5],[1,5]])
  attempt([x,6.45,z],[0,-1,0]);
const place={operation:'place',target:key(0,5,5),dir:[0,-1,0],item:9};
const standing=[0,6.615,5];
assert.equal(game.apply(place,standing,[standing]),false);
assert.equal(game.apply({...place,dir:[0,0,0]},standing,[]),false);
attempt([0,6.615,8],[0,-.32,-Math.sqrt(1-.32**2)],'place',9);
assert.equal(game.latest[1],9);
const free=new Islands();
for(let i=0;i<180;i++){
  const item=i%9+1;
  const pos=[0,6.615,8],dir=[0,-.32,-Math.sqrt(1-.32**2)];
  const ray=trace(free.cells,[0,6.615+.615*.73,8],dir);
  assert.ok(free.apply({operation:'place',item,target:ray.hit,dir},pos,[pos]));
  assert.equal(free.cells.get(ray.prev),item);
  assert.ok(free.apply({operation:'mine',item,target:ray.prev,dir},pos,[pos]));
}
assert.ok(game.snapshot(peer).full);
assert.equal(game.snapshot(peer),undefined);
console.log('Extração, concorrência, blocos ilimitados, alcance, colisão e farol OK');
