import assert from 'node:assert/strict';
import {adjudicate,free,rack,step,strike,pockets} from './public/pool-physics.js';
const table=rack();
assert.equal(table.length,16);
assert.equal(table[8].x,0);
assert.equal(free(table,0,11,true),false);
assert.equal(free(table,0,12,true),true);
assert.equal(free(table,0,-11),false);
for(const [x,z] of pockets)assert.equal(free(table,x,z),false);
function play(balls,shot){
  for(let i=0;i<8000;i++)if(!step(balls,shot,1/240))return shot;
  assert.fail('Bolas não pararam');
}
const opening=play(table,strike(table,0,40.84,1,0,true));
assert.equal(opening.first,1);
assert.ok(opening.pots.length||opening.rails.size>=4);
assert.ok(!adjudicate(opening,0).assign);
const shot={remaining:[0,1,8,9],first:1,pots:[{n:1,hole:2}],hole:2,call:1,rail:false};
assert.equal(adjudicate(shot,0).assign,1);
assert.equal(adjudicate({...shot,hole:4},0).pass,true);
assert.equal(adjudicate({...shot,safe:true},0).pass,true);
assert.ok(adjudicate(shot,2).foul);
assert.ok(adjudicate({...shot,pots:[]},1).foul);
assert.ok(adjudicate({...shot,pots:[{n:0}]},1).foul);
assert.equal(adjudicate({...shot,opening:true,pots:[],rails:new Set([1,2,3])},0).choice,'illegal');
const last={...shot,first:8,call:8,remaining:[0,8,9],pots:[{n:8,hole:2}]};
assert.ok(adjudicate(last,1).win);
assert.equal(adjudicate({...last,hole:3},1).win,false);
assert.equal(adjudicate({...last,pots:[...last.pots,{n:0}]},1).win,false);
assert.equal(adjudicate(last,2).win,false);
assert.equal(adjudicate({...last,opening:true},0).choice,'black');
// Play out a complete run of solids, finishing with a called eight in the side pocket.
const run=rack();
let own=0;
for(let n=1;n<=8;n++){
  Object.assign(run[0],{x:4,z:0});Object.assign(run[n],{x:8,z:0});
  const actual=play(run,strike(run,Math.PI/2,9,n,4,false));
  const result=adjudicate(actual,own);
  assert.equal(actual.first,n);
  assert.deepEqual(actual.pots,[{n,hole:4}]);
  if(n===8)assert.equal(result.win,true);
  else assert.equal(result.pass,false);
  own=result.assign||own;
}
console.log('Bola 8: saída, faltas, defesa, grupos, oito jogadas e vitória OK');
