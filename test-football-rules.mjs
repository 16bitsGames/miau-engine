import {Football} from './public/football.js';
import assert from 'node:assert/strict';
function tick(g,n){
  for(let i=0;i<n;i++)g.step(1/120);
}
const game=new Football();
assert.equal(game.s.players.length,10);
for(const t of [0,1]){
  assert.deepEqual(game.s.players.filter(p=>p.t===t).map(p=>p.role),[0,1,2,3,4]);
}
tick(game,242);
assert.equal(game.s.phase,'play');
game.input(0,{x:1,z:0,run:true});tick(game,120);
game.input(0,{x:1,z:-1,hit:true});
tick(game,190);
assert.deepEqual(game.s.scores,[1,0]);
assert.equal(game.s.phase,'goal');
tick(game,500);
assert.equal(game.s.owner,9);
assert.equal(game.s.phase,'play');
game.s.left=.005;
tick(game,1);
assert.equal(game.s.phase,'end');
game.input(1,{again:true});
assert.deepEqual(game.s.scores,[0,0]);
tick(game,242);
game.s.left=.005;
tick(game,1);
assert.ok(game.s.extra);
game.input(0,{x:1,z:0,run:true});tick(game,120);
game.input(0,{x:1,z:1,hit:true});
tick(game,190);
assert.deepEqual(game.s.scores,[1,0]);
assert.equal(game.s.phase,'end');

const keeper=new Football();
tick(keeper,242);
keeper.input(0,{hit:true,x:0,z:0});
tick(keeper,200);
assert.equal(keeper.s.scores[0],0);
const cpu=new Football(true);
// The match clock pauses during goal celebrations and kickoffs.
tick(cpu,360*120);
assert.ok(cpu.s.serial>0);
assert.equal(cpu.s.phase,'end');
assert.ok(cpu.s.scores[1]>0);
console.log('5 por time, chute, gol, reposição, relógio, CPU, revanche e gol de ouro OK');
