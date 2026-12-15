import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {search} from './bit-assistant.js';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['update-manual.mjs','--check']);
const manual=readFileSync('public/manual.html','utf8');
const ids=[...manual.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
for(const [,anchor] of manual.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(anchor),anchor);
for(const [question,id] of [
  ['Como disparar um evento pelo script?','codigo'],
  ['Como executar uma função de script?','codigo'],
  ['Como localizar uma peça pelo nome no script?','codigo'],
  ['Como adicionar um script ao jogador?','scripts'],
  ['Como mudar a cor por evento?','regras'],
  ['Como configurar pulo duplo?','jogador'],
  ['Como acender uma lâmpada?','efeitos'],
  ['Como criar partículas?','efeitos'],
  ['Como funciona o autosave?','salvamento'],
  ['Como trocar de fase?','fases'],
  ['Como ler o nome da peça pelo script?','codigo'],
  ['Como navegar no Preview?','preview'],
  ['Como criar uma função remota?','rede'],
  ['Como exportar HTML5?','exportar']
])assert.equal(search(question)[0]?.id,id,question);
console.log('Manual atualizado, links internos e 14 buscas verificados');
