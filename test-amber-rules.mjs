import {Islands,key,trace} from './public/amber.js';
import assert from 'node:assert/strict';
const game=new Islands();
const peer={};
assert.equal(game.snapshot(peer).full,true);
const craft={operation:'craft',item:9};
assert.equal(game.apply(craft),false);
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
assert.equal(game.stock[3],3);
assert.equal(game.stock[6],3);
assert.equal(game.stock[2],4);
assert.ok(game.apply(craft));
assert.equal(game.stock[9],1);
assert.equal(game.apply(craft),false);
const place={operation:'place',target:key(0,5,5),dir:[0,-1,0],item:9};
const standing=[0,6.615,5];
assert.equal(game.apply(place,standing,[standing]),false);
assert.equal(game.apply({...place,dir:[0,0,0]},standing,[]),false);
attempt([0,6.615,8],[0,-.32,-Math.sqrt(1-.32**2)],'place',9);
assert.ok(game.lit);
assert.equal(game.stock[9],0);
assert.ok(game.snapshot(peer).full);
assert.equal(game.snapshot(peer),undefined);
console.log('Extração, concorrência, receitas, alcance, colisão e farol OK');
