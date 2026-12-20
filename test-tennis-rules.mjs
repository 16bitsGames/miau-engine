import assert from 'node:assert/strict';
import {Tennis,tennisScore} from './public/tennis.js';

const match=new Tennis();
const s=match.s;
function point(i){
  match.point(i,'Teste');
  if(s.phase!=='end')match.prepare();
}
for(const i of [0,1,0,1,0,1,0])point(i);
assert.equal(tennisScore(s,0),'AD');
point(1);
assert.equal(tennisScore(s,0),'40');
point(0);point(0);
assert.deepEqual(s.games,[1,0]);
assert.equal(s.server,1);
for(const player of [1,0,1])for(let n=0;n<4;n++)point(player);
assert.ok(s.tie);
assert.equal(s.server,0);
point(0);assert.equal(s.server,1);
point(1);assert.equal(s.server,1);
point(0);assert.equal(s.server,0);
for(const i of [1,0,1,0,1,0,1,0,1,0])point(i);
assert.equal(s.phase,'serve');
point(0);
assert.deepEqual(s.games,[3,2]);
assert.equal(s.phase,'end');
match.input(1,{again:true});
assert.deepEqual(match.s.games,[0,0]);
assert.equal(match.s.phase,'serve');
for(const server of [0,1])for(const x of [-1,0,1])for(const box of [-1,1]){
  const g=new Tennis();
  g.reset(server);
  if(box===-1){g.s.points[0]=1;g.prepare()}
  g.input(1-server,{x,z:0,hit:true});
  for(let k=0;k<50;k++)g.step(1/120);
  assert.equal(g.s.phase,'serve');
  g.input(1-server,{x:0,z:0});
  g.input(server,{x,z:0,hit:true});
  for(let k=0;k<520&&g.s.phase!=='point';k++)g.step(1/120);
  assert.equal(g.s.winner,server);
  assert.equal(g.s.reason,'Segundo quique');
}
console.log('Serviço dos dois lados, vantagem, tie-break, vitória e revanche OK');
