import assert from 'node:assert/strict';
import { Basketball } from './public/basketball.js';

function tick(g,n){
  for(let i=0;i<n;i++)g.step(1/120);
}
function start(cpu=false){
  const g=new Basketball(cpu);
  tick(g,200);
  assert.equal(g.s.phase,'play');
  assert.equal(g.s.players.length,6);
  return g;
}
function shot(g,frames=78){
  g.input(0,{x:0,z:0,hit:true});
  tick(g,frames);
  g.input(0,{x:0,z:0});
  tick(g,180);
}
const timeout=start();
tick(timeout,1440);
assert.equal(timeout.s.team,1);
const close=start();
Object.assign(close.s.players[0],{x:3,z:0});
shot(close);
assert.deepEqual(close.s.scores,[1,0]);
const miss=start();
shot(miss,8);
tick(miss,100);
assert.deepEqual(miss.s.scores,[0,0]);
assert.ok(miss.s.owner>=0);
const win=start();
win.s.scores[0]=19;
shot(win);
assert.equal(win.s.phase,'end');
assert.equal(win.s.scores[0],21);
win.input(1,{again:true});
assert.deepEqual(win.s.scores,[0,0]);
const overtime=start();
overtime.s.left=.01;
tick(overtime,3);
assert.ok(overtime.s.extra);
shot(overtime);
assert.equal(overtime.s.phase,'end');
const cpu=start(true);
tick(cpu,120*300);
assert.equal(cpu.s.phase,'end');
assert.ok(cpu.s.scores[1]>0);
console.log('Regras 3x3 OK');
